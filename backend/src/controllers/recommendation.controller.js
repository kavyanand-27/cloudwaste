import {
  listRecommendations,
  getRecommendationById,
  updateRecommendationStatus,
} from '../services/recommendationManagement.service.js';

export const getRecommendations = async (req, res, next) => {
  try {
    const result = await listRecommendations(req.user.id, req.query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getRecommendation = async (req, res, next) => {
  try {
    const recommendation = await getRecommendationById(req.params.id, req.user.id);
    res.status(200).json({ recommendation });
  } catch (err) {
    next(err);
  }
};

export const patchRecommendationStatus = async (req, res, next) => {
  try {
    const recommendation = await updateRecommendationStatus(
      req.params.id,
      req.user.id,
      req.body.actionStatus
    );
    res.status(200).json({ recommendation });
  } catch (err) {
    next(err);
  }
};
