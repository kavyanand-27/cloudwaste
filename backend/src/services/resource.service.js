import { inTransaction } from '../utils/transaction.js';
import { withFreshness } from './freshness.js';
import Resource from '../models/Resource.js';
import UsageMetric from '../models/UsageMetric.js';
import Recommendation from '../models/Recommendation.js';
import { AppError } from '../utils/AppError.js';

const ALLOWED_RESOURCE_FIELDS = [
  'resourceName',
  'cloudProvider',
  'resourceType',
  'instanceType',
  'region',
  'environment',
  'vcpuCount',
  'memoryCapacityGb',
  'monthlyCostUsd',
  'tags',
];

const pickResourceFields = (payload) => {
  const picked = {};
  for (const field of ALLOWED_RESOURCE_FIELDS) {
    if (payload[field] !== undefined) {
      picked[field] = payload[field];
    }
  }
  return picked;
};

export const verifyResourceOwnership = async (resourceId, ownerId, session = null) => {
  // The write fence serializes analysis with revisions, even on first analysis.
  const resource = session
    ? await Resource.findOneAndUpdate({ _id: resourceId }, { $inc: { analysisFence: 1 } },
        { session, timestamps: false, returnDocument: 'after' })
    : await Resource.findById(resourceId);
  if (!resource) {
    throw new AppError('Resource not found.', 404);
  }
  if (resource.owner.toString() !== ownerId) {
    throw new AppError('You do not have permission to access this resource.', 403);
  }
  return resource;
};

export const listResources = async (ownerId, queryParams) => {
  const page = Number(queryParams.page) || 1;
  const limit = Number(queryParams.limit) || 20;
  const skip = (page - 1) * limit;

  const filter = { owner: ownerId };

  if (queryParams.cloudProvider) {
    filter.cloudProvider = queryParams.cloudProvider;
  }
  if (queryParams.resourceType) {
    filter.resourceType = queryParams.resourceType;
  }
  if (queryParams.environment) {
    filter.environment = queryParams.environment;
  }
  if (queryParams.search) {
    const escaped = queryParams.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { resourceName: { $regex: escaped, $options: 'i' } },
      { instanceType: { $regex: escaped, $options: 'i' } },
      { region: { $regex: escaped, $options: 'i' } },
    ];
  }

  const { classification, sortBy = 'createdAt', order = 'desc', inventory } = queryParams;
  const direction = order === 'asc' ? 1 : -1;
  // Only derived filters/sorts require the decision for every matching resource.
  const derived = Boolean(classification) || sortBy === 'savings';
  const query = Resource.find(filter).sort(sortBy === 'savings' ? { _id: 1 } : { [sortBy]: direction, _id: 1 });
  if (sortBy === 'resourceName') query.collation({ locale: 'en', strength: 2 });
  if (!derived) query.skip(skip).limit(limit);
  let items = await query;
  if (inventory || derived) {
    const decisions = await Recommendation.find({
      owner: ownerId, isActive: true, resource: { $in: items.map(r => r._id) },
    }).select('owner resource classification isActive inputRevision rightsizingVersion analysisPeriod currentMonthlyCost ' +
      'estimatedMonthlySavings estimatedOptimizedMonthlyCost suggestedInstanceType').lean();
    const byResource = new Map(decisions.map(row => [String(row.resource), row]));
    items = items.map(resource => {
      const decision = byResource.get(resource.id);
      const rec = decision && withFreshness(decision, resource);
      return {
        ...resource.toObject({ flattenMaps: true }),
        classification: rec?.isStale ? 'STALE' : rec?.classification ?? 'NOT_ANALYZED',
        savings: rec && !rec.isStale ? rec.estimatedMonthlySavings : 0,
      };
    });
    if (classification) items = items.filter(r => r.classification === classification);
    if (sortBy === 'savings') items.sort((a, b) => direction * (a.savings - b.savings));
  }
  const total = derived ? items.length : await Resource.countDocuments(filter);
  if (derived) items = items.slice(skip, skip + limit);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
};

export const getResourceById = async (resourceId, ownerId) => {
  return verifyResourceOwnership(resourceId, ownerId);
};

export const createResource = async (ownerId, payload) => {
  const data = pickResourceFields(payload);
  data.owner = ownerId;
  return Resource.create(data);
};

export const updateResource = async (resourceId, ownerId, payload) => {
  const resource = await verifyResourceOwnership(resourceId, ownerId);
  const updates = pickResourceFields(payload);
  Object.assign(resource, updates);
  if (resource.isModified()) resource.$inc('inputRevision', 1);
  await resource.save();
  return resource;
};

export const deleteResource = (resourceId, ownerId) =>
  inTransaction(async session => {
    await verifyResourceOwnership(resourceId, ownerId, session);
    const metrics = await UsageMetric.deleteMany({ resource: resourceId }, { session });
    const decisions = await Recommendation.deleteMany({ resource: resourceId, owner: ownerId }, { session });
    const parent = await Resource.deleteOne({ _id: resourceId, owner: ownerId }, { session });
    if (parent.deletedCount !== 1) throw new AppError('Resource changed during deletion.', 409);
    return {
      deletedResourceId: resourceId,
      deletedMetricsCount: metrics.deletedCount,
      deletedRecommendationsCount: decisions.deletedCount,
    };
  });

export const lookupOwnedResources = (owner, ids) =>
  Resource.find({ owner, _id: { $in: ids } }).select('_id resourceName').lean();
