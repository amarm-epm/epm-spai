import { Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { createError } from './errorHandler';

// Middleware to handle validation results
export const handleValidation = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const validationErrors = errors.array().map(error => ({
      field: error.type === 'field' ? error.path : undefined,
      message: error.msg,
      value: error.type === 'field' ? error.value : undefined,
    }));

    return res.status(422).json({
      success: false,
      errors: validationErrors,
      timestamp: new Date().toISOString(),
      path: req.path,
    });
  }
  next();
};

// Common validation rules
export const validateUUID = (field: string) => {
  return param(field)
    .isUUID(4)
    .withMessage(`${field} must be a valid UUID`);
};

export const validatePagination = () => {
  return [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer')
      .toInt(),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100')
      .toInt(),
  ];
};

export const validateSort = (allowedFields: string[]) => {
  return [
    query('sort')
      .optional()
      .isIn(allowedFields)
      .withMessage(`Sort field must be one of: ${allowedFields.join(', ')}`),
    query('order')
      .optional()
      .isIn(['asc', 'desc'])
      .withMessage('Order must be either asc or desc'),
  ];
};

// Folder validation rules
export const validateCreateFolder = () => {
  return [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Folder name is required')
      .isLength({ min: 1, max: 255 })
      .withMessage('Folder name must be between 1 and 255 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
    body('parentId')
      .optional()
      .isUUID(4)
      .withMessage('Parent ID must be a valid UUID'),
    body('sortOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Sort order must be a non-negative integer')
      .toInt(),
  ];
};

export const validateUpdateFolder = () => {
  return [
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Folder name cannot be empty')
      .isLength({ min: 1, max: 255 })
      .withMessage('Folder name must be between 1 and 255 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
  ];
};

export const validateMoveFolder = () => {
  return [
    body('parentId')
      .optional()
      .isUUID(4)
      .withMessage('Parent ID must be a valid UUID'),
    body('sortOrder')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Sort order must be a non-negative integer')
      .toInt(),
  ];
};

// Prompt validation rules
export const validateCreatePrompt = () => {
  return [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Prompt title is required')
      .isLength({ min: 1, max: 500 })
      .withMessage('Prompt title must be between 1 and 500 characters'),
    body('content')
      .trim()
      .notEmpty()
      .withMessage('Prompt content is required')
      .isLength({ min: 1, max: 1048576 }) // 1MB limit
      .withMessage('Prompt content must not exceed 1MB'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
    body('folderId')
      .optional({ nullable: true, checkFalsy: true })
      .custom((value) => {
        if (value === null || value === undefined || value === '') {
          return true; // Allow null, undefined, or empty string
        }
        // If value is provided, it must be a valid UUID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(value)) {
          throw new Error('Folder ID must be a valid UUID');
        }
        return true;
      })
      .withMessage('Folder ID must be a valid UUID'),
    body('variables')
      .optional()
      .isArray()
      .withMessage('Variables must be an array'),
    body('variables.*.name')
      .if(body('variables').exists())
      .trim()
      .notEmpty()
      .withMessage('Variable name is required')
      .isLength({ min: 1, max: 100 })
      .withMessage('Variable name must be between 1 and 100 characters'),
    body('variables.*.type')
      .if(body('variables').exists())
      .isIn(['text', 'number', 'boolean', 'select', 'multiselect'])
      .withMessage('Variable type must be one of: text, number, boolean, select, multiselect'),
    body('tags')
      .optional()
      .isArray({ max: 20 })
      .withMessage('Tags must be an array with maximum 20 items'),
    body('tags.*')
      .if(body('tags').exists())
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Tag name must be between 1 and 100 characters')
      .matches(/^[a-zA-Z0-9_\s-]+$/)
      .withMessage('Tag name can only contain letters, numbers, spaces, hyphens, and underscores'),
    body('isTemplate')
      .optional()
      .isBoolean()
      .withMessage('isTemplate must be a boolean')
      .toBoolean(),
  ];
};

export const validateUpdatePrompt = () => {
  return [
    body('title')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Prompt title cannot be empty')
      .isLength({ min: 1, max: 500 })
      .withMessage('Prompt title must be between 1 and 500 characters'),
    body('content')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Prompt content cannot be empty')
      .isLength({ min: 1, max: 1048576 })
      .withMessage('Prompt content must not exceed 1MB'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
    body('folderId')
      .optional({ nullable: true, checkFalsy: true })
      .custom((value) => {
        if (value === null || value === undefined || value === '') {
          return true; // Allow null, undefined, or empty string
        }
        // If value is provided, it must be a valid UUID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(value)) {
          throw new Error('Folder ID must be a valid UUID');
        }
        return true;
      })
      .withMessage('Folder ID must be a valid UUID'),
    body('variables')
      .optional()
      .isArray()
      .withMessage('Variables must be an array'),
    body('tags')
      .optional()
      .isArray({ max: 20 })
      .withMessage('Tags must be an array with maximum 20 items'),
    body('isFavorite')
      .optional()
      .isBoolean()
      .withMessage('isFavorite must be a boolean')
      .toBoolean(),
    body('isTemplate')
      .optional()
      .isBoolean()
      .withMessage('isTemplate must be a boolean')
      .toBoolean(),
  ];
};

export const validateMovePrompt = () => {
  return [
    body('folderId')
      .optional({ nullable: true, checkFalsy: true })
      .custom((value) => {
        if (value === null || value === undefined || value === '') {
          return true; // Allow null, undefined, or empty string
        }
        // If value is provided, it must be a valid UUID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(value)) {
          throw new Error('Folder ID must be a valid UUID');
        }
        return true;
      })
      .withMessage('Folder ID must be a valid UUID'),
  ];
};

export const validateToggleFavorite = () => {
  return [
    body('isFavorite')
      .isBoolean()
      .withMessage('isFavorite must be a boolean')
      .toBoolean(),
  ];
};

export const validateDuplicatePrompt = () => {
  return [
    body('title')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Title cannot be empty')
      .isLength({ min: 1, max: 500 })
      .withMessage('Title must be between 1 and 500 characters'),
    body('folderId')
      .optional({ nullable: true, checkFalsy: true })
      .custom((value) => {
        if (value === null || value === undefined || value === '') {
          return true; // Allow null, undefined, or empty string
        }
        // If value is provided, it must be a valid UUID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(value)) {
          throw new Error('Folder ID must be a valid UUID');
        }
        return true;
      })
      .withMessage('Folder ID must be a valid UUID'),
  ];
};

