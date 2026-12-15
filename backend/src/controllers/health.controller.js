import { getDbStatus } from '../config/db.js';

export const getHealth = (req, res) => {
  const db = getDbStatus();

  res.status(200).json({
    status: 'ok',
    service: 'cloudwaste-backend',
    database: {
      status: db.status,
      connected: db.connected,
    },
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
  });
};
