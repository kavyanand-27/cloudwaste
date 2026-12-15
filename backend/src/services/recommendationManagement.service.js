import { inTransaction } from '../utils/transaction.js';
import { verifyResourceOwnership } from './resource.service.js';
import { withFreshness } from './freshness.js';
import Resource from '../models/Resource.js';
import Recommendation from '../models/Recommendation.js';
import { AppError } from '../utils/AppError.js';

const SORT_FIELD_MAP = {
  priority: 'priorityScore',
  priorityScore: 'priorityScore',
  savings: 'estimatedMonthlySavings',
  estimatedMonthlySavings: 'estimatedMonthlySavings',
  analyzedAt: 'analyzedAt',
};

export const listRecommendations = async (ownerId, queryParams = {}) => {
  const page = Number(queryParams.page) || 1;
  const limit = Number(queryParams.limit) || 20;
  const skip = (page - 1) * limit;

  const filter = { owner: ownerId, isActive: true };

  if (queryParams.classification) filter.classification = queryParams.classification;
  if (queryParams.riskLevel) filter.riskLevel = queryParams.riskLevel;
  if (queryParams.actionStatus) filter.actionStatus = queryParams.actionStatus;
  if (queryParams.implementationEffort) {
    filter.implementationEffort = queryParams.implementationEffort;
  }

  if (queryParams.cloudProvider) {
    const matchingResources = await Resource.find({
      owner: ownerId,
      cloudProvider: queryParams.cloudProvider,
    }).select('_id');
    filter.resource = { $in: matchingResources.map((r) => r._id) };
  }

  const sortField = SORT_FIELD_MAP[queryParams.sortBy] || 'priorityScore';
  const sortOrder = queryParams.order === 'asc' ? 1 : -1;

  const [items, total] = await Promise.all([
    Recommendation.find(filter)
      .populate('resource', 'resourceName cloudProvider resourceType instanceType region environment monthlyCostUsd inputRevision owner')
      .sort({ [sortField]: sortOrder, _id: 1 })
      .skip(skip)
      .limit(limit),
    Recommendation.countDocuments(filter),
  ]);

  return {
    items: items.map(item => withFreshness(item)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const loadRecommendation = async (recommendationId, ownerId) => {
  const rec = await Recommendation.findById(recommendationId).populate(
    'resource',
    'resourceName cloudProvider resourceType instanceType region environment monthlyCostUsd inputRevision owner'
  );
  if (!rec) {
    throw new AppError('Recommendation not found.', 404);
  }
  if (rec.owner.toString() !== ownerId) {
    throw new AppError('You do not have permission to access this recommendation.', 403);
  }
  return rec;
};

export const getRecommendationById = async (id, ownerId) =>
  withFreshness(await loadRecommendation(id, ownerId));

export const updateRecommendationStatus = (recommendationId, ownerId, actionStatus) =>
  inTransaction(async session => {
    const rec = await Recommendation.findById(recommendationId).session(session);
    if (!rec) throw new AppError('Recommendation not found.', 404);
    if (rec.owner.toString() !== ownerId) throw new AppError('Access denied.', 403);
    if (!rec.isActive) throw new AppError('Archived recommendations are read-only.', 409);
    const resource = await verifyResourceOwnership(rec.resource, ownerId, session);
    if (withFreshness(rec, resource).isStale) {
      throw new AppError('Run analysis before changing this recommendation.', 409);
    }
    rec.actionStatus = actionStatus;
    await rec.save({ session });
    return { ...withFreshness(rec, resource), resource };
  });
