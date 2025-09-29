import express from 'express';

const router = express.Router();

// GET /api/prompts
router.get('/', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Get prompts endpoint not implemented yet'
  });
});

// POST /api/prompts
router.post('/', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Create prompt endpoint not implemented yet'
  });
});

// GET /api/prompts/:id
router.get('/:id', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Get prompt by ID endpoint not implemented yet'
  });
});

// PUT /api/prompts/:id
router.put('/:id', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Update prompt endpoint not implemented yet'
  });
});

// DELETE /api/prompts/:id
router.delete('/:id', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Delete prompt endpoint not implemented yet'
  });
});

export default router;