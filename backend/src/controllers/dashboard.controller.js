import { getDashboardSummary, getHeatmapData } from '../services/dashboard.service.js';

export const fetchDashboardSummary = async (req, res, next) => {
  try {
    const summary = await getDashboardSummary(req.user.id);
    res.status(200).json(summary);
  } catch (err) {
    next(err);
  }
};

export const fetchDashboardHeatmap = async (req, res, next) => {
  try {
    const data = await getHeatmapData(req.user.id, {
      days: req.query.days,
      limit: req.query.limit,
    });
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};
