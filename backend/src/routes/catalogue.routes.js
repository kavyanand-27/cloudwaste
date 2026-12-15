import { Router } from 'express';
import { PRICING_CATALOGUE, PRICING_DISCLAIMER } from '../config/pricingCatalogue.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', (req, res) => {
  const { cloudProvider, region } = req.query;
  let items = [...PRICING_CATALOGUE];

  if (cloudProvider) {
    items = items.filter((item) => item.cloudProvider === cloudProvider);
  }
  if (region) {
    items = items.filter((item) => item.region === region);
  }

  res.status(200).json({
    disclaimer: PRICING_DISCLAIMER,
    count: items.length,
    items,
  });
});

export default router;
