import {
  lookupOwnedResources,
  listResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
} from '../services/resource.service.js';

export const getResources = async (req, res, next) => {
  try {
    const result = await listResources(req.user.id, req.query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getResource = async (req, res, next) => {
  try {
    const resource = await getResourceById(req.params.id, req.user.id);
    res.status(200).json({ resource });
  } catch (err) {
    next(err);
  }
};

export const postResource = async (req, res, next) => {
  try {
    const resource = await createResource(req.user.id, req.body);
    res.status(201).json({ resource });
  } catch (err) {
    next(err);
  }
};

export const putResource = async (req, res, next) => {
  try {
    const resource = await updateResource(req.params.id, req.user.id, req.body);
    res.status(200).json({ resource });
  } catch (err) {
    next(err);
  }
};

export const removeResource = async (req, res, next) => {
  try {
    const result = await deleteResource(req.params.id, req.user.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const lookupResources = async (req, res) => {
  const items = await lookupOwnedResources(req.user.id, req.body.ids);
  res.json({ items });
};
