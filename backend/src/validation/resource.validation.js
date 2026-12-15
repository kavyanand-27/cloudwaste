import { CLASSIFICATIONS } from '../services/classification.service.js';
import { body, param, query } from 'express-validator';

const CLOUD_PROVIDERS = ['AWS', 'Azure', 'GCP'];
const ENVIRONMENTS = ['Development', 'Testing', 'Production'];

export const resourceIdParamValidation = [
  param('id').isMongoId().withMessage('Invalid resource ID format'),
];

export const listResourcesValidation = [
  query('inventory').optional().isString().isIn(['1']),
  query('sortBy').optional().isString().isIn(['createdAt', 'resourceName', 'monthlyCostUsd', 'savings']),
  query('order').optional().isString().isIn(['asc', 'desc']),
  query('classification').optional().isString().isIn([...Object.values(CLASSIFICATIONS), 'STALE', 'NOT_ANALYZED']),
  query('page').optional().isString().isInt({ min: 1, max: 100000000 }).withMessage('page must be a positive integer').toInt(),
  query('limit').optional().isString().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100').toInt(),
  query('cloudProvider')
    .optional()
    .isIn(CLOUD_PROVIDERS)
    .withMessage('cloudProvider must be AWS, Azure, or GCP'),
  query('environment')
    .optional()
    .isIn(ENVIRONMENTS)
    .withMessage('environment must be Development, Testing, or Production'),
  query('resourceType').optional().trim().isLength({ max: 100 }),
  query('search').optional().trim().isLength({ max: 150 }),
];

export const createResourceValidation = [
  body('resourceName')
    .trim()
    .notEmpty()
    .withMessage('Resource name is required')
    .isLength({ max: 150 })
    .withMessage('Resource name cannot exceed 150 characters'),
  body('cloudProvider')
    .notEmpty()
    .withMessage('Cloud provider is required')
    .isIn(CLOUD_PROVIDERS)
    .withMessage('Cloud provider must be AWS, Azure, or GCP'),
  body('resourceType').trim().notEmpty().withMessage('Resource type is required'),
  body('instanceType').trim().notEmpty().withMessage('Instance type is required'),
  body('region').trim().notEmpty().withMessage('Region is required'),
  body('environment')
    .notEmpty()
    .withMessage('Environment is required')
    .isIn(ENVIRONMENTS)
    .withMessage('Environment must be Development, Testing, or Production'),
  body('vcpuCount')
    .notEmpty()
    .withMessage('vCPU count is required')
    .isFloat({ min: 0.25 })
    .withMessage('vCPU count must be at least 0.25')
    .toFloat(),
  body('memoryCapacityGb')
    .notEmpty()
    .withMessage('Memory capacity (GB) is required')
    .isFloat({ min: 0.25 })
    .withMessage('Memory capacity must be at least 0.25 GB')
    .toFloat(),
  body('monthlyCostUsd')
    .notEmpty()
    .withMessage('Monthly cost (USD) is required')
    .isFloat({ min: 0 })
    .withMessage('Monthly cost cannot be negative')
    .toFloat(),
  body('tags').optional().isObject().withMessage('Tags must be a key-value object'),
];

export const updateResourceValidation = [
  ...resourceIdParamValidation,
  body('resourceName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Resource name cannot be empty')
    .isLength({ max: 150 })
    .withMessage('Resource name cannot exceed 150 characters'),
  body('cloudProvider')
    .optional()
    .isIn(CLOUD_PROVIDERS)
    .withMessage('Cloud provider must be AWS, Azure, or GCP'),
  body('resourceType').optional().trim().notEmpty().withMessage('Resource type cannot be empty'),
  body('instanceType').optional().trim().notEmpty().withMessage('Instance type cannot be empty'),
  body('region').optional().trim().notEmpty().withMessage('Region cannot be empty'),
  body('environment')
    .optional()
    .isIn(ENVIRONMENTS)
    .withMessage('Environment must be Development, Testing, or Production'),
  body('vcpuCount')
    .optional()
    .isFloat({ min: 0.25 })
    .withMessage('vCPU count must be at least 0.25')
    .toFloat(),
  body('memoryCapacityGb')
    .optional()
    .isFloat({ min: 0.25 })
    .withMessage('Memory capacity must be at least 0.25 GB')
    .toFloat(),
  body('monthlyCostUsd')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Monthly cost cannot be negative')
    .toFloat(),
  body('tags').optional().isObject().withMessage('Tags must be a key-value object'),
];
