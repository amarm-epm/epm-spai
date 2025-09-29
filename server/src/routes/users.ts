import express from 'express';

const router = express.Router();

// GET /api/users/profile
router.get('/profile', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Get user profile endpoint not implemented yet'
  });
});

// PUT /api/users/profile
router.put('/profile', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Update user profile endpoint not implemented yet'
  });
});

export default router;