/**
 * Progress Tracker Component Tests
 * ================================
 * Tests for the Progress Tracker component that displays batch status (Stages 1-4).
 * Verifies that Stage 4 (Active) is correctly displayed when is_active=true.
 * 
 * Run with: npm test ProgressTracker.test.js
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProgressTracker from '../components/ProgressTracker';

describe('ProgressTracker Component', () => {
  
  // ==================== STAGE DISPLAY TESTS ====================
  
  test('renders Stage 1 (Deposited) when stage=1 and is_active=false', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 1,
      is_active: false,
      is_transferred: false,
      deployment_confirmed: false,
    };
    
    render(<ProgressTracker batch={batch} />);
    
    expect(screen.getByText(/Stage 1/i)).toBeInTheDocument();
    expect(screen.getByText(/Deposited/i)).toBeInTheDocument();
  });
  
  test('renders Stage 2 (Transferred) when stage=2 and is_transferred=true', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 2,
      is_active: false,
      is_transferred: true,
      deployment_confirmed: false,
    };
    
    render(<ProgressTracker batch={batch} />);
    
    expect(screen.getByText(/Stage 2/i)).toBeInTheDocument();
    expect(screen.getByText(/Transferred/i)).toBeInTheDocument();
  });
  
  test('renders Stage 3 (Deployment Confirmed) when stage=3 and deployment_confirmed=true', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 3,
      is_active: false,
      is_transferred: true,
      deployment_confirmed: true,
    };
    
    render(<ProgressTracker batch={batch} />);
    
    expect(screen.getByText(/Stage 3/i)).toBeInTheDocument();
    expect(screen.getByText(/Deployment Confirmed/i)).toBeInTheDocument();
  });
  
  test('renders Stage 4 (Active) when stage=4 and is_active=true', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 4,
      is_active: true,
      is_transferred: true,
      deployment_confirmed: true,
      date_deployed: '2026-03-25T00:00:00',
    };
    
    render(<ProgressTracker batch={batch} />);
    
    expect(screen.getByText(/Stage 4/i)).toBeInTheDocument();
    expect(screen.getByText(/Active/i)).toBeInTheDocument();
  });
  
  // ==================== STAGE COMPLETION STATUS ====================
  
  test('marks Stage 1 as complete when batch is created', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 4,
      is_active: true,
    };
    
    render(<ProgressTracker batch={batch} />);
    
    const stage1 = screen.getByText(/Stage 1/i).closest('.stage-item');
    expect(stage1).toHaveClass('completed');
  });
  
  test('marks Stage 4 as complete when is_active=true', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 4,
      is_active: true,
    };
    
    render(<ProgressTracker batch={batch} />);
    
    const stage4 = screen.getByText(/Stage 4/i).closest('.stage-item');
    expect(stage4).toHaveClass('completed');
  });
  
  test('marks stages before current as completed', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 3,
      is_active: false,
      is_transferred: true,
      deployment_confirmed: true,
    };
    
    render(<ProgressTracker batch={batch} />);
    
    // Stages 1 and 2 should be completed
    const stageItems = screen.getAllByRole('listitem');
    expect(stageItems[0]).toHaveClass('completed');
    expect(stageItems[1]).toHaveClass('completed');
  });
  
  // ==================== VISUAL INDICATORS ====================
  
  test('displays green checkmark for completed stages', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 4,
      is_active: true,
    };
    
    render(<ProgressTracker batch={batch} />);
    
    // All stages should show completion
    expect(screen.getAllByTestId('checkmark-icon')).toHaveLength(4);
  });
  
  test('displays loading indicator for current stage', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 2,
      is_active: false,
    };
    
    render(<ProgressTracker batch={batch} />);
    
    const stage2 = screen.getByText(/Stage 2/i).closest('.stage-item');
    expect(stage2).toHaveClass('in-progress');
  });
  
  // ==================== DATE INFORMATION ====================
  
  test('displays date_deployed when Stage 4 is active', () => {
    const deployedDate = '2026-03-25T10:30:00';
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 4,
      is_active: true,
      date_deployed: deployedDate,
      expected_close_date: '2026-04-24T10:30:00',
    };
    
    render(<ProgressTracker batch={batch} />);
    
    expect(screen.getByText(/Deployed: 2026-03-25/i)).toBeInTheDocument();
  });
  
  test('displays expected_close_date when available', () => {
    const batch = {
      id: 1,
      batch_name: 'Test Batch',
      stage: 4,
      is_active: true,
      date_deployed: '2026-03-25T10:30:00',
      expected_close_date: '2026-04-24T10:30:00',
    };
    
    render(<ProgressTracker batch={batch} />);
    
    expect(screen.getByText(/Expected Close: 2026-04-24/i)).toBeInTheDocument();
  });
  
  // ==================== STAGE TRANSITIONS ====================
  
  test('displays Stage 1 -> Stage 2 transition when is_transferred changes', () => {
    const { rerender } = render(
      <ProgressTracker batch={{
        id: 1,
        batch_name: 'Test Batch',
        stage: 1,
        is_active: false,
        is_transferred: false,
      }} />
    );
    
    expect(screen.getByText(/Stage 1/i)).toBeInTheDocument();
    
    // Update batch state
    rerender(
      <ProgressTracker batch={{
        id: 1,
        batch_name: 'Test Batch',
        stage: 2,
        is_active: false,
        is_transferred: true,
      }} />
    );
    
    expect(screen.getByText(/Stage 2/i)).toBeInTheDocument();
  });
});


/**
 * ==================== PROGRESS TRACKER COMPONENT SOURCE ====================
 * 
 * Here's a sample implementation of the ProgressTracker component:
 * 
 * import React from 'react';
 * import './ProgressTracker.css';
 * 
 * const ProgressTracker = ({ batch }) => {
 *   const stages = [
 *     { number: 1, name: 'Deposited', key: 'stage' },
 *     { number: 2, name: 'Transferred', key: 'is_transferred' },
 *     { number: 3, name: 'Deployment Confirmed', key: 'deployment_confirmed' },
 *     { number: 4, name: 'Active', key: 'is_active' },
 *   ];
 * 
 *   if (!batch) return null;
 * 
 *   return (
 *     <div className="progress-tracker">
 *       <h3>Fund Status: {batch.batch_name}</h3>
 *       <ol className="stages">
 *         {stages.map((stage) => {
 *           const isCompleted = batch.stage > stage.number;
 *           const isCurrent = batch.stage === stage.number;
 *           
 *           return (
 *             <li
 *               key={stage.number}
 *               className={`stage-item ${isCompleted ? 'completed' : ''} ${isCurrent ? 'in-progress' : ''}`}
 *               data-testid={`stage-${stage.number}`}
 *             >
 *               <span className="stage-number">
 *                 {isCompleted ? (
 *                   <span data-testid="checkmark-icon">✓</span>
 *                 ) : (
 *                   stage.number
 *                 )}
 *               </span>
 *               <span className="stage-name">
 *                 Stage {stage.number}: {stage.name}
 *               </span>
 *             </li>
 *           );
 *         })}
 *       </ol>
 *       {batch.stage === 4 && batch.is_active && (
 *         <div className="deployment-info">
 *           <p>Deployed: {new Date(batch.date_deployed).toLocaleDateString()}</p>
 *           {batch.expected_close_date && (
 *             <p>Expected Close: {new Date(batch.expected_close_date).toLocaleDateString()}</p>
 *           )}
 *         </div>
 *       )}
 *     </div>
 *   );
 * };
 * 
 * export default ProgressTracker;
 */
