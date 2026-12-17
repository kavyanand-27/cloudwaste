import { validateEnvironment } from './config/environment.js';
import UsageMetric from './models/UsageMetric.js';
import User from './models/User.js';
import Resource from './models/Resource.js';
import Recommendation from './models/Recommendation.js';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

let server;

const startServer = async () => {
  try {
    const PORT = validateEnvironment(process.env);
    await connectDB();
    await Promise.all([User.init(), Resource.init(), UsageMetric.init(), Recommendation.init()]);
    server = app.listen(PORT, process.env.RENDER === 'true' ? '0.0.0.0' : undefined, () => {
      console.log(`CloudWaste backend listening on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server. Check configuration, database availability and indexes.', error.name);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`Received ${signal}. Closing HTTP server and MongoDB connection...`);
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('Error during graceful shutdown:', error.name);
    process.exit(1);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
