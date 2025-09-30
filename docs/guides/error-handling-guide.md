# Error Handling Guide

**Version:** 1.0
**Date:** 2025-09-28
**Status:** Draft

## Table of Contents
1. [Overview](#overview)
2. [Error Response Format](#error-response-format)
3. [HTTP Status Codes](#http-status-codes)
4. [Error Code Reference](#error-code-reference)
5. [Client-Side Error Handling](#client-side-error-handling)
6. [Server-Side Error Handling](#server-side-error-handling)
7. [Validation Errors](#validation-errors)
8. [Authentication Errors](#authentication-errors)
9. [Business Logic Errors](#business-logic-errors)
10. [System Errors](#system-errors)
11. [Error Logging and Monitoring](#error-logging-and-monitoring)
12. [Recovery Strategies](#recovery-strategies)

## Overview

The AI Prompt Management Library API implements a comprehensive error handling system that provides clear, actionable information to help developers identify and resolve issues quickly. The system follows REST principles and provides consistent error responses across all endpoints.

### Error Handling Principles
- **Consistency**: All endpoints use the same error response format
- **Clarity**: Error messages are clear and actionable
- **Detail**: Sufficient context for debugging without exposing sensitive information
- **Internationalization**: Error messages support localization
- **Recovery**: Guidance on how to resolve errors when possible

## Error Response Format

### Standard Error Response Structure
```json
{
  "success": false,
  "errors": [
    {
      "code": "ERROR_CODE",
      "message": "Human-readable error description",
      "field": "fieldName",
      "details": {
        "constraint": "validation_rule",
        "expected": "expected_value",
        "actual": "actual_value"
      }
    }
  ],
  "meta": {
    "timestamp": "2025-09-28T17:00:00Z",
    "requestId": "req_123456789",
    "path": "/api/v1/prompts",
    "method": "POST"
  }
}
```

### Error Object Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `code` | string | Yes | Machine-readable error code |
| `message` | string | Yes | Human-readable error description |
| `field` | string | No | Specific field that caused the error |
| `details` | object | No | Additional context and debugging information |

### Meta Object Properties

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `timestamp` | string | Yes | ISO 8601 timestamp when error occurred |
| `requestId` | string | Yes | Unique identifier for request tracing |
| `path` | string | No | API endpoint path |
| `method` | string | No | HTTP method used |

## HTTP Status Codes

### Success Codes (2xx)

| Code | Description | Usage |
|------|-------------|--------|
| 200 | OK | Successful GET, PUT, PATCH requests |
| 201 | Created | Successful POST requests that create resources |
| 204 | No Content | Successful DELETE requests or operations with no response body |

### Client Error Codes (4xx)

| Code | Description | Common Scenarios |
|------|-------------|------------------|
| 400 | Bad Request | Malformed JSON, invalid query parameters |
| 401 | Unauthorized | Missing or invalid authentication token |
| 403 | Forbidden | Valid authentication but insufficient permissions |
| 404 | Not Found | Resource doesn't exist or user doesn't have access |
| 405 | Method Not Allowed | HTTP method not supported for endpoint |
| 409 | Conflict | Resource already exists, constraint violations |
| 413 | Payload Too Large | Request body exceeds size limits |
| 415 | Unsupported Media Type | Invalid Content-Type header |
| 422 | Unprocessable Entity | Valid JSON but failed validation |
| 429 | Too Many Requests | Rate limit exceeded |

### Server Error Codes (5xx)

| Code | Description | Common Scenarios |
|------|-------------|------------------|
| 500 | Internal Server Error | Unexpected server errors |
| 501 | Not Implemented | Feature not yet implemented |
| 502 | Bad Gateway | Upstream service errors |
| 503 | Service Unavailable | Temporary service downtime |
| 504 | Gateway Timeout | Request timeout to upstream services |

## Error Code Reference

### Authentication & Authorization Errors

| Code | HTTP Status | Description | Example |
|------|-------------|-------------|---------|
| `AUTHENTICATION_REQUIRED` | 401 | No authentication token provided | Missing Authorization header |
| `INVALID_TOKEN` | 401 | Authentication token is invalid | Malformed JWT token |
| `TOKEN_EXPIRED` | 401 | Authentication token has expired | JWT exp claim exceeded |
| `INVALID_CREDENTIALS` | 401 | Username/password combination is incorrect | Login attempt with wrong password |
| `ACCOUNT_LOCKED` | 401 | User account is temporarily locked | Too many failed login attempts |
| `ACCOUNT_DISABLED` | 401 | User account has been deactivated | Admin disabled account |
| `EMAIL_NOT_VERIFIED` | 401 | Email address not verified | Account requires email verification |
| `INSUFFICIENT_PERMISSIONS` | 403 | User lacks required permissions | Trying to access admin-only resource |
| `RESOURCE_ACCESS_DENIED` | 403 | User cannot access specific resource | Accessing another user's prompt |

### Validation Errors

| Code | HTTP Status | Description | Example |
|------|-------------|-------------|---------|
| `VALIDATION_ERROR` | 422 | Input validation failed | Required field missing |
| `INVALID_FORMAT` | 422 | Data format is incorrect | Invalid email format |
| `VALUE_TOO_LONG` | 422 | Value exceeds maximum length | Title longer than 500 characters |
| `VALUE_TOO_SHORT` | 422 | Value below minimum length | Password less than 8 characters |
| `INVALID_ENUM_VALUE` | 422 | Value not in allowed list | Invalid sort order value |
| `INVALID_TYPE` | 422 | Wrong data type | String provided for number field |
| `PATTERN_MISMATCH` | 422 | Value doesn't match required pattern | Username contains invalid characters |

### Resource Errors

| Code | HTTP Status | Description | Example |
|------|-------------|-------------|---------|
| `RESOURCE_NOT_FOUND` | 404 | Requested resource doesn't exist | Prompt ID not found |
| `DUPLICATE_RESOURCE` | 409 | Resource already exists | Email already registered |
| `RESOURCE_CONFLICT` | 409 | Operation conflicts with current state | Moving folder into itself |
| `DEPENDENCY_EXISTS` | 409 | Cannot delete due to dependencies | Deleting folder with prompts |
| `RESOURCE_LOCKED` | 409 | Resource is locked by another operation | Prompt being edited by another user |

### Business Logic Errors

| Code | HTTP Status | Description | Example |
|------|-------------|-------------|---------|
| `FOLDER_CIRCULAR_REFERENCE` | 422 | Folder hierarchy would create circular reference | Setting parent as descendant |
| `FOLDER_DEPTH_EXCEEDED` | 422 | Maximum folder nesting depth exceeded | Creating 21st level folder |
| `TAG_LIMIT_EXCEEDED` | 422 | Too many tags assigned to prompt | More than 20 tags on prompt |
| `PROMPT_SIZE_EXCEEDED` | 422 | Prompt content exceeds size limit | Content larger than 100KB |
| `INVALID_VARIABLE_DEFINITION` | 422 | Prompt variable definition is invalid | Variable with reserved name |

### Rate Limiting Errors

| Code | HTTP Status | Description | Example |
|------|-------------|-------------|---------|
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests within time window | Exceeded 1000 requests/hour |
| `CONCURRENT_LIMIT_EXCEEDED` | 429 | Too many concurrent requests | More than 10 simultaneous requests |

### System Errors

| Code | HTTP Status | Description | Example |
|------|-------------|-------------|---------|
| `INTERNAL_ERROR` | 500 | Unexpected server error | Database connection failed |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable | Maintenance mode |
| `EXTERNAL_SERVICE_ERROR` | 502 | External service error | Email service down |
| `REQUEST_TIMEOUT` | 504 | Request processing timeout | Query took too long |

## Client-Side Error Handling

### JavaScript/TypeScript Example

```typescript
interface ApiError {
  code: string;
  message: string;
  field?: string;
  details?: Record<string, any>;
}

interface ErrorResponse {
  success: false;
  errors: ApiError[];
  meta: {
    timestamp: string;
    requestId: string;
    path?: string;
    method?: string;
  };
}

class ApiClient {
  async handleRequest<T>(request: Promise<Response>): Promise<T> {
    try {
      const response = await request;

      if (!response.ok) {
        await this.handleErrorResponse(response);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new NetworkError('Request failed');
    }
  }

  private async handleErrorResponse(response: Response): Promise<never> {
    const errorData: ErrorResponse = await response.json();

    switch (response.status) {
      case 401:
        await this.handleAuthenticationError(errorData);
        break;
      case 403:
        throw new ForbiddenError(errorData.errors[0].message);
      case 404:
        throw new NotFoundError(errorData.errors[0].message);
      case 422:
        throw new ValidationError(errorData.errors);
      case 429:
        throw new RateLimitError(errorData.errors[0]);
      case 500:
        throw new ServerError(errorData.errors[0].message);
      default:
        throw new ApiError(errorData.errors[0]);
    }
  }

  private async handleAuthenticationError(errorData: ErrorResponse): Promise<never> {
    const error = errorData.errors[0];

    if (error.code === 'TOKEN_EXPIRED') {
      // Try to refresh token
      try {
        await this.refreshToken();
        // Retry original request
        return;
      } catch (refreshError) {
        // Refresh failed, redirect to login
        this.redirectToLogin();
      }
    }

    if (error.code === 'ACCOUNT_LOCKED') {
      const lockoutExpires = error.details?.lockoutExpires;
      throw new AccountLockedError(error.message, lockoutExpires);
    }

    throw new AuthenticationError(error.message);
  }
}

// Custom Error Classes
class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

class ValidationError extends Error {
  constructor(public errors: ApiError[]) {
    super('Validation failed');
    this.name = 'ValidationError';
  }

  getFieldErrors(): Record<string, string[]> {
    const fieldErrors: Record<string, string[]> = {};

    this.errors.forEach(error => {
      if (error.field) {
        if (!fieldErrors[error.field]) {
          fieldErrors[error.field] = [];
        }
        fieldErrors[error.field].push(error.message);
      }
    });

    return fieldErrors;
  }
}

class RateLimitError extends Error {
  constructor(
    message: string,
    public retryAfter: number
  ) {
    super(message);
    this.name = 'RateLimitError';
  }
}
```

### React Hook for Error Handling

```tsx
import { useState, useCallback } from 'react';

interface UseApiErrorReturn {
  error: string | null;
  fieldErrors: Record<string, string[]>;
  clearError: () => void;
  handleError: (error: any) => void;
}

export function useApiError(): UseApiErrorReturn {
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const clearError = useCallback(() => {
    setError(null);
    setFieldErrors({});
  }, []);

  const handleError = useCallback((error: any) => {
    if (error instanceof ValidationError) {
      setFieldErrors(error.getFieldErrors());
      setError('Please check the form for errors');
    } else if (error instanceof RateLimitError) {
      setError(`Too many requests. Please wait ${error.retryAfter} seconds.`);
    } else if (error instanceof AuthenticationError) {
      setError('Please log in to continue');
      // Redirect to login
    } else {
      setError(error.message || 'An unexpected error occurred');
    }
  }, []);

  return { error, fieldErrors, clearError, handleError };
}
```

### Form Validation Example

```tsx
import React from 'react';
import { useApiError } from './useApiError';

export function CreatePromptForm() {
  const { error, fieldErrors, clearError, handleError } = useApiError();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setIsSubmitting(true);
    clearError();

    try {
      await apiClient.createPrompt(formData);
      // Success handling
    } catch (error) {
      handleError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && (
        <div className="error-banner">
          {error}
        </div>
      )}

      <div className="form-field">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          name="title"
          className={fieldErrors.title ? 'error' : ''}
        />
        {fieldErrors.title?.map((error, index) => (
          <div key={index} className="field-error">{error}</div>
        ))}
      </div>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Creating...' : 'Create Prompt'}
      </button>
    </form>
  );
}
```

## Server-Side Error Handling

### Express.js Error Middleware

```typescript
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

interface ApiError extends Error {
  statusCode: number;
  code: string;
  field?: string;
  details?: Record<string, any>;
}

// Custom Error Classes
export class ValidationError extends Error implements ApiError {
  statusCode = 422;
  code = 'VALIDATION_ERROR';

  constructor(
    message: string,
    public field?: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error implements ApiError {
  statusCode = 404;
  code = 'RESOURCE_NOT_FOUND';

  constructor(message: string = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error implements ApiError {
  statusCode = 409;
  code = 'RESOURCE_CONFLICT';

  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

// Error Handler Middleware
export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const requestId = req.headers['x-request-id'] as string || uuidv4();

  // Log error for monitoring
  console.error(`[${requestId}] Error:`, {
    error: error.message,
    stack: error.stack,
    path: req.path,
    method: req.method,
    userId: req.user?.id,
    ip: req.ip
  });

  let statusCode = 500;
  let errorCode = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred';
  let field: string | undefined;
  let details: Record<string, any> | undefined;

  // Handle known error types
  if (error instanceof ValidationError) {
    statusCode = error.statusCode;
    errorCode = error.code;
    message = error.message;
    field = error.field;
    details = error.details;
  } else if (error instanceof NotFoundError) {
    statusCode = error.statusCode;
    errorCode = error.code;
    message = error.message;
  } else if (error instanceof ConflictError) {
    statusCode = error.statusCode;
    errorCode = error.code;
    message = error.message;
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    errorCode = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    errorCode = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  }

  // Don't expose sensitive error details in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'An unexpected error occurred';
  }

  res.status(statusCode).json({
    success: false,
    errors: [
      {
        code: errorCode,
        message,
        ...(field && { field }),
        ...(details && { details })
      }
    ],
    meta: {
      timestamp: new Date().toISOString(),
      requestId,
      path: req.path,
      method: req.method
    }
  });
}

// Async Error Wrapper
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
```

### Validation Error Handling

```typescript
import Joi from 'joi';

// Joi Validation Schema
const createPromptSchema = Joi.object({
  title: Joi.string().min(1).max(500).required()
    .messages({
      'string.empty': 'Title cannot be empty',
      'string.max': 'Title cannot exceed 500 characters',
      'any.required': 'Title is required'
    }),
  content: Joi.string().min(1).max(100000).required()
    .messages({
      'string.empty': 'Content cannot be empty',
      'string.max': 'Content cannot exceed 100,000 characters',
      'any.required': 'Content is required'
    }),
  folderId: Joi.string().uuid().allow(null),
  tags: Joi.array().items(Joi.string().min(1).max(50)).max(20)
    .messages({
      'array.max': 'Cannot have more than 20 tags'
    }),
  variables: Joi.array().items(
    Joi.object({
      name: Joi.string().pattern(/^[a-zA-Z0-9_-]+$/).required()
        .messages({
          'string.pattern.base': 'Variable name can only contain letters, numbers, underscores, and hyphens'
        }),
      type: Joi.string().valid('text', 'number', 'boolean', 'select', 'multiselect').required(),
      required: Joi.boolean().default(false)
    })
  )
});

// Validation Middleware
export function validateRequest(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const validationErrors = error.details.map(detail => {
        return new ValidationError(
          detail.message,
          detail.path.join('.'),
          {
            constraint: detail.type,
            value: detail.context?.value
          }
        );
      });

      // Send first validation error
      return next(validationErrors[0]);
    }

    req.body = value;
    next();
  };
}
```

## Validation Errors

### Common Validation Scenarios

```typescript
// Email validation
if (!isValidEmail(email)) {
  throw new ValidationError(
    'Please enter a valid email address',
    'email',
    { constraint: 'format', expected: 'user@domain.com' }
  );
}

// Password strength validation
if (!isStrongPassword(password)) {
  throw new ValidationError(
    'Password must be at least 8 characters with uppercase, lowercase, number, and special character',
    'password',
    {
      constraint: 'complexity',
      requirements: ['uppercase', 'lowercase', 'number', 'special_character'],
      minLength: 8
    }
  );
}

// Unique constraint validation
const existingUser = await User.findOne({ email });
if (existingUser) {
  throw new ConflictError('An account with this email already exists');
}

// Business rule validation
if (folder.depth >= 20) {
  throw new ValidationError(
    'Maximum folder nesting depth of 20 levels exceeded',
    'parentId',
    { constraint: 'max_depth', current: folder.depth, maximum: 20 }
  );
}
```

## Authentication Errors

### Token Validation

```typescript
import jwt from 'jsonwebtoken';

export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return next(new AuthenticationError('Authentication token required'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;

    // Check if user still exists and is active
    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      throw new AuthenticationError('Invalid user account');
    }

    // Check if email is verified for certain operations
    if (!user.emailVerified && req.path !== '/auth/verify-email') {
      throw new AuthenticationError(
        'Email verification required',
        'EMAIL_NOT_VERIFIED'
      );
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return next(new AuthenticationError('Token has expired', 'TOKEN_EXPIRED'));
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return next(new AuthenticationError('Invalid token', 'INVALID_TOKEN'));
    }

    next(error);
  }
}
```

## Business Logic Errors

### Folder Hierarchy Validation

```typescript
export async function validateFolderMove(folderId: string, newParentId: string | null) {
  if (newParentId === folderId) {
    throw new ValidationError(
      'Cannot move folder into itself',
      'parentId',
      { constraint: 'no_self_reference' }
    );
  }

  if (newParentId) {
    // Check for circular reference
    const isDescendant = await checkIfDescendant(newParentId, folderId);
    if (isDescendant) {
      throw new ValidationError(
        'Cannot move folder into its own descendant',
        'parentId',
        { constraint: 'no_circular_reference' }
      );
    }

    // Check depth limit
    const parentDepth = await getFolderDepth(newParentId);
    if (parentDepth >= 19) { // Allow for one more level
      throw new ValidationError(
        'Moving folder would exceed maximum depth of 20 levels',
        'parentId',
        { constraint: 'max_depth', currentDepth: parentDepth + 1, maxDepth: 20 }
      );
    }
  }
}
```

### Resource Ownership Validation

```typescript
export function requireOwnership(resource: any, userId: string) {
  if (resource.userId !== userId) {
    throw new ForbiddenError(
      'You do not have permission to access this resource'
    );
  }
}

export function requirePermission(user: User, permission: string) {
  if (!user.permissions.includes(permission)) {
    throw new ForbiddenError(
      `Required permission: ${permission}`
    );
  }
}
```

## System Errors

### Database Error Handling

```typescript
import { DatabaseError } from 'pg';

export function handleDatabaseError(error: DatabaseError): never {
  // Unique constraint violation
  if (error.code === '23505') {
    const constraint = error.constraint;
    if (constraint?.includes('email')) {
      throw new ConflictError('Email address already registered');
    }
    if (constraint?.includes('username')) {
      throw new ConflictError('Username already taken');
    }
    throw new ConflictError('Resource already exists');
  }

  // Foreign key constraint violation
  if (error.code === '23503') {
    throw new ValidationError('Referenced resource does not exist');
  }

  // Connection error
  if (error.code === 'ECONNREFUSED') {
    throw new ServiceUnavailableError('Database connection failed');
  }

  // Generic database error
  throw new InternalServerError('Database operation failed');
}
```

## Error Logging and Monitoring

### Structured Logging

```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

export function logError(error: Error, context: Record<string, any> = {}) {
  logger.error({
    message: error.message,
    stack: error.stack,
    ...context
  });
}

// Error monitoring integration
export function reportErrorToMonitoring(error: Error, context: Record<string, any>) {
  // Sentry, DataDog, or other monitoring service
  if (process.env.NODE_ENV === 'production') {
    // Sentry.captureException(error, { extra: context });
  }
}
```

### Health Check Endpoint

```typescript
export async function healthCheck(req: Request, res: Response) {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      database: 'healthy',
      redis: 'healthy',
      email: 'healthy'
    }
  };

  try {
    // Check database connection
    await db.raw('SELECT 1');

    // Check Redis connection
    await redis.ping();

    // Check email service
    await emailService.ping();

    res.status(200).json(health);
  } catch (error) {
    health.status = 'unhealthy';

    if (error.message.includes('database')) {
      health.services.database = 'unhealthy';
    }
    if (error.message.includes('redis')) {
      health.services.redis = 'unhealthy';
    }
    if (error.message.includes('email')) {
      health.services.email = 'unhealthy';
    }

    res.status(503).json(health);
  }
}
```

## Recovery Strategies

### Automatic Retry Logic

```typescript
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;

      // Don't retry client errors
      if (error instanceof ValidationError ||
          error instanceof NotFoundError ||
          error instanceof ForbiddenError) {
        throw error;
      }

      if (attempt === maxRetries) {
        break;
      }

      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, attempt - 1)));
    }
  }

  throw lastError!;
}
```

### Circuit Breaker Pattern

```typescript
class CircuitBreaker {
  private failures = 0;
  private lastFailureTime = 0;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

  constructor(
    private threshold: number = 5,
    private timeout: number = 60000
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new ServiceUnavailableError('Service temporarily unavailable');
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  private onFailure() {
    this.failures++;
    this.lastFailureTime = Date.now();

    if (this.failures >= this.threshold) {
      this.state = 'OPEN';
    }
  }
}
```

---

**Document Status**: Complete Draft
**Next Review Date**: 2025-10-05
**Implementation Priority**: High