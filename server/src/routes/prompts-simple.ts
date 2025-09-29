import express from 'express';

const router = express.Router();

// Simple in-memory storage for testing
let prompts: any[] = [
  {
    id: '1',
    title: 'Sample Prompt',
    content: 'This is a sample prompt for {{name}}',
    description: 'A demo prompt',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];

// GET /api/prompts - Get all prompts
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: prompts,
    meta: {
      timestamp: new Date().toISOString(),
      total: prompts.length,
    }
  });
});

// GET /api/prompts/:id - Get prompt by ID
router.get('/:id', (req, res) => {
  const prompt = prompts.find(p => p.id === req.params.id);
  if (!prompt) {
    return res.status(404).json({
      success: false,
      error: { message: 'Prompt not found', code: 'NOT_FOUND' },
      timestamp: new Date().toISOString()
    });
  }

  res.json({
    success: true,
    data: prompt,
    meta: { timestamp: new Date().toISOString() }
  });
});

// POST /api/prompts - Create new prompt
router.post('/', (req, res) => {
  const newPrompt = {
    id: (prompts.length + 1).toString(),
    title: req.body.title || 'Untitled Prompt',
    content: req.body.content || '',
    description: req.body.description || '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  prompts.push(newPrompt);

  res.status(201).json({
    success: true,
    data: newPrompt,
    meta: { timestamp: new Date().toISOString() }
  });
});

// PUT /api/prompts/:id - Update prompt
router.put('/:id', (req, res) => {
  const index = prompts.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { message: 'Prompt not found', code: 'NOT_FOUND' },
      timestamp: new Date().toISOString()
    });
  }

  prompts[index] = {
    ...prompts[index],
    title: req.body.title || prompts[index].title,
    content: req.body.content || prompts[index].content,
    description: req.body.description || prompts[index].description,
    updated_at: new Date().toISOString(),
  };

  res.json({
    success: true,
    data: prompts[index],
    meta: { timestamp: new Date().toISOString() }
  });
});

// DELETE /api/prompts/:id - Delete prompt
router.delete('/:id', (req, res) => {
  const index = prompts.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { message: 'Prompt not found', code: 'NOT_FOUND' },
      timestamp: new Date().toISOString()
    });
  }

  prompts.splice(index, 1);

  res.json({
    success: true,
    meta: { timestamp: new Date().toISOString() }
  });
});

export default router;