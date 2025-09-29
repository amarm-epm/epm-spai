import express, { Request, Response, NextFunction } from 'express';
import { TagService } from '../services/tagService';
import {
  validateCreateTag,
  validateUpdateTag,
  validateUUID,
  validatePagination,
  validateSort,
  handleValidation,
} from '../middleware/validation';
import { createError } from '../middleware/errorHandler';
import { ApiResponse, Tag, TagQueryOptions } from '../types/models';

const router = express.Router();
const tagService = new TagService();

// Temporary auth middleware (replace with actual auth)
const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  // For now, we'll use a hardcoded user ID for testing
  // In production, this would extract user ID from JWT token
  req.userId = '550e8400-e29b-41d4-a716-446655440000'; // Mock user ID
  next();
};

// GET /api/tags - Get all tags
router.get('/',
  requireAuth,
  validatePagination(),
  validateSort(['name', 'usage_count', 'created_at', 'updated_at']),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      const sort = req.query.sort as string || 'name';
      const order = (req.query.order as string) || 'asc';

      const options: TagQueryOptions = {
        userId,
        page,
        limit,
        sort: sort as any,
        order: order as any,
      };

      const result = await tagService.getTags(options);

      const response: ApiResponse<Tag[]> = {
        success: true,
        data: result.tags,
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

// GET /api/tags/:id - Get tag by ID
router.get('/:id',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const tag = await tagService.getTagById(id, userId);

      if (!tag) {
        throw createError('Tag not found', 404);
      }

      const response: ApiResponse<Tag> = {
        success: true,
        data: tag,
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

// POST /api/tags - Create new tag
router.post('/',
  requireAuth,
  validateCreateTag(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const createData = req.body;

      const tag = await tagService.createTag(userId, createData);

      const response: ApiResponse<Tag> = {
        success: true,
        data: tag,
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

// PUT /api/tags/:id - Update tag
router.put('/:id',
  requireAuth,
  validateUUID('id'),
  validateUpdateTag(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const updateData = req.body;

      const tag = await tagService.updateTag(id, userId, updateData);

      const response: ApiResponse<Tag> = {
        success: true,
        data: tag,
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

// DELETE /api/tags/:id - Delete tag
router.delete('/:id',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      await tagService.deleteTag(id, userId);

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

// GET /api/tags/:id/usage - Get tag usage statistics
router.get('/:id/usage',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const usage = await tagService.getTagUsage(id, userId);

      const response: ApiResponse<any> = {
        success: true,
        data: usage,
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