import express from 'express';

const router = express.Router();

// GET /api/search
router.get('/', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Search endpoint not implemented yet'
  });
});

export default router;