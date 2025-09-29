import express, { Request, Response, NextFunction } from 'express';
import { FolderService } from '../services/folderService';
import {
  validateCreateFolder,
  validateUpdateFolder,
  validateMoveFolder,
  validateUUID,
  validatePagination,
  validateSort,
  handleValidation,
} from '../middleware/validation';
import { createError } from '../middleware/errorHandler';
import { ApiResponse, FolderWithChildren } from '../types/models';

const router = express.Router();
const folderService = new FolderService();

// Temporary auth middleware (replace with actual auth)
const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  // For now, we'll use a hardcoded user ID for testing
  // In production, this would extract user ID from JWT token
  req.userId = '550e8400-e29b-41d4-a716-446655440000'; // Mock user ID
  next();
};

// GET /api/folders/tree - Get folder tree
router.get('/tree',
  requireAuth,
  validatePagination(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const maxDepth = req.query.maxDepth ? parseInt(req.query.maxDepth as string) : undefined;
      const includeEmpty = req.query.includeEmpty !== 'false';

      const folderTree = await folderService.getFolderTree(userId, {
        maxDepth,
        includeEmpty,
      });

      const response: ApiResponse<FolderWithChildren[]> = {
        success: true,
        data: folderTree,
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

// GET /api/folders/:id - Get folder by ID
router.get('/:id',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const folder = await folderService.getFolderById(id, userId);

      if (!folder) {
        throw createError('Folder not found', 404);
      }

      const response: ApiResponse<FolderWithChildren> = {
        success: true,
        data: folder,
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

// POST /api/folders - Create new folder
router.post('/',
  requireAuth,
  validateCreateFolder(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const createData = req.body;

      const folder = await folderService.createFolder(userId, createData);

      const response: ApiResponse<FolderWithChildren> = {
        success: true,
        data: folder,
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

// PUT /api/folders/:id - Update folder
router.put('/:id',
  requireAuth,
  validateUUID('id'),
  validateUpdateFolder(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const updateData = req.body;

      const folder = await folderService.updateFolder(id, userId, updateData);

      const response: ApiResponse<FolderWithChildren> = {
        success: true,
        data: folder,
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

// PATCH /api/folders/:id/move - Move folder
router.patch('/:id/move',
  requireAuth,
  validateUUID('id'),
  validateMoveFolder(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const moveData = req.body;

      const folder = await folderService.moveFolder(id, userId, moveData);

      const response: ApiResponse<FolderWithChildren> = {
        success: true,
        data: folder,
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

// DELETE /api/folders/:id - Delete folder
router.delete('/:id',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;
      const force = req.query.force === 'true';

      await folderService.deleteFolder(id, userId, force);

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

// GET /api/folders/:id/path - Get folder path breadcrumbs
router.get('/:id/path',
  requireAuth,
  validateUUID('id'),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const path = await folderService.getFolderPath(id, userId);

      const response: ApiResponse<Array<{ id: string; name: string }>> = {
        success: true,
        data: path,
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

// GET /api/folders - Get all folders (flat list)
router.get('/',
  requireAuth,
  validatePagination(),
  validateSort(['name', 'created_at', 'updated_at']),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;

      // For simplicity, return the tree structure flattened
      const folderTree = await folderService.getFolderTree(userId, {
        includeEmpty: true,
      });

      // Flatten the tree
      const flattenFolders = (folders: FolderWithChildren[]): FolderWithChildren[] => {
        let result: FolderWithChildren[] = [];
        folders.forEach(folder => {
          result.push(folder);
          if (folder.children && folder.children.length > 0) {
            result = result.concat(flattenFolders(folder.children));
          }
        });
        return result;
      };

      const flatFolders = flattenFolders(folderTree);

      const response: ApiResponse<FolderWithChildren[]> = {
        success: true,
        data: flatFolders,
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