import Resource from '../models/Resource.js';
import { bulkCreateMetrics } from './metric.service.js';
import { buildSyntheticDemoDataset } from '../data/demoDataset.js';
import { analyzeSingleResource } from './analysisOrchestration.service.js';

export const seedDemoDataForUser = async (ownerId) => {
  const dataset = buildSyntheticDemoDataset(new Date());

  let createdResources = 0;
  let existingResources = 0;
  let createdMetrics = 0;
  let recommendationsGenerated = 0;

  for (const item of dataset) {
    const identity = { owner: ownerId, isDemo: true, demoKey: item.resource.demoKey };
    let resource;
    try {
      const upsert = await Resource.findOneAndUpdate(identity,
        { $setOnInsert: { ...item.resource, ...identity, createdAt: new Date(), updatedAt: new Date() } },
        { upsert: true, returnDocument: 'after', includeResultMetadata: true, runValidators: true, timestamps: false });
      resource = upsert.value;
      if (upsert.lastErrorObject.upserted) createdResources++;
      else existingResources++;
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.owner || !error.keyPattern.demoKey) throw error;
      resource = await Resource.findOne(identity);
      if (!resource) throw error;
      existingResources++;
    }

    const result = await bulkCreateMetrics(resource.id, ownerId, item.metrics);
    createdMetrics += result.insertedCount;

    await analyzeSingleResource(resource._id.toString(), ownerId);
    recommendationsGenerated += 1;
  }

  return {
    synthetic: true,
    createdResources,
    existingResources,
    createdMetrics,
    recommendationsGenerated,
  };
};
