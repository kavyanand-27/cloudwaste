import { seedDemoDataForUser } from '../services/demo.service.js';

export const seedDemo = async (req, res, next) => {
  try {
    const result = await seedDemoDataForUser(req.user.id);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};
