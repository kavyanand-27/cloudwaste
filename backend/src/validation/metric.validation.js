import { body, param, query } from 'express-validator';
import { normalizeToUtcMidnight } from '../utils/date.js';

export const MAX_BULK_METRICS = 100;

const isValidDateInput = (value) => {
  normalizeToUtcMidnight(value);
  return true;
};

export const listMetricsValidation = [
  param('id').isMongoId().withMessage('Invalid resource ID format'),
  query('view').optional().custom((value, { req }) =>
    value === 'details' && req.query.startDate === undefined && req.query.endDate === undefined
  ).withMessage('Use view=details without date filters'),
  query('startDate')
    .optional()
    .custom(isValidDateInput)
    .withMessage('startDate must be a valid date'),
  query('endDate')
    .optional()
    .custom(isValidDateInput)
    .withMessage('endDate must be a valid date'),
];

export const createMetricValidation = [
  param('id').isMongoId().withMessage('Invalid resource ID format'),
  body('date')
    .notEmpty()
    .withMessage('date is required')
    .custom(isValidDateInput)
    .withMessage('date must be a valid date'),
  body('cpuUtilizationPercent')
    .notEmpty()
    .withMessage('cpuUtilizationPercent is required')
    .isFloat({ min: 0, max: 100 })
    .withMessage('cpuUtilizationPercent must be between 0 and 100')
    .toFloat(),
  body('memoryUtilizationPercent')
    .notEmpty()
    .withMessage('memoryUtilizationPercent is required')
    .isFloat({ min: 0, max: 100 })
    .withMessage('memoryUtilizationPercent must be between 0 and 100')
    .toFloat(),
];

export const bulkMetricsValidation = [
  param('id').isMongoId().withMessage('Invalid resource ID format'),
  body('metrics')
    .isArray({ min: 1, max: MAX_BULK_METRICS })
    .withMessage(`metrics must be a non-empty array with at most ${MAX_BULK_METRICS} items`),
  body('metrics.*.date')
    .notEmpty()
    .withMessage('Each metric requires a date')
    .custom(isValidDateInput)
    .withMessage('Each metric date must be a valid date'),
  body('metrics.*.cpuUtilizationPercent')
    .notEmpty()
    .withMessage('Each metric requires cpuUtilizationPercent')
    .isFloat({ min: 0, max: 100 })
    .withMessage('cpuUtilizationPercent must be between 0 and 100')
    .toFloat(),
  body('metrics.*.memoryUtilizationPercent')
    .notEmpty()
    .withMessage('Each metric requires memoryUtilizationPercent')
    .isFloat({ min: 0, max: 100 })
    .withMessage('memoryUtilizationPercent must be between 0 and 100')
    .toFloat(),
];

export const metricIdParamValidation = [
  param('id').isMongoId().withMessage('Invalid resource ID format'),
  param('metricId').isMongoId().withMessage('Invalid metric ID format'),
];
