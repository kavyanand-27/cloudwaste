import 'dotenv/config';
import mongoose from 'mongoose';
import Recommendation from '../src/models/Recommendation.js';
import { reconcileRecommendations } from '../src/services/reconcileRecommendations.js';

// Run with writers stopped. Only archive surplus active rows, never delete.
try {
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false });
  const collection = Recommendation.collection;
  const apply = process.argv.includes('--apply');
  console.log(await reconcileRecommendations(collection, apply));
} catch (err) {
  console.error('Recommendation migration failed', err.name, err.code);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