// Tag validation rules
export const validateCreateTag = () => {
  return [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Tag name is required')
      .isLength({ min: 1, max: 100 })
      .withMessage('Tag name must be between 1 and 100 characters')
      .matches(/^[a-zA-Z0-9_\s-]+$/)
      .withMessage('Tag name can only contain letters, numbers, spaces, hyphens, and underscores'),
    body('color')
      .optional()
      .matches(/^#[0-9A-Fa-f]{6}$/)
      .withMessage('Color must be a valid hex color code'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
  ];
};

export const validateUpdateTag = () => {
  return [
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Tag name cannot be empty')
      .isLength({ min: 1, max: 100 })
      .withMessage('Tag name must be between 1 and 100 characters')
      .matches(/^[a-zA-Z0-9_\s-]+$/)
      .withMessage('Tag name can only contain letters, numbers, spaces, hyphens, and underscores'),
    body('color')
      .optional()
      .matches(/^#[0-9A-Fa-f]{6}$/)
      .withMessage('Color must be a valid hex color code'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Description must not exceed 1000 characters'),
  ];
};

// Search validation rules
export const validateSearch = () => {
  return [
    query('q')
      .trim()
      .notEmpty()
      .withMessage('Search query is required')
      .isLength({ min: 1, max: 1000 })
      .withMessage('Search query must be between 1 and 1000 characters'),
    query('folderId')
      .optional()
      .isUUID(4)
      .withMessage('Folder ID must be a valid UUID'),
    query('tags')
      .optional()
      .customSanitizer((value) => {
        if (typeof value === 'string') {
          return value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
        }
        return value;
      }),
    query('includeContent')
      .optional()
      .isBoolean()
      .withMessage('includeContent must be a boolean')
      .toBoolean(),
  ];
};

// Bulk operations validation
export const validateBulkUpdate = () => {
  return [
    body('promptIds')
      .isArray({ min: 1, max: 100 })
      .withMessage('promptIds must be an array with 1-100 items'),
    body('promptIds.*')
      .isUUID(4)
      .withMessage('All prompt IDs must be valid UUIDs'),
    body('operation')
      .isIn(['move', 'delete', 'favorite', 'unfavorite'])
      .withMessage('Operation must be one of: move, delete, favorite, unfavorite'),
    body('data')
      .if(body('operation').equals('move'))
      .isObject()
      .withMessage('Data object is required for move operation'),
    body('data.folderId')
      .if(body('operation').equals('move'))
      .optional()
      .isUUID(4)
      .withMessage('Folder ID must be a valid UUID'),
  ];
};

export const validateBulkDelete = () => {
  return [
    body('promptIds')
      .isArray({ min: 1, max: 100 })
      .withMessage('promptIds must be an array with 1-100 items'),
    body('promptIds.*')
      .isUUID(4)
      .withMessage('All prompt IDs must be valid UUIDs'),
  ];
};