import React, { useState, useEffect } from 'react';
import { Modal, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import batchService from '../services/batchService';

/**
 * Edit Batch Modal Component
 * Allows editing of batch_name and date_deployed
 */

const editBatchSchema = yup.object().shape({
  batch_name: yup
    .string()
    .required('Batch name is required')
    .min(3, 'Batch name must be at least 3 characters')
    .max(100, 'Batch name must not exceed 100 characters'),
  certificate_number: yup
    .string()
    .nullable()
    .optional()
    .max(100, 'Certificate number must not exceed 100 characters'),
  date_deployed: yup
    .string()
    .nullable()
    .optional()
    .matches(
      /^\d{4}-\d{2}-\d{2}$|^$/,
      'Please select a valid date in YYYY-MM-DD format'
    ),
  is_active: yup
    .boolean()
    .optional(),
});

const EditBatchModal = ({ show, batch, handleClose, onBatchUpdated }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm({
    resolver: yupResolver(editBatchSchema),
    mode: 'onBlur',
  });

  /**
   * Effect: Initialize form with batch data
   */
  useEffect(() => {
    if (show && batch) {
      setValue('batch_name', batch.batch_name || '');
      setValue('certificate_number', batch.certificate_number || '');
      setValue('is_active', batch.is_active || false);
      
      // Convert date to YYYY-MM-DD format for input type="date"
      if (batch.date_deployed) {
        const dateObj = new Date(batch.date_deployed);
        const formattedDate = dateObj.toISOString().split('T')[0];
        setValue('date_deployed', formattedDate);
      } else {
        setValue('date_deployed', '');
      }
    }
  }, [show, batch, setValue]);

  /**
   * Handle batch update submission
   */
  const onSubmit = async (data) => {
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const updateData = {
        batch_name: data.batch_name,
        certificate_number: data.certificate_number || null,
        is_active: data.is_active,
      };

      // Handle date_deployed - explicitly set to null if empty, otherwise format it
      if (data.date_deployed && data.date_deployed.trim()) {
        const dateObj = new Date(data.date_deployed);
        updateData.date_deployed = dateObj.toISOString().split('T')[0];
      } else {
        // Explicitly set to null if date field is empty
        updateData.date_deployed = null;
      }

      const result = await batchService.updateBatch(batch.id, updateData);

      if (result.success) {
        setSuccessMessage('Batch updated successfully!');
        
        // Notify parent component
        if (onBatchUpdated) {
          onBatchUpdated(result.data);
        }

        // Close modal after short delay
        setTimeout(() => {
          handleClose();
          setSuccessMessage('');
          reset();
        }, 1500);
      } else {
        setError(result.error || 'Failed to update batch.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error('Batch update error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle modal close
   */
  const handleModalClose = () => {
    setError('');
    setSuccessMessage('');
    reset();
    handleClose();
  };

  return (
    <Modal show={show} onHide={handleModalClose} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title style={{ color: '#00005b', fontWeight: '700' }}>
          Edit Batch
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {error && (
          <Alert variant="danger" dismissible onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {successMessage && (
          <Alert variant="success" dismissible onClose={() => setSuccessMessage('')}>
            {successMessage}
          </Alert>
        )}

        <Form onSubmit={handleSubmit(onSubmit)}>
          {/* Batch Name Field */}
          <Form.Group className="mb-3">
            <Form.Label style={{ fontWeight: '600', color: '#00005b' }}>
              Batch Name
            </Form.Label>
            <Form.Control
              type="text"
              placeholder="Enter batch name"
              {...register('batch_name')}
              isInvalid={!!errors.batch_name}
              disabled={loading}
              style={{
                borderColor: errors.batch_name ? '#dc3545' : '#ccc',
              }}
            />
            {errors.batch_name && (
              <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                {errors.batch_name.message}
              </Form.Control.Feedback>
            )}
          </Form.Group>

          {/* Certificate Number Field */}
          <Form.Group className="mb-3">
            <Form.Label style={{ fontWeight: '600', color: '#00005b' }}>
              Certificate Number <span style={{ color: '#999', fontSize: '0.85rem' }}>(Optional)</span>
            </Form.Label>
            <Form.Control
              type="text"
              placeholder="e.g. CERT-Q1-001"
              {...register('certificate_number')}
              isInvalid={!!errors.certificate_number}
              disabled={loading}
              style={{
                borderColor: errors.certificate_number ? '#dc3545' : '#ccc',
              }}
            />
            {errors.certificate_number && (
              <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                {errors.certificate_number.message}
              </Form.Control.Feedback>
            )}
          </Form.Group>

          {/* Date Deployed Field */}
          <Form.Group className="mb-3">
            <Form.Label style={{ fontWeight: '600', color: '#00005b' }}>
              Date Deployed <span style={{ color: '#999', fontSize: '0.85rem' }}>(Optional)</span>
            </Form.Label>
            <Form.Control
              type="date"
              {...register('date_deployed')}
              isInvalid={!!errors.date_deployed}
              disabled={loading}
              style={{
                borderColor: errors.date_deployed ? '#dc3545' : '#ccc',
              }}
            />
            {errors.date_deployed && (
              <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                {errors.date_deployed.message}
              </Form.Control.Feedback>
            )}
          </Form.Group>

          {/* Is Active Field */}
          <Form.Group className="mb-4">
            <Form.Check
              type="checkbox"
              id="is_active"
              label="Mark as Active"
              {...register('is_active')}
              disabled={loading}
              style={{
                fontWeight: '600',
                color: '#00005b',
              }}
            />
          </Form.Group>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Button
              variant="outline-secondary"
              onClick={handleModalClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              style={{
                backgroundColor: '#00005b',
                borderColor: '#00005b',
                color: 'white',
                fontWeight: '600',
              }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner
                    size="sm"
                    animation="border"
                    role="status"
                    className="me-2"
                  />
                  Updating...
                </>
              ) : (
                'Update Batch'
              )}
            </Button>
          </div>
        </Form>
      </Modal.Body>
    </Modal>
  );
};

export default EditBatchModal;
