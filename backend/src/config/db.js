import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export const getDbStatus = () => {
  const state = mongoose.connection.readyState;
  return {
    state,
    status: READY_STATE_LABELS[state] || 'unknown',
    connected: state === 1,
  };
};

export const connectDB = async () => {
  if (process.env.NODE_ENV === 'test' || process.env.VITEST) throw new Error('Use an isolated test database.');
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.name);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log('MongoDB connected');
  return mongoose.connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};
