import express, { Request, Response, NextFunction } from 'express';
import { PromptService } from '../services/promptService';
import {
  validateCreatePrompt,
  validateUpdatePrompt,
  validateMovePrompt,
  validateToggleFavorite,
  validateDuplicatePrompt,
  validateBulkUpdate,
  validateBulkDelete,
  validateUUID,
  validatePagination,
  validateSort,
  handleValidation,
} from '../middleware/validation';
import { createError } from '../middleware/errorHandler';
import { ApiResponse, PromptWithTags, PromptQueryOptions } from '../types/models';

const router = express.Router();
const promptService = new PromptService();

// Temporary auth middleware (replace with actual auth)
const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  // For now, we'll use a hardcoded user ID for testing
  // In production, this would extract user ID from JWT token
  req.userId = '550e8400-e29b-41d4-a716-446655440000'; // Mock user ID
  next();
};

// GET /api/prompts/recent - Get recent prompts (must come before /:id route)
router.get('/recent',
  requireAuth,
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const limit = parseInt(req.query.limit as string) || 10;

      const prompts = await promptService.getRecentPrompts(userId, limit);

      const response: ApiResponse<PromptWithTags[]> = {
        success: true,
        data: prompts,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/prompts/popular - Get popular prompts (must come before /:id route)
router.get('/popular',
  requireAuth,
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const limit = parseInt(req.query.limit as string) || 10;

      const prompts = await promptService.getPopularPrompts(userId, limit);

      const response: ApiResponse<PromptWithTags[]> = {
        success: true,
        data: prompts,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/prompts/bulk - Bulk update prompts (must come before /:id route)
router.patch('/bulk',
  requireAuth,
  validateBulkUpdate(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const bulkData = req.body;

      const result = await promptService.bulkUpdate(userId, bulkData);

      const response: ApiResponse<{ updated: number }> = {
        success: true,
        data: result,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/prompts/bulk - Bulk delete prompts (must come before /:id route)
router.delete('/bulk',
  requireAuth,
  validateBulkDelete(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const bulkData = req.body;

      const result = await promptService.bulkDelete(userId, bulkData);

      const response: ApiResponse<{ deleted: number }> = {
        success: true,
        data: result,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/prompts - Get prompts with filtering and pagination
router.get('/',
  requireAuth,
  validatePagination(),
  validateSort(['title', 'created_at', 'updated_at', 'usage_count', 'last_used_at']),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const sort = req.query.sort as string || 'updated_at';
      const order = (req.query.order as string) || 'desc';
      const folderId = req.query.folderId as string;
      const search = req.query.search as string;
      const favorite = req.query.favorite === 'true' ? true : req.query.favorite === 'false' ? false : undefined;
      const template = req.query.template === 'true' ? true : req.query.template === 'false' ? false : undefined;

      let tags: string[] | undefined;
      if (req.query.tags) {
        tags = Array.isArray(req.query.tags)
          ? req.query.tags as string[]
          : (req.query.tags as string).split(',').map(tag => tag.trim());
      }

      const options: PromptQueryOptions = {
        userId,
        page,
        limit,
        sort: sort as any,
        order: order as any,
        folderId,
        tags,
        search,
        favorite,
        template,
      };

      const result = await promptService.getPrompts(options);

      const response: ApiResponse<PromptWithTags[]> = {
        success: true,
        data: result.prompts,
        meta: {
          pagination: {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
          },
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/prompts/:id - Get prompt by ID
router.get('/:id',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const prompt = await promptService.getPromptById(id, userId);

      if (!prompt) {
        throw createError('Prompt not found', 404);
      }

      const response: ApiResponse<PromptWithTags> = {
        success: true,
        data: prompt,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/prompts - Create new prompt
router.post('/',
  requireAuth,
  validateCreatePrompt(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const createData = req.body;

      const prompt = await promptService.createPrompt(userId, createData);

      const response: ApiResponse<PromptWithTags> = {
        success: true,
        data: prompt,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }
);

// PUT /api/prompts/:id - Update prompt
router.put('/:id',
  requireAuth,
  validateUUID('id'),
  validateUpdatePrompt(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const updateData = req.body;

      const prompt = await promptService.updatePrompt(id, userId, updateData);

      const response: ApiResponse<PromptWithTags> = {
        success: true,
        data: prompt,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/prompts/:id - Delete prompt
router.delete('/:id',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      await promptService.deletePrompt(id, userId);

      const response: ApiResponse = {
        success: true,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/prompts/:id/duplicate - Duplicate prompt
router.post('/:id/duplicate',
  requireAuth,
  validateUUID('id'),
  validateDuplicatePrompt(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const { title, folderId } = req.body;

      const prompt = await promptService.duplicatePrompt(id, userId, title, folderId);

      const response: ApiResponse<PromptWithTags> = {
        success: true,
        data: prompt,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/prompts/:id/move - Move prompt to different folder
router.patch('/:id/move',
  requireAuth,
  validateUUID('id'),
  validateMovePrompt(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const { folderId } = req.body;

      const prompt = await promptService.updatePrompt(id, userId, { folderId });

      const response: ApiResponse<PromptWithTags> = {
        success: true,
        data: prompt,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/prompts/:id/favorite - Toggle favorite status
router.patch('/:id/favorite',
  requireAuth,
  validateUUID('id'),
  validateToggleFavorite(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const { isFavorite } = req.body;

      const prompt = await promptService.updatePrompt(id, userId, { isFavorite });

      const response: ApiResponse<PromptWithTags> = {
        success: true,
        data: prompt,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/prompts/:id/usage - Track prompt usage
router.post('/:id/usage',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      await promptService.trackUsage(id, userId);

      const response: ApiResponse = {
        success: true,
        meta: {
          timestamp: new Date().toISOString(),
        },
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
);

// Extend Request interface to include userId
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export default router;