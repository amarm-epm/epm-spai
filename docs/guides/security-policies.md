# Security Policies & Rate Limiting

**Version:** 1.0
**Date:** 2025-09-28
**Status:** Draft

## Table of Contents
1. [Overview](#overview)
2. [Rate Limiting Policies](#rate-limiting-policies)
3. [Authentication Security](#authentication-security)
4. [Input Validation & Sanitization](#input-validation--sanitization)
5. [Data Protection](#data-protection)
6. [API Security Headers](#api-security-headers)
7. [CORS Configuration](#cors-configuration)
8. [File Upload Security](#file-upload-security)
9. [SQL Injection Prevention](#sql-injection-prevention)
10. [XSS Protection](#xss-protection)
11. [CSRF Protection](#csrf-protection)
12. [Security Monitoring](#security-monitoring)
13. [Incident Response](#incident-response)
14. [Compliance Requirements](#compliance-requirements)

## Overview

The AI Prompt Management Library implements comprehensive security measures to protect user data, prevent abuse, and ensure system availability. This document outlines all security policies, rate limiting strategies, and protection mechanisms implemented across the API.

### Security Principles
- **Defense in Depth**: Multiple layers of security controls
- **Zero Trust**: Verify all requests and users
- **Least Privilege**: Minimal necessary access rights
- **Data Minimization**: Collect and store only necessary data
- **Transparency**: Clear security practices and incident reporting

## Rate Limiting Policies

### Rate Limiting Strategy

The API implements a multi-tier rate limiting system using sliding window counters with Redis for distributed rate limiting across multiple server instances.

#### Rate Limit Tiers

##### Unauthenticated Users
```yaml
Authentication Endpoints:
  - POST /auth/login: 5 requests/minute/IP
  - POST /auth/register: 3 requests/minute/IP
  - POST /auth/forgot-password: 2 requests/minute/IP
  - POST /auth/reset-password: 3 requests/minute/IP
  - POST /auth/verify-email: 5 requests/minute/IP

Global Unauthenticated:
  - All endpoints: 20 requests/minute/IP
```

##### Authenticated Users (Standard Tier)
```yaml
General API:
  - All endpoints: 1000 requests/hour/user
  - Burst allowance: 100 requests/minute/user

Search Operations:
  - GET /search: 100 requests/minute/user
  - GET /search/suggestions: 60 requests/minute/user

CRUD Operations:
  - POST /prompts: 50 requests/minute/user
  - PUT /prompts/*: 100 requests/minute/user
  - DELETE /prompts/*: 20 requests/minute/user
  - POST /folders: 30 requests/minute/user

File Operations:
  - POST /users/me/avatar: 5 requests/minute/user
  - POST /import: 3 requests/hour/user
  - GET /export: 10 requests/hour/user

WebSocket Connections:
  - Connection attempts: 10/minute/user
  - Message rate: 60 messages/minute/connection
```

##### Premium Users (Future Enhancement)
```yaml
General API:
  - All endpoints: 5000 requests/hour/user
  - Burst allowance: 500 requests/minute/user

Enhanced Limits:
  - Search operations: 500 requests/minute/user
  - File operations: 25 requests/minute/user
  - Export operations: 50 requests/hour/user
```

### Rate Limiting Implementation

#### Redis-Based Sliding Window

```typescript
import Redis from 'ioredis';

class RateLimiter {
  private redis: Redis;

  constructor(redisUrl: string) {
    this.redis = new Redis(redisUrl);
  }

  async checkLimit(
    identifier: string,
    limit: number,
    windowSeconds: number,
    cost: number = 1
  ): Promise<RateLimitResult> {
    const key = `rate_limit:${identifier}`;
    const now = Date.now();
    const window = windowSeconds * 1000;

    // Sliding window implementation
    const pipeline = this.redis.pipeline();

    // Remove expired entries
    pipeline.zremrangebyscore(key, 0, now - window);

    // Count current requests
    pipeline.zcard(key);

    // Add current request
    pipeline.zadd(key, now, `${now}-${Math.random()}`);

    // Set expiration
    pipeline.expire(key, windowSeconds);

    const results = await pipeline.exec();
    const currentCount = results![1][1] as number;

    const remaining = Math.max(0, limit - currentCount - cost);
    const resetTime = Math.ceil((now + window) / 1000);

    return {
      allowed: currentCount + cost <= limit,
      limit,
      remaining,
      resetTime,
      retryAfter: remaining === 0 ? Math.ceil(window / 1000) : null
    };
  }
}

interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetTime: number;
  retryAfter: number | null;
}
```

#### Express Middleware

```typescript
import { Request, Response, NextFunction } from 'express';

interface RateLimitConfig {
  windowMs: number;
  max: number;
  keyGenerator?: (req: Request) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

export function createRateLimit(config: RateLimitConfig) {
  const rateLimiter = new RateLimiter(process.env.REDIS_URL!);

  return async (req: Request, res: Response, next: NextFunction) => {
    const key = config.keyGenerator ?
      config.keyGenerator(req) :
      `${req.ip}:${req.path}`;

    try {
      const result = await rateLimiter.checkLimit(
        key,
        config.max,
        Math.floor(config.windowMs / 1000)
      );

      // Set rate limit headers
      res.set({
        'X-RateLimit-Limit': config.max.toString(),
        'X-RateLimit-Remaining': result.remaining.toString(),
        'X-RateLimit-Reset': result.resetTime.toString(),
        'X-RateLimit-Policy': `${config.max};w=${config.windowMs / 1000}`
      });

      if (!result.allowed) {
        if (result.retryAfter) {
          res.set('Retry-After', result.retryAfter.toString());
        }

        return res.status(429).json({
          success: false,
          errors: [{
            code: 'RATE_LIMIT_EXCEEDED',
            message: `Rate limit exceeded. Try again in ${result.retryAfter} seconds.`,
            retryAfter: result.retryAfter
          }]
        });
      }

      next();
    } catch (error) {
      // Rate limiter failure - allow request but log error
      console.error('Rate limiter error:', error);
      next();
    }
  };
}

// Specific rate limiters
export const authRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  keyGenerator: (req) => `auth:${req.ip}`
});

export const userRateLimit = createRateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 1000,
  keyGenerator: (req) => `user:${req.user?.id || req.ip}`
});

export const searchRateLimit = createRateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  keyGenerator: (req) => `search:${req.user?.id}`
});
```

### Rate Limit Response Headers

```http
HTTP/1.1 200 OK
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1632850800
X-RateLimit-Policy: 1000;w=3600

HTTP/1.1 429 Too Many Requests
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1632850800
Retry-After: 60
```

## Authentication Security

### JWT Token Security

#### Token Configuration
```typescript
const JWT_CONFIG = {
  algorithm: 'RS256',
  issuer: 'https://api.promptlibrary.com',
  audience: 'promptlibrary-app',
  accessTokenExpiry: '1h',
  refreshTokenExpiry: '30d',
  keyRotationInterval: '30d'
};

// Key management
class KeyManager {
  private keys: Map<string, CryptoKey> = new Map();
  private currentKeyId: string;

  constructor() {
    this.rotateKeys();
    // Rotate keys monthly
    setInterval(() => this.rotateKeys(), 30 * 24 * 60 * 60 * 1000);
  }

  async rotateKeys() {
    const keyPair = await crypto.subtle.generateKey(
      {
        name: 'RSA-PSS',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256'
      },
      true,
      ['sign', 'verify']
    );

    this.currentKeyId = `key-${Date.now()}`;
    this.keys.set(this.currentKeyId, keyPair.privateKey);

    // Keep previous keys for 60 days to handle existing tokens
    setTimeout(() => {
      this.keys.delete(this.currentKeyId);
    }, 60 * 24 * 60 * 60 * 1000);
  }
}
```

#### Secure Token Storage
```typescript
// Client-side token management
class TokenManager {
  private accessToken: string | null = null;
  private refreshTokenCookie = 'refreshToken';

  setAccessToken(token: string) {
    // Store in memory only (not localStorage/sessionStorage)
    this.accessToken = token;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  setRefreshToken(token: string) {
    // Store in httpOnly, secure, sameSite=strict cookie
    document.cookie = `${this.refreshTokenCookie}=${token}; ` +
      'HttpOnly; Secure; SameSite=Strict; Path=/auth; Max-Age=2592000';
  }

  clearTokens() {
    this.accessToken = null;
    document.cookie = `${this.refreshTokenCookie}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/auth`;
  }
}
```

### Password Security

#### Password Requirements
```typescript
const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecialChar: true,
  noCommonPasswords: true,
  noPersonalInfo: true
};

class PasswordValidator {
  private commonPasswords: Set<string>;

  constructor() {
    // Load common passwords list (10,000 most common)
    this.commonPasswords = new Set(COMMON_PASSWORDS);
  }

  validate(password: string, userInfo?: UserInfo): ValidationResult {
    const errors: string[] = [];

    if (password.length < PASSWORD_REQUIREMENTS.minLength) {
      errors.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`);
    }

    if (password.length > PASSWORD_REQUIREMENTS.maxLength) {
      errors.push(`Password cannot exceed ${PASSWORD_REQUIREMENTS.maxLength} characters`);
    }

    if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (PASSWORD_REQUIREMENTS.requireNumber && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (PASSWORD_REQUIREMENTS.requireSpecialChar && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    if (this.commonPasswords.has(password.toLowerCase())) {
      errors.push('This password is too common. Please choose a different password.');
    }

    if (userInfo && this.containsPersonalInfo(password, userInfo)) {
      errors.push('Password cannot contain personal information');
    }

    return {
      valid: errors.length === 0,
      errors,
      strength: this.calculateStrength(password)
    };
  }

  private containsPersonalInfo(password: string, userInfo: UserInfo): boolean {
    const lowerPassword = password.toLowerCase();
    const checks = [
      userInfo.firstName?.toLowerCase(),
      userInfo.lastName?.toLowerCase(),
      userInfo.username?.toLowerCase(),
      userInfo.email?.split('@')[0]?.toLowerCase()
    ].filter(Boolean);

    return checks.some(info =>
      info && info.length > 2 && lowerPassword.includes(info)
    );
  }
}
```

#### Password Hashing
```typescript
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Account lockout mechanism
class AccountLockout {
  private attempts: Map<string, AttemptInfo> = new Map();

  async recordFailedAttempt(identifier: string): Promise<LockoutInfo> {
    const now = Date.now();
    const info = this.attempts.get(identifier) || {
      count: 0,
      firstAttempt: now,
      lastAttempt: now
    };

    info.count++;
    info.lastAttempt = now;

    // Reset counter after 15 minutes
    if (now - info.firstAttempt > 15 * 60 * 1000) {
      info.count = 1;
      info.firstAttempt = now;
    }

    this.attempts.set(identifier, info);

    const isLocked = info.count >= 5;
    const lockoutDuration = this.calculateLockoutDuration(info.count);

    return {
      isLocked,
      attemptsRemaining: Math.max(0, 5 - info.count),
      lockoutExpires: isLocked ? now + lockoutDuration : null
    };
  }

  private calculateLockoutDuration(attempts: number): number {
    // Exponential backoff: 5min, 15min, 30min, 1hr, 2hr
    const durations = [5, 15, 30, 60, 120];
    const index = Math.min(attempts - 5, durations.length - 1);
    return durations[index] * 60 * 1000;
  }
}
```

## Input Validation & Sanitization

### Request Validation Pipeline

```typescript
import DOMPurify from 'isomorphic-dompurify';
import validator from 'validator';

class InputSanitizer {
  static sanitizeString(input: string): string {
    // Remove null bytes and control characters
    return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  }

  static sanitizeHtml(input: string): string {
    return DOMPurify.sanitize(input, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: []
    });
  }

  static validateEmail(email: string): boolean {
    return validator.isEmail(email) && email.length <= 255;
  }

  static validateUrl(url: string): boolean {
    return validator.isURL(url, {
      protocols: ['http', 'https'],
      require_protocol: true,
      require_host: true,
      require_valid_protocol: true,
      allow_underscores: false,
      host_whitelist: false,
      host_blacklist: false,
      allow_trailing_dot: false,
      allow_protocol_relative_urls: false
    });
  }

  static validateUuid(uuid: string): boolean {
    return validator.isUUID(uuid, 4);
  }
}

// Middleware for request sanitization
export function sanitizeRequest(req: Request, res: Response, next: NextFunction) {
  // Sanitize all string inputs
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }

  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }

  next();
}

function sanitizeObject(obj: any): any {
  if (typeof obj === 'string') {
    return InputSanitizer.sanitizeString(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }

  if (obj && typeof obj === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeObject(value);
    }
    return sanitized;
  }

  return obj;
}
```

### Content Security Validation

```typescript
class ContentValidator {
  // Validate prompt content for malicious patterns
  static validatePromptContent(content: string): ValidationResult {
    const dangerous_patterns = [
      // Script injection attempts
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      // Javascript protocol
      /javascript:/gi,
      // Data URLs with script
      /data:.*script/gi,
      // Event handlers
      /on\w+\s*=/gi,
      // SQL injection patterns
      /(\b(union|select|insert|update|delete|drop|create|alter)\b.*\b(from|where|into|values|table|database)\b)/gi
    ];

    const violations = dangerous_patterns
      .map((pattern, index) => ({ pattern, index, matches: content.match(pattern) }))
      .filter(result => result.matches);

    return {
      valid: violations.length === 0,
      violations: violations.map(v => ({
        type: 'dangerous_content',
        pattern: v.pattern.toString(),
        matches: v.matches
      }))
    };
  }

  // Validate file uploads
  static validateFileUpload(file: Express.Multer.File): ValidationResult {
    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/json',
      'text/plain',
      'text/markdown'
    ];

    const maxSizes = {
      'image/*': 5 * 1024 * 1024, // 5MB for images
      'application/json': 10 * 1024 * 1024, // 10MB for JSON
      'text/*': 1 * 1024 * 1024 // 1MB for text files
    };

    const errors: string[] = [];

    // Check MIME type
    if (!allowedMimeTypes.includes(file.mimetype)) {
      errors.push(`File type ${file.mimetype} is not allowed`);
    }

    // Check file size
    const category = file.mimetype.split('/')[0] + '/*';
    const maxSize = maxSizes[category] || maxSizes[file.mimetype];

    if (maxSize && file.size > maxSize) {
      errors.push(`File size ${file.size} exceeds maximum of ${maxSize} bytes`);
    }

    // Check file extension matches MIME type
    const expectedExtensions = {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/gif': ['.gif'],
      'image/webp': ['.webp'],
      'application/json': ['.json'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md']
    };

    const ext = path.extname(file.originalname).toLowerCase();
    const expected = expectedExtensions[file.mimetype];

    if (expected && !expected.includes(ext)) {
      errors.push(`File extension ${ext} doesn't match MIME type ${file.mimetype}`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}
```

## Data Protection

### Encryption at Rest

```typescript
import crypto from 'crypto';

class DataEncryption {
  private algorithm = 'aes-256-gcm';
  private keyDerivationIterations = 100000;

  async encryptSensitiveData(data: string, key: string): Promise<EncryptedData> {
    const salt = crypto.randomBytes(16);
    const iv = crypto.randomBytes(12);

    const derivedKey = crypto.pbkdf2Sync(key, salt, this.keyDerivationIterations, 32, 'sha256');
    const cipher = crypto.createCipher(this.algorithm, derivedKey);

    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return {
      encrypted,
      salt: salt.toString('hex'),
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  async decryptSensitiveData(encryptedData: EncryptedData, key: string): Promise<string> {
    const salt = Buffer.from(encryptedData.salt, 'hex');
    const iv = Buffer.from(encryptedData.iv, 'hex');
    const authTag = Buffer.from(encryptedData.authTag, 'hex');

    const derivedKey = crypto.pbkdf2Sync(key, salt, this.keyDerivationIterations, 32, 'sha256');
    const decipher = crypto.createDecipher(this.algorithm, derivedKey);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }
}
```

### Personal Data Handling

```typescript
// GDPR-compliant data handling
class PersonalDataHandler {
  static readonly PERSONAL_DATA_FIELDS = [
    'email',
    'firstName',
    'lastName',
    'ipAddress',
    'userAgent'
  ];

  // Pseudonymization for analytics
  static pseudonymizeUser(userId: string): string {
    const hash = crypto.createHash('sha256');
    hash.update(userId + process.env.PSEUDONYM_SALT);
    return hash.digest('hex').substring(0, 16);
  }

  // Data retention policies
  static async cleanupExpiredData(): Promise<void> {
    // Delete audit logs older than 2 years
    await db.query(`
      DELETE FROM audit_logs
      WHERE created_at < NOW() - INTERVAL '2 years'
    `);

    // Delete inactive user sessions
    await db.query(`
      DELETE FROM user_sessions
      WHERE last_accessed_at < NOW() - INTERVAL '30 days'
        OR expires_at < NOW()
    `);

    // Anonymize deleted user data after 30 days
    await db.query(`
      UPDATE users
      SET
        email = 'deleted-' || id || '@example.com',
        first_name = 'Deleted',
        last_name = 'User',
        avatar_url = NULL
      WHERE is_deleted = TRUE
        AND updated_at < NOW() - INTERVAL '30 days'
    `);
  }

  // Data export for GDPR requests
  static async exportUserData(userId: string): Promise<UserDataExport> {
    const [user, prompts, folders, tags, sessions] = await Promise.all([
      db.query('SELECT * FROM users WHERE id = ?', [userId]),
      db.query('SELECT * FROM prompts WHERE user_id = ?', [userId]),
      db.query('SELECT * FROM folders WHERE user_id = ?', [userId]),
      db.query('SELECT * FROM tags WHERE user_id = ?', [userId]),
      db.query('SELECT * FROM user_sessions WHERE user_id = ?', [userId])
    ]);

    return {
      user: user[0],
      prompts,
      folders,
      tags,
      sessions: sessions.map(s => ({
        ...s,
        session_token: '[REDACTED]',
        refresh_token: '[REDACTED]'
      })),
      exportedAt: new Date().toISOString()
    };
  }
}
```

## API Security Headers

### Security Headers Middleware

```typescript
export function securityHeaders(req: Request, res: Response, next: NextFunction) {
  // Content Security Policy
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; '));

  // Security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', [
    'geolocation=()',
    'microphone=()',
    'camera=()',
    'payment=()',
    'usb=()',
    'magnetometer=()',
    'gyroscope=()',
    'speaker=()',
    'vibrate=()',
    'fullscreen=()',
    'sync-xhr=()'
  ].join(', '));

  // HSTS (only in production with HTTPS)
  if (process.env.NODE_ENV === 'production' && req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  next();
}
```

## CORS Configuration

```typescript
import cors from 'cors';

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      'https://app.promptlibrary.com',
      'https://www.promptlibrary.com',
      // Development origins
      'http://localhost:3000',
      'http://localhost:3001'
    ];

    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'X-Request-ID'
  ],
  exposedHeaders: [
    'X-RateLimit-Limit',
    'X-RateLimit-Remaining',
    'X-RateLimit-Reset',
    'X-Request-ID'
  ],
  maxAge: 86400 // 24 hours
};

export const corsMiddleware = cors(corsOptions);
```

## File Upload Security

```typescript
import multer from 'multer';
import path from 'path';

// Secure file upload configuration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
    files: 1,
    fields: 5,
    fieldNameSize: 50,
    fieldSize: 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'application/json',
      'text/plain'
    ];

    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not allowed`));
    }
  }
});

// Virus scanning (integration example)
class VirusScanner {
  static async scanFile(buffer: Buffer): Promise<ScanResult> {
    // Integration with ClamAV or similar
    try {
      const result = await clamScan.scanBuffer(buffer);
      return {
        clean: result.isInfected === false,
        threats: result.viruses || []
      };
    } catch (error) {
      // Fail secure - reject file if scan fails
      return {
        clean: false,
        threats: ['SCAN_FAILED'],
        error: error.message
      };
    }
  }
}

export const secureUpload = [
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction) => {
    if (!req.file) {
      return next();
    }

    // Validate file
    const validation = ContentValidator.validateFileUpload(req.file);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        errors: validation.errors.map(error => ({
          code: 'INVALID_FILE',
          message: error
        }))
      });
    }

    // Scan for viruses
    const scanResult = await VirusScanner.scanFile(req.file.buffer);
    if (!scanResult.clean) {
      return res.status(400).json({
        success: false,
        errors: [{
          code: 'MALICIOUS_FILE',
          message: 'File contains malicious content',
          details: { threats: scanResult.threats }
        }]
      });
    }

    next();
  }
];
```

## SQL Injection Prevention

```typescript
// Using parameterized queries with knex.js
class SecureDatabase {
  // Correct: Parameterized query
  static async getUserPrompts(userId: string, folderId?: string) {
    const query = db('prompts')
      .select('*')
      .where('user_id', userId)
      .where('is_deleted', false);

    if (folderId) {
      query.where('folder_id', folderId);
    }

    return query;
  }

  // Correct: Using query builder
  static async searchPrompts(userId: string, searchTerm: string) {
    return db('prompts')
      .select('*')
      .where('user_id', userId)
      .where('is_deleted', false)
      .where(function() {
        this.whereRaw('to_tsvector(title) @@ plainto_tsquery(?)', [searchTerm])
          .orWhereRaw('to_tsvector(content) @@ plainto_tsquery(?)', [searchTerm]);
      });
  }

  // Input validation for dynamic queries
  static validateSortField(field: string): boolean {
    const allowedFields = ['title', 'created_at', 'updated_at', 'usage_count'];
    return allowedFields.includes(field);
  }

  static validateSortOrder(order: string): boolean {
    return ['asc', 'desc'].includes(order.toLowerCase());
  }
}
```

## XSS Protection

```typescript
import createDOMPurify from 'isomorphic-dompurify';

class XSSProtection {
  private static purify = createDOMPurify();

  static sanitizeOutput(input: string, context: 'html' | 'attribute' | 'text' = 'text'): string {
    switch (context) {
      case 'html':
        return this.purify.sanitize(input, {
          ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'code', 'pre'],
          ALLOWED_ATTR: []
        });

      case 'attribute':
        return this.purify.sanitize(input, {
          ALLOWED_TAGS: [],
          ALLOWED_ATTR: []
        });

      case 'text':
      default:
        return input
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');
    }
  }

  // Validate and sanitize prompt content
  static sanitizePromptContent(content: string): string {
    // Allow markdown-style formatting but prevent script injection
    return this.purify.sanitize(content, {
      ALLOWED_TAGS: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'strong', 'em', 'code', 'pre', 'ul', 'ol', 'li'],
      ALLOWED_ATTR: {
        'code': ['class'],
        'pre': ['class']
      },
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
      FORBID_ATTR: ['style', 'onload', 'onerror', 'onclick']
    });
  }
}

// Response sanitization middleware
export function sanitizeResponse(req: Request, res: Response, next: NextFunction) {
  const originalJson = res.json;

  res.json = function(obj: any) {
    if (obj && typeof obj === 'object') {
      obj = sanitizeResponseObject(obj);
    }
    return originalJson.call(this, obj);
  };

  next();
}

function sanitizeResponseObject(obj: any): any {
  if (typeof obj === 'string') {
    return XSSProtection.sanitizeOutput(obj);
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeResponseObject);
  }

  if (obj && typeof obj === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeResponseObject(value);
    }
    return sanitized;
  }

  return obj;
}
```

## CSRF Protection

```typescript
import csrf from 'csurf';

// CSRF protection for state-changing operations
const csrfProtection = csrf({
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict'
  },
  ignoreMethods: ['GET', 'HEAD', 'OPTIONS']
});

// Custom CSRF implementation for API
class CSRFProtection {
  static generateToken(sessionId: string): string {
    const hmac = crypto.createHmac('sha256', process.env.CSRF_SECRET!);
    hmac.update(sessionId);
    return hmac.digest('hex');
  }

  static validateToken(sessionId: string, token: string): boolean {
    const expectedToken = this.generateToken(sessionId);
    return crypto.timingSafeEqual(
      Buffer.from(expectedToken),
      Buffer.from(token)
    );
  }

  static middleware(req: Request, res: Response, next: NextFunction) {
    // Skip CSRF for safe methods
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return next();
    }

    const token = req.headers['x-csrf-token'] as string;
    const sessionId = req.user?.sessionId;

    if (!sessionId || !token || !this.validateToken(sessionId, token)) {
      return res.status(403).json({
        success: false,
        errors: [{
          code: 'CSRF_TOKEN_INVALID',
          message: 'Invalid CSRF token'
        }]
      });
    }

    next();
  }
}
```

## Security Monitoring

```typescript
class SecurityMonitor {
  private suspiciousActivityThresholds = {
    rapidRequests: 100, // requests per minute
    failedLogins: 5,    // failed attempts per hour
    errorRate: 0.1      // 10% error rate
  };

  async detectSuspiciousActivity(userId: string, activity: ActivityEvent): Promise<void> {
    const redis = new Redis(process.env.REDIS_URL!);
    const key = `security:${userId}:${activity.type}`;

    // Track activity
    await redis.zincrby(key, 1, Date.now().toString());
    await redis.expire(key, 3600); // 1 hour window

    // Check thresholds
    const recentActivity = await redis.zcount(key, Date.now() - 60000, Date.now());

    if (this.isActivitySuspicious(activity.type, recentActivity)) {
      await this.reportSuspiciousActivity(userId, activity, recentActivity);
    }
  }

  private isActivitySuspicious(type: string, count: number): boolean {
    switch (type) {
      case 'api_request':
        return count > this.suspiciousActivityThresholds.rapidRequests;
      case 'failed_login':
        return count > this.suspiciousActivityThresholds.failedLogins;
      default:
        return false;
    }
  }

  private async reportSuspiciousActivity(
    userId: string,
    activity: ActivityEvent,
    count: number
  ): Promise<void> {
    // Log security event
    console.warn(`Suspicious activity detected`, {
      userId,
      activity: activity.type,
      count,
      timestamp: new Date().toISOString()
    });

    // Send alert to security team
    await this.sendSecurityAlert({
      type: 'suspicious_activity',
      userId,
      activity,
      count,
      severity: this.calculateSeverity(activity.type, count)
    });

    // Auto-throttle user if necessary
    if (count > this.suspiciousActivityThresholds.rapidRequests * 2) {
      await this.temporaryThrottle(userId, 300); // 5 minutes
    }
  }

  private async temporaryThrottle(userId: string, seconds: number): Promise<void> {
    const redis = new Redis(process.env.REDIS_URL!);
    await redis.setex(`throttle:${userId}`, seconds, '1');
  }
}

// Honeypot endpoints for bot detection
export function honeypotEndpoint(req: Request, res: Response) {
  // Log potential bot/scanner
  console.warn('Honeypot accessed', {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    path: req.path,
    timestamp: new Date().toISOString()
  });

  // Rate limit this IP aggressively
  const redis = new Redis(process.env.REDIS_URL!);
  redis.setex(`honeypot:${req.ip}`, 3600, '1');

  // Return fake error to avoid detection
  res.status(404).json({
    error: 'Not found'
  });
}
```

## Incident Response

```typescript
class IncidentResponse {
  static readonly INCIDENT_TYPES = {
    DATA_BREACH: 'data_breach',
    ACCOUNT_COMPROMISE: 'account_compromise',
    DDoS_ATTACK: 'ddos_attack',
    SQL_INJECTION: 'sql_injection',
    XSS_ATTEMPT: 'xss_attempt',
    MALWARE_UPLOAD: 'malware_upload'
  };

  static async reportIncident(incident: SecurityIncident): Promise<void> {
    const incidentId = `inc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Log incident
    console.error(`Security incident: ${incidentId}`, incident);

    // Store in database
    await db('security_incidents').insert({
      id: incidentId,
      type: incident.type,
      severity: incident.severity,
      description: incident.description,
      affected_users: JSON.stringify(incident.affectedUsers || []),
      metadata: JSON.stringify(incident.metadata || {}),
      status: 'new',
      created_at: new Date()
    });

    // Send alerts based on severity
    if (incident.severity === 'critical') {
      await this.sendImmediateAlert(incidentId, incident);
    } else if (incident.severity === 'high') {
      await this.sendHighPriorityAlert(incidentId, incident);
    }

    // Auto-response actions
    await this.executeAutoResponse(incident);
  }

  private static async executeAutoResponse(incident: SecurityIncident): Promise<void> {
    switch (incident.type) {
      case this.INCIDENT_TYPES.ACCOUNT_COMPROMISE:
        // Force logout affected users
        if (incident.affectedUsers) {
          await this.forceLogoutUsers(incident.affectedUsers);
        }
        break;

      case this.INCIDENT_TYPES.DDoS_ATTACK:
        // Enable aggressive rate limiting
        await this.enableEmergencyRateLimit();
        break;

      case this.INCIDENT_TYPES.SQL_INJECTION:
        // Block suspicious IPs
        if (incident.metadata?.sourceIp) {
          await this.blockIpAddress(incident.metadata.sourceIp);
        }
        break;
    }
  }

  private static async forceLogoutUsers(userIds: string[]): Promise<void> {
    await db('user_sessions')
      .whereIn('user_id', userIds)
      .update({ is_active: false });
  }

  private static async blockIpAddress(ip: string): Promise<void> {
    const redis = new Redis(process.env.REDIS_URL!);
    await redis.setex(`blocked_ip:${ip}`, 3600, '1');
  }
}
```

## Compliance Requirements

### GDPR Compliance

```typescript
class GDPRCompliance {
  // Right to be forgotten
  static async deleteUserData(userId: string): Promise<DeletionReport> {
    const deletionTimestamp = new Date();

    // Soft delete user account
    await db('users')
      .where('id', userId)
      .update({
        is_deleted: true,
        deleted_at: deletionTimestamp
      });

    // Hard delete or anonymize personal data
    const deletedRecords = {
      prompts: await db('prompts').where('user_id', userId).del(),
      folders: await db('folders').where('user_id', userId).del(),
      tags: await db('tags').where('user_id', userId).del(),
      sessions: await db('user_sessions').where('user_id', userId).del(),
      auditLogs: await db('audit_logs').where('user_id', userId).del()
    };

    // Create deletion audit record
    await db('data_deletions').insert({
      user_id: userId,
      deletion_requested_at: deletionTimestamp,
      deletion_completed_at: new Date(),
      records_deleted: JSON.stringify(deletedRecords)
    });

    return {
      userId,
      deletionCompleted: true,
      recordsDeleted: deletedRecords,
      completedAt: new Date()
    };
  }

  // Data portability
  static async exportUserData(userId: string): Promise<Buffer> {
    const userData = await PersonalDataHandler.exportUserData(userId);
    return Buffer.from(JSON.stringify(userData, null, 2), 'utf-8');
  }

  // Consent management
  static async updateConsent(userId: string, consents: ConsentRecord): Promise<void> {
    await db('user_consents').insert({
      user_id: userId,
      marketing_emails: consents.marketingEmails,
      analytics_tracking: consents.analyticsTracking,
      data_processing: consents.dataProcessing,
      consent_given_at: new Date(),
      ip_address: consents.ipAddress,
      user_agent: consents.userAgent
    });
  }
}
```

---

**Document Status**: Complete Draft
**Next Review Date**: 2025-10-05
**Implementation Priority**: High