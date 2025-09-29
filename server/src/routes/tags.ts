import express from 'express';

const router = express.Router();

// GET /api/tags
router.get('/', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Get tags endpoint not implemented yet'
  });
});

// POST /api/tags
router.post('/', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Create tag endpoint not implemented yet'
  });
});

export default router;