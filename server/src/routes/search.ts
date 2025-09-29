import express, { Request, Response, NextFunction } from 'express';
import { SearchService } from '../services/searchService';
import { TagService } from '../services/tagService';
import {
  validateSearch,
  validatePagination,
  handleValidation,
} from '../middleware/validation';
import { createError } from '../middleware/errorHandler';
import { ApiResponse, SearchResponse, SearchQueryOptions } from '../types/models';
import { query } from 'express-validator';

const router = express.Router();
const searchService = new SearchService();
const tagService = new TagService();

// Temporary auth middleware (replace with actual auth)
const requireAuth = (req: Request, _res: Response, next: NextFunction) => {
  // For now, we'll use a hardcoded user ID for testing
  // In production, this would extract user ID from JWT token
  req.userId = '550e8400-e29b-41d4-a716-446655440000'; // Mock user ID
  next();
};

// GET /api/search - Main search endpoint
router.get('/',
  requireAuth,
  validateSearch(),
  validatePagination(),
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const searchQuery = req.query.q as string;
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50); // Max 50 results per page
      const folderId = req.query.folderId as string;
      const sort = req.query.sort as 'relevance' | 'date' | 'usage' || 'relevance';
      const includeContent = req.query.includeContent === 'true';

      // Parse tags from query parameter
      let tags: string[] | undefined;
      if (req.query.tags) {
        if (Array.isArray(req.query.tags)) {
          tags = req.query.tags as string[];
        } else {
          tags = (req.query.tags as string).split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
        }
      }

      const searchOptions: SearchQueryOptions = {
        query: searchQuery,
        userId,
        page,
        limit,
        folderId,
        tags,
        sort,
        includeContent,
      };

      const searchResult = await searchService.searchPrompts(searchOptions);

      const response: ApiResponse<SearchResponse> = {
        success: true,
        data: searchResult,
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

// GET /api/search/suggestions - Get search suggestions
router.get('/suggestions',
  requireAuth,
  [
    query('q')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Search query must be between 1 and 100 characters'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 10 })
      .withMessage('Limit must be between 1 and 10')
      .toInt(),
  ],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const searchQuery = req.query.q as string || '';
      const limit = parseInt(req.query.limit as string) || 5;

      if (searchQuery.length < 2) {
        const response: ApiResponse<string[]> = {
          success: true,
          data: [],
          meta: {
            timestamp: new Date().toISOString(),
          },
        };
        return res.json(response);
      }

      const suggestions = await searchService.getSearchSuggestions(searchQuery, userId, limit);

      const response: ApiResponse<string[]> = {
        success: true,
        data: suggestions,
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

// GET /api/search/recent - Get recent searches
router.get('/recent',
  requireAuth,
  [
    query('limit')
      .optional()
      .isInt({ min: 1, max: 20 })
      .withMessage('Limit must be between 1 and 20')
      .toInt(),
  ],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const limit = parseInt(req.query.limit as string) || 10;

      const recentSearches = await searchService.getRecentSearches(userId, limit);

      const response: ApiResponse<string[]> = {
        success: true,
        data: recentSearches,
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

// GET /api/search/quick - Quick search for autocomplete
router.get('/quick',
  requireAuth,
  [
    query('q')
      .trim()
      .notEmpty()
      .withMessage('Search query is required')
      .isLength({ min: 2, max: 100 })
      .withMessage('Search query must be between 2 and 100 characters'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 20 })
      .withMessage('Limit must be between 1 and 20')
      .toInt(),
  ],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const searchQuery = req.query.q as string;
      const limit = parseInt(req.query.limit as string) || 10;

      const results = await searchService.quickSearch(searchQuery, userId, limit);

      const response: ApiResponse<any[]> = {
        success: true,
        data: results,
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

// GET /api/search/tags - Search tags for autocomplete
router.get('/tags',
  requireAuth,
  [
    query('q')
      .optional()
      .trim()
      .isLength({ min: 1, max: 50 })
      .withMessage('Search query must be between 1 and 50 characters'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 20 })
      .withMessage('Limit must be between 1 and 20')
      .toInt(),
  ],
  handleValidation,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.userId!;
      const searchQuery = req.query.q as string || '';
      const limit = parseInt(req.query.limit as string) || 10;

      let tags;
      if (searchQuery.length > 0) {
        tags = await tagService.searchTags(userId, searchQuery, limit);
      } else {
        // Return popular tags if no search query
        tags = await tagService.getPopularTags(userId, limit);
      }

      const response: ApiResponse<any[]> = {
        success: true,
        data: tags,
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