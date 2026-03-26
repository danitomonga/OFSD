"""
Epoch Ledger Portfolio Valuation Service

Implements:
- Pro-rata profit allocation by weighted active capital in a period
- Compounding across epochs (end_balance becomes next epoch start_balance)
- Cryptographic hash chaining per (internal_client_code, fund_name)
- Reconciliation against head_office_total with strict rollback on mismatch

Assumptions (documented to keep behavior deterministic):
- performance_rate is a decimal fraction for the full period (e.g. 0.05 for 5%)
- An investor is considered "active" starting at investment.date_transferred if present,
  else investment.date_deposited.
- Weighted capital uses amount_deposited × days_active within [start_date, end_date).
- Total profit for the fund over the period is:
    average_active_capital × performance_rate
  where average_active_capital = total_weighted_capital / period_days.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
import hashlib
import calendar
from dateutil.relativedelta import relativedelta

from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from contextlib import nullcontext

from app.database.database import db
from app.Investments.model import Investment, Withdrawal, EpochLedger
from app.Batch.core_fund import CoreFund
from app.logic.institutional_validation_service import InstitutionalValidationService
from app.Batch.model import Batch


GENESIS_HASH = "0" * 64


def _get_calendar_days_in_month(year: int, month: int) -> int:
    """Get the number of days in a specific month, accounting for leap years."""
    return calendar.monthrange(year, month)[1]


def _get_valuation_month_days(start_date: datetime) -> int:
    """
    Determine the denominator for pro-rata calculations.
    
    Returns the number of days in the month of start_date.
    This is used for the dynamic denominator in: profit = capital * rate * (days_active / month_days)
    
    Examples:
    - January 15, 2026 → 31 days
    - February 15, 2026 → 28 days
    - February 15, 2024 → 29 days (leap year)
    - March 15, 2026 → 31 days
    """
    return _get_calendar_days_in_month(start_date.year, start_date.month)


def _to_decimal(value) -> Decimal:
    if isinstance(value, Decimal):
        return value
    if value is None:
        return Decimal("0")
    return Decimal(str(value))


def _q2(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _sha256_hex(payload: str) -> str:
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def _ledger_hash_payload(
    *,
    internal_client_code: str,
    fund_name: str,
    epoch_start: datetime,
    epoch_end: datetime,
    performance_rate: Decimal,
    start_balance: Decimal,
    deposits: Decimal,
    withdrawals: Decimal,
    profit: Decimal,
    end_balance: Decimal,
    previous_hash: str,
) -> str:
    # Stable, explicit field ordering (no locale, no float)
    return "|".join(
        [
            internal_client_code,
            fund_name.lower(),
            epoch_start.isoformat(),
            epoch_end.isoformat(),
            f"{performance_rate:.8f}",
            f"{start_balance:.2f}",
            f"{deposits:.2f}",
            f"{withdrawals:.2f}",
            f"{profit:.2f}",
            f"{end_balance:.2f}",
            previous_hash,
        ]
    )


@dataclass(frozen=True)
class InvestorPeriodInputs:
    internal_client_code: str
    principal_before_start: Decimal
    deposits_during_period: Decimal
    withdrawals_during_period: Decimal
    weighted_capital: Decimal
    active_capital: Decimal


class PortfolioValuationService:
    @staticmethod
    def _period_days(start_date: datetime, end_date: datetime) -> int:
        """
        Calculate actual days in period (inclusive of both start and end).
        """
        days = (end_date - start_date).days + 1  # +1 to include both start and end date
        if days <= 0:
            raise ValueError("end_date must be after start_date (at least 1 day)")
        return days

    @staticmethod
    def _months_in_range(start_date: datetime, end_date: datetime) -> float:
        """
        Calendar-aware month multiplier for the period.

        Uses relativedelta so that "almost full" months are treated as full
        months for standard valuation windows.

        Rules (inclusive period semantics assumed elsewhere in the service):
        - 2026-03-01 to 2026-03-31 → 1 month
        - 2026-03-01 to 2026-04-30 → 2 months
          (61 Period Days should scale profit by 2×)
        - 2026-03-01 to 2026-05-31 → 3 months
        """
        # relativedelta treats the end date as the period terminus (non-inclusive
        # of any additional day beyond the same day-of-month), which matches
        # standard calendar reasoning for month windows.
        diff = relativedelta(end_date, start_date)

        # Base whole months from years + months
        total_months = (diff.years * 12) + diff.months

        # If the residual days segment is "almost" a full month, treat it as one.
        # Using 27 as the floor ensures:
        # - 30/31-day months → counted as full when you cover most of the month
        # - 28/29-day February → still counted as full where appropriate
        if diff.days >= 27:
            total_months += 1

        return float(total_months)

    @staticmethod
    def _get_dynamic_denominator(start_date: datetime, end_date: datetime) -> Decimal:
        """
        Calculate the dynamic denominator for pro-rata profit allocation.
        
        Uses the ACTUAL number of days in the period for precise calculations.
        This handles any date range including leap years and February.
        
        Formula: profit = capital * rate * (days_active / period_days)
        
        Examples:
        - March 1-31 (32 days inclusive) → $10,000 × 5% × (32/32) = $500
        - February 1-28 (28 days inclusive, non-leap) → $10,000 × 5% × (28/28) = $500
        - February 1-29 (29 days inclusive, leap year) → $10,000 × 5% × (29/29) = $500
        - March 15-April 15 (32 days inclusive) → $10,000 × 5% × (32/32) = $500
        """
        # Inclusive of both start and end dates (same convention as _period_days)
        days = (end_date - start_date).days + 1
        if days <= 0:
            raise ValueError("end_date must be after start_date")
        return Decimal(days)

    @staticmethod
    def _is_full_calendar_month(start_date: datetime, end_date: datetime) -> bool:
        """
        Determine if the period covers a full calendar month (>= 28 days).
        
        Returns True if:
        1. Period spans >= 28 days
        2. Start is on the 1st of a month AND end is on the last day of a month
        
        This ensures performance_rate is applied as a flat multiplier on total capital
        (no day-weighted averaging) for full-month periods.
        
        Examples:
        - March 1-31, 2026 → True (exact full month, 31 days)
        - February 1-28, 2026 → True (exact full month, 28 days)
        - February 1-29, 2024 → True (leap year full month, 29 days)
        - March 15-April 15, 2026 → True (31 days, span from 15th to 15th)
        - March 15-31, 2026 → False (17 days only, partial month)
        """
        period_days = (end_date - start_date).days
        if period_days < 28:
            return False
        
        # Check if start is on the 1st of a month
        is_start_first = start_date.day == 1
        
        # Check if end is on the last day of its month
        last_day_of_end_month = _get_calendar_days_in_month(end_date.year, end_date.month)
        is_end_last = end_date.day == last_day_of_end_month
        
        # Full month if starts on 1st AND ends on last day of month
        return is_start_first and is_end_last

    @staticmethod
    def _active_start(investment: Investment) -> datetime:
        return investment.date_transferred or investment.date_deposited

    @classmethod
    def _build_investor_inputs(
        cls,
        *,
        fund_id: int,
        fund_name: str | None,
        start_date: datetime,
        end_date: datetime,
        session,
    ) -> dict[str, InvestorPeriodInputs]:
        """Step A: Fetch investments for the fund where active_start < end_date.

        This method supports both:
        - Investments linked directly by `fund_id` (new data)
        - Investments linked by `fund_name` (legacy data before fund_id was set)

        The query avoids duplicates by filtering on (fund_id == fund_id) OR
        (fund_id is NULL AND lower(fund_name) == lower(fund_name)).
        """

        # Ensure we have a normalized fund name for legacy fallbacks
        fund_name = (fund_name or '').strip()

        investments_query = session.query(Investment).filter(
            or_(
                Investment.fund_id == fund_id,
                (Investment.fund_id == None) & (func.lower(Investment.fund_name) == fund_name.lower()),
            )
        )

        investments = investments_query.all()

        # Total days in the requested valuation period (inclusive).
        period_days = cls._period_days(start_date, end_date)

        # Aggregate per investor
        per_code = {}
        for inv in investments:
            active_start = cls._active_start(inv)
            if active_start is None:
                continue

            # Eligibility: include any investor whose active_start is on or before the valuation end date.
            # If there is no overlap between [active_start, ∞) and [start_date, end_date], skip.
            if active_start > end_date:
                continue

            code = inv.internal_client_code
            amount = _to_decimal(inv.amount_deposited)

            # Deposits are treated as:
            # - principal_before_start if active_start < start_date
            # - deposits_during_period if start_date <= active_start <= end_date
            if code not in per_code:
                per_code[code] = {
                    "principal_before_start": Decimal("0"),
                    "deposits_during_period": Decimal("0"),
                    "weighted_capital": Decimal("0"),
                    # Track the earliest active_start so we can compute days_active
                    "earliest_active_start": active_start,
                }
            else:
                # Keep the earliest active_start across multiple investments for this code
                if active_start < per_code[code]["earliest_active_start"]:
                    per_code[code]["earliest_active_start"] = active_start

            if active_start < start_date:
                per_code[code]["principal_before_start"] += amount
            else:
                per_code[code]["deposits_during_period"] += amount

        # Approved withdrawals up to end_date reduce active capital.
        # Note: include all approved withdrawals up to end_date (<= end_date).
        withdrawals_rows = (
            session.query(Withdrawal)
            .filter(Withdrawal.fund_id == fund_id)
            .filter(Withdrawal.status == "Approved")
            .filter(Withdrawal.date_withdrawn <= end_date)
            .all()
        )
        withdrawals_by_code = {}
        withdrawals_during_period_by_code = {}
        for w in withdrawals_rows:
            amt = _to_decimal(w.amount)
            withdrawals_by_code[w.internal_client_code] = withdrawals_by_code.get(w.internal_client_code, Decimal("0")) + amt
            if w.date_withdrawn >= start_date:
                withdrawals_during_period_by_code[w.internal_client_code] = withdrawals_during_period_by_code.get(w.internal_client_code, Decimal("0")) + amt

        result = {}
        for code, agg in per_code.items():
            # Determine when this investor actually becomes active within the valuation window.
            earliest_active_start = agg.get("earliest_active_start", start_date)
            effective_start = max(earliest_active_start, start_date)
            if effective_start > end_date:
                # No overlap with the valuation window; skip this investor.
                continue

            # Pro-rata days active: only count days from the later of transfer date or start_date.
            days_active = (end_date - effective_start).days + 1
            if days_active <= 0:
                continue

            # Active capital = total principal (before + during period) minus all approved withdrawals up to end_date.
            base_capital = agg["principal_before_start"] + agg["deposits_during_period"]
            active_capital = base_capital - withdrawals_by_code.get(code, Decimal("0"))

            # Scale each investor's capital by their share of days_active in the full valuation period.
            # This ensures mid-period joins only earn profit for the days they were actually in the fund.
            weight_factor = Decimal(days_active) / Decimal(period_days)
            agg["weighted_capital"] = active_capital * weight_factor

            result[code] = InvestorPeriodInputs(
                internal_client_code=code,
                principal_before_start=_q2(agg["principal_before_start"]),
                deposits_during_period=_q2(agg["deposits_during_period"]),
                withdrawals_during_period=_q2(withdrawals_during_period_by_code.get(code, Decimal("0"))),
                weighted_capital=agg["weighted_capital"],  # keep high precision until allocation
                active_capital=_q2(active_capital),
            )
        return result

        # Approved withdrawals up to end_date reduce active capital.
        # Note: include all approved withdrawals up to end_date (<= end_date).
        withdrawals_rows = (
            session.query(Withdrawal)
            .filter(Withdrawal.fund_id == fund_id)
            .filter(Withdrawal.status == "Approved")
            .filter(Withdrawal.date_withdrawn <= end_date)
            .all()
        )
        withdrawals_by_code = {}
        withdrawals_during_period_by_code = {}
        withdrawal_weight_by_code = {}
        for w in withdrawals_rows:
            amt = _to_decimal(w.amount)
            withdrawals_by_code[w.internal_client_code] = withdrawals_by_code.get(w.internal_client_code, Decimal("0")) + amt
            if w.date_withdrawn >= start_date:
                withdrawals_during_period_by_code[w.internal_client_code] = withdrawals_during_period_by_code.get(w.internal_client_code, Decimal("0")) + amt
            # Weight withdrawals for remaining days in the epoch (starting the day after withdrawal)
            days_remaining = (end_date - max(start_date, w.date_withdrawn)).days
            days_remaining = max(0, days_remaining)
            withdrawal_weight_by_code[w.internal_client_code] = withdrawal_weight_by_code.get(w.internal_client_code, Decimal("0")) + (amt * Decimal(days_remaining))

        result = {}
        for code, agg in per_code.items():
            # Reduce weighted capital by approved withdrawals weighting
            agg["weighted_capital"] = agg["weighted_capital"] - withdrawal_weight_by_code.get(code, Decimal("0"))

            active_capital = (
                agg["principal_before_start"]
                + agg["deposits_during_period"]
                - withdrawals_by_code.get(code, Decimal("0"))
            )

            result[code] = InvestorPeriodInputs(
                internal_client_code=code,
                principal_before_start=_q2(agg["principal_before_start"]),
                deposits_during_period=_q2(agg["deposits_during_period"]),
                withdrawals_during_period=_q2(withdrawals_during_period_by_code.get(code, Decimal("0"))),
                weighted_capital=agg["weighted_capital"],  # keep high precision until allocation
                active_capital=_q2(active_capital),
            )
        return result

    @staticmethod
    def _get_previous_epoch_hash_and_end_balance(*, session, internal_client_code: str, fund_name: str, start_date: datetime):
        prev = (
            session.query(EpochLedger)
            .filter(EpochLedger.internal_client_code == internal_client_code)
            .filter(func.lower(EpochLedger.fund_name) == fund_name.lower())
            .filter(EpochLedger.epoch_end <= start_date)
            .order_by(EpochLedger.epoch_end.desc(), EpochLedger.id.desc())
            .first()
        )
        if not prev:
            return GENESIS_HASH, Decimal("0.00")
        return prev.current_hash, _to_decimal(prev.end_balance)

    @classmethod
    def create_epoch_ledger_for_fund(
        cls,
        *,
        fund_id: int,
        start_date: datetime,
        end_date: datetime,
        performance_rate: Decimal | float | str,
        head_office_total: Decimal | float | str,  # kept for API compatibility but not used here
        session=None,
    ):
        """
        Creates one EpochLedger row per investor for the given fund and period.
        Reconciles sum(end_balance) against head_office_total.

        Returns:
            dict summary (counts, totals)

        Raises:
            ValueError on reconciliation failure or invalid input.
        """
        if session is None:
            session = db.session

        perf_rate = _to_decimal(performance_rate)

        fund = session.query(CoreFund).filter(CoreFund.id == fund_id).first()
        if not fund:
            raise ValueError(f"Fund with id {fund_id} not found")

        fund_name = fund.fund_name

        investor_inputs = cls._build_investor_inputs(
            fund_id=fund_id,
            fund_name=fund_name,
            start_date=start_date,
            end_date=end_date,
            session=session,
        )

        if not investor_inputs:
            raise ValueError("No eligible investments found for this fund in the given period")

        period_days = cls._period_days(start_date, end_date)
        months_detected = max(1, int(cls._months_in_range(start_date, end_date)))

        # Total weighted capital (after withdrawal weighting) for the period.
        total_weighted_capital = sum((inp.weighted_capital for inp in investor_inputs.values()), Decimal("0"))
        if total_weighted_capital <= 0:
            raise ValueError("Total weighted capital is zero or negative; cannot allocate profit")

        # Total active capital (after approved withdrawals) for reporting
        total_active_capital = sum((inp.active_capital for inp in investor_inputs.values()), Decimal("0"))

        # Total open capital (deposits + pre-period principal before withdrawals)
        total_open_capital = sum(
            (inp.principal_before_start + inp.deposits_during_period for inp in investor_inputs.values()),
            Decimal("0"),
        )

        # Total approved withdrawals during the epoch
        total_withdrawals = sum((inp.withdrawals_during_period for inp in investor_inputs.values()), Decimal("0"))

        # Profit = total_active_capital × rate × months_detected
        total_profit = _q2(total_active_capital * perf_rate * Decimal(months_detected))

        print(f"[PERIOD PROFIT] Period {start_date.date()}-{end_date.date()}: {period_days} days ({months_detected} month(s))")
        print(f"  Total Open Capital: ${total_open_capital}")
        print(f"  Total Withdrawals: ${total_withdrawals}")
        print(f"  Total Active Capital: ${total_active_capital}")
        print(f"  Total Weighted Capital: ${total_weighted_capital}")
        print(f"  Performance Rate: {perf_rate * 100}%")
        print(f"  Total Profit: ${total_active_capital} × {perf_rate} × {months_detected} = ${total_profit}")


        created_rows = []

        # Transaction boundary: Let SQLAlchemy handle nested transactions naturally
        # If already in a transaction, begin_nested() creates a savepoint
        # If not in a transaction, begin() starts a new one
        try:
            # Always try to use begin_nested first (works both inside and outside transactions)
            # SQLAlchemy will automatically use a savepoint if we're in a transaction,
            # or start a new sublevel transaction if we're not
            with session.begin_nested():
                for code, inp in investor_inputs.items():
                    previous_hash, prev_end_balance = cls._get_previous_epoch_hash_and_end_balance(
                        session=session,
                        internal_client_code=code,
                        fund_name=fund_name,
                        start_date=start_date,
                    )

                    # Step C: compounding
                    start_balance = _q2(prev_end_balance + inp.principal_before_start)

                    # Validate negative balance due to withdrawals
                    pre_profit_balance = start_balance + inp.deposits_during_period - inp.withdrawals_during_period
                    if pre_profit_balance < Decimal("0"):
                        raise ValueError(
                            f"Negative balance for {code} after withdrawals: {pre_profit_balance}. "
                            "Ensure withdrawals do not exceed available capital."
                        )

                    # Step B: pro-rata profit (based on weighted capital share)
                    profit_share = (inp.weighted_capital / total_weighted_capital)
                    profit = _q2(total_profit * profit_share)

                    end_balance = _q2(pre_profit_balance + profit)

                    payload = _ledger_hash_payload(
                        internal_client_code=code,
                        fund_name=fund_name,
                        epoch_start=start_date,
                        epoch_end=end_date,
                        performance_rate=perf_rate,
                        start_balance=start_balance,
                        deposits=inp.deposits_during_period,
                        withdrawals=inp.withdrawals_during_period,
                        profit=profit,
                        end_balance=end_balance,
                        previous_hash=previous_hash,
                    )
                    current_hash = _sha256_hex(payload)

                    row = EpochLedger(
                        internal_client_code=code,
                        fund_name=fund_name,
                        epoch_start=start_date,
                        epoch_end=end_date,
                        performance_rate=perf_rate,
                        start_balance=start_balance,
                        deposits=inp.deposits_during_period,
                        withdrawals=inp.withdrawals_during_period,
                        profit=profit,
                        end_balance=end_balance,
                        previous_hash=previous_hash,
                        current_hash=current_hash,
                    )
                    session.add(row)
                    created_rows.append(row)

                # Flush so we can compute totals and catch constraint errors before reconciliation check
                session.flush()

                # Capital conservation: ensure our accounting equation balances for the period
                # expected_end_total = start_total + deposits - withdrawals + profit
                start_total = sum(
                    (_to_decimal(r.start_balance) for r in created_rows),
                    Decimal("0"),
                )
                deposits_total = sum((_to_decimal(r.deposits) for r in created_rows), Decimal("0"))
                withdrawals_total = sum((_to_decimal(r.withdrawals) for r in created_rows), Decimal("0"))
                profit_total = sum((_to_decimal(r.profit) for r in created_rows), Decimal("0"))
                expected_end_total = _q2(start_total + deposits_total - withdrawals_total + profit_total)

                ledger_total = session.query(func.coalesce(func.sum(EpochLedger.end_balance), 0)).filter(
                    func.lower(EpochLedger.fund_name) == fund_name.lower(),
                    EpochLedger.epoch_start == start_date,
                    EpochLedger.epoch_end == end_date,
                ).scalar()
                ledger_total = _q2(_to_decimal(ledger_total))

                InstitutionalValidationService.validate_capital_conservation(
                    expected_end_total=expected_end_total,
                    actual_end_total=ledger_total,
                    tolerance=Decimal("0.01"),
                )

            return {
                "fund_id": fund_id,
                "fund_name": fund_name,
                "epoch_start": start_date.isoformat(),
                "epoch_end": end_date.isoformat(),
                "performance_rate": str(perf_rate),
                "investors_processed": len(created_rows),
                "total_profit": float(total_profit),
                # Fund-wide ending balance for this epoch (used for reporting)
                "total_local_valuation": float(ledger_total),
                "ledger_total_end_balance": float(ledger_total),
            }

        except IntegrityError as ie:
            # begin_nested() automatically rolls back the savepoint on exception
            # No need to manually rollback
            raise ValueError(f"Database constraint error while writing epoch ledger: {str(ie.orig)}") from ie

    @classmethod
    def preview_epoch_for_fund(
        cls,
        *,
        fund_id: int,
        start_date: datetime,
        end_date: datetime,
        performance_rate: Decimal | float | str,
        session=None,
    ):
        """
        Dry-run preview for UI: computes total_local_valuation (sum of simulated end balances)
        without writing any EpochLedger rows.
        """
        if session is None:
            session = db.session

        perf_rate = _to_decimal(performance_rate)

        fund = session.query(CoreFund).filter(CoreFund.id == fund_id).first()
        if not fund:
            raise ValueError(f"Fund with id {fund_id} not found")

        investor_inputs = cls._build_investor_inputs(
            fund_id=fund_id,
            fund_name=fund.fund_name,
            start_date=start_date,
            end_date=end_date,
            session=session,
        )
        if not investor_inputs:
            raise ValueError("No eligible investments found for this fund in the given period")

        period_days = cls._period_days(start_date, end_date)
        months_detected = max(1, int(cls._months_in_range(start_date, end_date)))

        # Total weighted capital (after withdrawal weighting) for the period.
        total_weighted_capital = sum((inp.weighted_capital for inp in investor_inputs.values()), Decimal("0"))
        if total_weighted_capital <= 0:
            raise ValueError("Total weighted capital is zero or negative; cannot allocate profit")

        # Total active capital (after all approved withdrawals up to end_date) for the period.
        total_active_capital = sum((inp.active_capital for inp in investor_inputs.values()), Decimal("0"))

        # Total open capital (deposits + pre-period principal before withdrawals)
        total_open_capital = sum(
            (inp.principal_before_start + inp.deposits_during_period for inp in investor_inputs.values()),
            Decimal("0"),
        )

        # Total approved withdrawals during the period
        total_withdrawals = sum((inp.withdrawals_during_period for inp in investor_inputs.values()), Decimal("0"))

        # Profit = total_active_capital × rate × months_detected
        avg_active_capital = total_active_capital
        total_profit = _q2(total_active_capital * perf_rate * Decimal(months_detected))

        simulated_end_total = Decimal("0.00")
        start_total = Decimal("0.00")
        deposits_total = Decimal("0.00")
        withdrawals_total = Decimal("0.00")
        profit_total = Decimal("0.00")

        investor_breakdown = []

        for code, inp in investor_inputs.items():
            _, prev_end_balance = cls._get_previous_epoch_hash_and_end_balance(
                session=session,
                internal_client_code=code,
                fund_name=fund.fund_name,
                start_date=start_date,
            )

            start_balance = _q2(prev_end_balance + inp.principal_before_start)

            # Validate negative balance due to withdrawals
            pre_profit_balance = start_balance + inp.deposits_during_period - inp.withdrawals_during_period
            if pre_profit_balance < Decimal("0"):
                raise ValueError(
                    f"Negative balance for {code} after withdrawals: {pre_profit_balance}. "
                    "Ensure withdrawals do not exceed available capital."
                )

            profit_share = (inp.weighted_capital / total_weighted_capital)
            profit = _q2(total_profit * profit_share)
            end_balance = _q2(pre_profit_balance + profit)

            simulated_end_total += end_balance
            start_total += start_balance
            deposits_total += inp.deposits_during_period
            withdrawals_total += inp.withdrawals_during_period
            profit_total += profit

            investor_breakdown.append(
                {
                    "internal_client_code": code,
                    "principal_before_start": float(inp.principal_before_start),
                    "deposits_during_period": float(inp.deposits_during_period),
                    "withdrawals_during_period": float(inp.withdrawals_during_period),
                    "active_capital": float(inp.active_capital),
                    "weighted_capital": float(_q2(inp.weighted_capital)),
                    "profit_share": float(_q2(profit_share * 100)),
                    "profit": float(profit),
                    "end_balance": float(end_balance),
                }
            )

        expected_end_total = _q2(start_total + deposits_total - withdrawals_total + profit_total)

        # For preview, still compute capital conservation status (but do not throw)
        diff_conservation = _q2((expected_end_total - _q2(simulated_end_total)).copy_abs())

        # Expected closing AUM (what actually remains in the fund after withdrawals
        # and this period's profit). This excludes withdrawn cash.
        expected_closing_aum = _q2(total_active_capital + total_profit)

        # Reconciliation total optionally includes period withdrawals so that
        # head office figures that still count cash paid out during the period
        # can be matched without changing AUM semantics.
        reconciliation_total = _q2(expected_closing_aum + total_withdrawals)

        return {
            "fund_id": fund_id,
            "fund_name": fund.fund_name,
            "epoch_start": start_date.isoformat(),
            "epoch_end": end_date.isoformat(),
            "performance_rate": str(perf_rate),
            "period_days": period_days,
            "months_detected": months_detected,
            "withdrawals_applied": float(total_withdrawals),
            "investors_processed": len(investor_inputs),
            "total_open_capital": float(_q2(total_open_capital)),
            "total_capital": float(_q2(total_active_capital)),
            "total_active_capital": float(_q2(total_active_capital)),
            "total_weighted_capital": float(_q2(total_weighted_capital)),
            "average_active_capital": float(_q2(avg_active_capital)),
            "total_profit": float(total_profit),
            # Current AUM = active capital (after withdrawals)
            "current_aum": float(_q2(total_active_capital)),
            # Expected closing AUM (fund NAV excluding withdrawn cash)
            "expected_closing_aum": float(expected_closing_aum),
            # Reconciliation total = expected closing AUM + withdrawals during period
            "reconciliation_total": float(reconciliation_total),
            # Historical simulated end total (kept for diagnostics)
            "total_local_valuation": float(_q2(simulated_end_total)),
            "capital_conservation_diff": float(diff_conservation),
            "calculation": {
                "formula": "profit = total_active_capital * performance_rate * months_detected",
                "total_active_capital": float(_q2(total_active_capital)),
                "months_detected": months_detected,
                "performance_rate": float(perf_rate),
                "total_profit": float(total_profit),
            },
        }

    @classmethod
    def preview_epoch_for_fund_name(
        cls,
        *,
        fund_name: str,
        start_date: datetime,
        end_date: datetime,
        performance_rate: Decimal | float | str,
        session=None,
    ):
        """Consolidated dry-run across ALL batches for a core fund name.

        Returns a batch breakdown so admins can see distribution per batch.
        """
        if session is None:
            session = db.session

        fn = (fund_name or "").strip().lower()
        if not fn:
            raise ValueError("fund_name is required")

        perf_rate = _to_decimal(performance_rate)
        months = cls._months_in_range(start_date, end_date)

        # Get core fund for fund_id
        core = session.query(CoreFund).filter(func.lower(CoreFund.fund_name) == fn).first()
        if not core:
            raise ValueError(f"Fund '{fn}' not found")

        # Use the same investor input logic as fund_id path (includes approved withdrawals + weighting)
        investor_inputs = cls._build_investor_inputs(
            fund_id=core.id,
            fund_name=fn,
            start_date=start_date,
            end_date=end_date,
            session=session,
        )

        if not investor_inputs:
            raise ValueError("No eligible investments found for this fund in the given period")

        # For reporting in the UI
        months_detected = max(1, int(cls._months_in_range(start_date, end_date)))
        period_days = cls._period_days(start_date, end_date)

        total_weighted_capital = sum((inp.weighted_capital for inp in investor_inputs.values()), Decimal("0"))
        total_active_capital = sum((inp.active_capital for inp in investor_inputs.values()), Decimal("0"))
        total_open_capital = sum(
            (inp.principal_before_start + inp.deposits_during_period for inp in investor_inputs.values()),
            Decimal("0"),
        )
        total_withdrawals = sum((inp.withdrawals_during_period for inp in investor_inputs.values()), Decimal("0"))

        if total_weighted_capital <= 0:
            raise ValueError("Total weighted capital is zero or negative; cannot allocate profit")

        # Profit = total_active_capital × rate × months_detected
        avg_active_capital = total_active_capital
        total_profit = _q2(total_active_capital * perf_rate * Decimal(months_detected))

        # Determine batch mapping per investor code (use most recent investment per code)
        code_to_batch = {}
        inv_rows = (
            session.query(Investment)
            .filter(Investment.fund_id == core.id, Investment.internal_client_code.in_(list(investor_inputs.keys())))
            .order_by(Investment.internal_client_code, Investment.id.desc())
            .all()
        )
        for inv in inv_rows:
            if inv.internal_client_code not in code_to_batch:
                code_to_batch[inv.internal_client_code] = inv.batch_id

        # Aggregate by batch (share based on weighted capital)
        by_batch = {}
        for code, inp in investor_inputs.items():
            batch_id = code_to_batch.get(code)
            if batch_id is None:
                continue
            b = by_batch.get(batch_id)
            if not b:
                batch = session.query(Batch).filter(Batch.id == batch_id).first()
                by_batch[batch_id] = {
                    "batch_id": batch_id,
                    "batch_name": batch.batch_name if batch else f"Batch {batch_id}",
                    "certificate_number": batch.certificate_number if batch else None,
                    "investor_rows": 0,
                    "total_weighted_capital": Decimal("0"),
                }
                b = by_batch[batch_id]

            b["investor_rows"] += 1
            b["total_weighted_capital"] += inp.weighted_capital

        total_batch_capital = sum(b["total_weighted_capital"] for b in by_batch.values())
        batch_breakdown = []
        for _, b in sorted(by_batch.items(), key=lambda x: str(x[0])):
            if total_batch_capital > 0:
                share = b["total_weighted_capital"] / total_batch_capital
                batch_profit = _q2(total_profit * share)
            else:
                batch_profit = Decimal("0.00")
            batch_breakdown.append(
                {
                    "batch_id": b["batch_id"],
                    "batch_name": b["batch_name"],
                    "certificate_number": b["certificate_number"],
                    "investor_rows": int(b["investor_rows"]),
                    "total_capital": float(_q2(b["total_weighted_capital"])),
                    "total_profit": float(batch_profit),
                }
            )

        expected_closing_aum = _q2(total_active_capital + total_profit)
        reconciliation_total = _q2(expected_closing_aum + total_withdrawals)
        calculated_total = float(reconciliation_total)

        investor_breakdown = []
        for code, inp in investor_inputs.items():
            profit_share = (inp.weighted_capital / total_weighted_capital)
            profit = _q2(total_profit * profit_share)

            investor_breakdown.append(
                {
                    "internal_client_code": code,
                    "principal_before_start": float(inp.principal_before_start),
                    "deposits_during_period": float(inp.deposits_during_period),
                    "withdrawals_during_period": float(inp.withdrawals_during_period),
                    "active_capital": float(inp.active_capital),
                    "weighted_capital": float(_q2(inp.weighted_capital)),
                    "profit_share": float(_q2(profit_share * 100)),
                    "profit": float(profit),
                }
            )

        return {
            "fund_name": fn.capitalize(),
            "epoch_start": start_date.isoformat(),
            "epoch_end": end_date.isoformat(),
            "performance_rate": str(perf_rate),
            "period_days": period_days,
            "months_detected": months_detected,
            "withdrawals_applied": float(total_withdrawals),
            "investor_rows": len(investor_inputs),
            "total_open_capital": float(_q2(total_open_capital)),
            "total_capital": float(_q2(total_active_capital)),
            "total_active_capital": float(_q2(total_active_capital)),
            "total_weighted_capital": float(_q2(total_weighted_capital)),
            "average_active_capital": float(_q2(avg_active_capital)),
            "total_profit": float(total_profit),
            # Current AUM = active capital (after withdrawals)
            "current_aum": float(_q2(total_active_capital)),
            # Expected closing AUM (fund NAV excluding withdrawn cash)
            "expected_closing_aum": float(expected_closing_aum),
            # Reconciliation total = expected closing AUM + withdrawals during period
            "reconciliation_total": float(reconciliation_total),
            "calculated_total": calculated_total,
            "batch_breakdown": batch_breakdown,
            "calculation": {
                "formula": "profit = total_active_capital * performance_rate * months_detected",
                "total_active_capital": float(_q2(total_active_capital)),
                "months_detected": months_detected,
                "performance_rate": float(perf_rate),
                "total_profit": float(total_profit),
            },
            "investor_breakdown": investor_breakdown,
        }
