import mongoose from 'mongoose';
import { setTimeout as delay } from 'node:timers/promises';

// A fresh snapshot on each retry re-reads the winning write. Never replay
// a transaction whose commit outcome is unknown.
export async function inTransaction(work, retryDuplicate = () => false) {
  const session = await mongoose.startSession();
  try {
    for (let attempt = 1; ; attempt++) {
      session.startTransaction({ readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } });
      try {
        const result = await work(session);
        for (let commit = 1; ; commit++) {
          try {
            await session.commitTransaction();
            return result;
          } catch (err) {
            if (commit >= 3 || !err.hasErrorLabel?.('UnknownTransactionCommitResult')) throw err;
          }
        }
      } catch (err) {
        if (session.inTransaction()) await session.abortTransaction();
        const retryable = err.hasErrorLabel?.('TransientTransactionError') ||
          (err.code === 11000 && retryDuplicate(err.keyPattern));
        if (!retryable || attempt >= 8 || err.hasErrorLabel?.('UnknownTransactionCommitResult')) throw err;
        await delay(Math.min(500, 20 * 2 ** attempt) * (0.5 + Math.random()));
      }
    }
  } finally {
    await session.endSession();
  }
}
