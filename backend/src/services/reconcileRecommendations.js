import { activeKey, activeOptions } from '../models/Recommendation.js';
import { inTransaction } from '../utils/transaction.js';

export async function reconcileRecommendations(collection, apply = false) {
  const groups = await collection.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: { owner: '$owner', resource: '$resource' }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ]).toArray();
  if (apply) {
    for (const group of groups) {
      await inTransaction(async (session) => {
        const filter = { ...group._id, isActive: true };
        const winner = await collection.findOne(filter, { session, sort: { analyzedAt: -1, _id: -1 } });
        if (!winner) throw new Error('Group changed during reconciliation');
        await collection.updateMany({ ...filter, _id: { $ne: winner._id } },
          { $set: { isActive: false } }, { session });
      });
    }
    await collection.createIndex(activeKey, activeOptions);
  }
  const indexes = await collection.indexes().catch(err => {
    if (err.code === 26 && !apply) return []; // empty database
    throw err;
  });
  const present = indexes.some(i => JSON.stringify(i.key) === JSON.stringify(activeKey) &&
    i.unique && JSON.stringify(i.partialFilterExpression) === JSON.stringify(activeOptions.partialFilterExpression));
  if (apply && !present) throw new Error('Index verification failed');
  return { duplicateGroups: groups.length, indexVerified: present };
}
