import {
  analyzeAllUserResources,
  analyzeSingleResource,
  getLatestResourceAnalysis,
} from '../services/analysisOrchestration.service.js';

export const runAllAnalysis = async (req, res, next) => {
  try {
    const windowDays = req.body?.windowDays ? Number(req.body.windowDays) : undefined;
    const result = await analyzeAllUserResources(req.user.id, { windowDays });
    res.status(result.failedCount ? 207 : 200).json(result);
  } catch (err) {
    next(err);
  }
};

export const runResourceAnalysis = async (req, res, next) => {
  try {
    const windowDays = req.body?.windowDays ? Number(req.body.windowDays) : undefined;
    const result = await analyzeSingleResource(req.params.id, req.user.id, { windowDays });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getResourceAnalysis = async (req, res, next) => {
  try {
    const result = await getLatestResourceAnalysis(req.params.id, req.user.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
