# Authentication & Authorization Flows

**Version:** 1.0
**Date:** 2025-09-28
**Status:** Draft

## Table of Contents
1. [Overview](#overview)
2. [Authentication Architecture](#authentication-architecture)
3. [JWT Token Structure](#jwt-token-structure)
4. [Authentication Flows](#authentication-flows)
5. [Authorization Model](#authorization-model)
6. [Security Considerations](#security-considerations)
7. [Session Management](#session-management)
8. [Error Handling](#error-handling)

## Overview

The AI Prompt Management Library implements a robust authentication and authorization system using JSON Web Tokens (JWT) with refresh token rotation. The system supports multiple authentication flows while maintaining security best practices and user experience.

### Key Features
- JWT-based stateless authentication
- Refresh token rotation for enhanced security
- Email verification for account activation
- Password reset with secure token-based flow
- Session management with device tracking
- Rate limiting on authentication endpoints
- Audit logging for security events

## Authentication Architecture

### Components
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Client App    │    │   API Gateway   │    │  Auth Service   │
│                 │◄──►│                 │◄──►│                 │
│ • React/Vue     │    │ • Rate Limiting │    │ • JWT Creation  │
│ • Token Storage │    │ • CORS          │    │ • Token Verify  │
│ • Auto Refresh  │    │ • Request Log   │    │ • User Mgmt     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 ▼
                    ┌─────────────────┐
                    │    Database     │
                    │                 │
                    │ • Users         │
                    │ • Sessions      │
                    │ • Audit Logs    │
                    └─────────────────┘
```

### Security Layers
1. **Transport Security**: HTTPS/TLS encryption
2. **Authentication**: JWT tokens with RS256 signing
3. **Authorization**: Role-based access control (RBAC)
4. **Rate Limiting**: Endpoint-specific limits
5. **Input Validation**: Comprehensive request validation
6. **Audit Logging**: Security event tracking

## JWT Token Structure

### Access Token
```json
{
  "header": {
    "alg": "RS256",
    "typ": "JWT",
    "kid": "auth-key-2025-01"
  },
  "payload": {
    "sub": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "username": "johndoe",
    "firstName": "John",
    "lastName": "Doe",
    "emailVerified": true,
    "roles": ["user"],
    "permissions": ["prompts:read", "prompts:write", "folders:manage"],
    "sessionId": "sess_abc123",
    "iat": 1632847200,
    "exp": 1632850800,
    "iss": "https://api.promptlibrary.com",
    "aud": "promptlibrary-app",
    "type": "access"
  }
}
```

### Refresh Token
```json
{
  "header": {
    "alg": "RS256",
    "typ": "JWT",
    "kid": "auth-key-2025-01"
  },
  "payload": {
    "sub": "550e8400-e29b-41d4-a716-446655440000",
    "sessionId": "sess_abc123",
    "tokenFamily": "rf_xyz789",
    "iat": 1632847200,
    "exp": 1635439200,
    "iss": "https://api.promptlibrary.com",
    "aud": "promptlibrary-app",
    "type": "refresh"
  }
}
```

### Token Lifetime
- **Access Token**: 1 hour (3600 seconds)
- **Refresh Token**: 30 days (2592000 seconds)
- **Email Verification Token**: 24 hours
- **Password Reset Token**: 1 hour

## Authentication Flows

### 1. User Registration Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant D as Database
    participant E as Email Service

    C->>A: POST /auth/register
    A->>A: Validate input data
    A->>D: Check email/username uniqueness
    D-->>A: Validation result
    A->>A: Hash password (bcrypt)
    A->>D: Create user record
    D-->>A: User created
    A->>A: Generate email verification token
    A->>E: Send verification email
    A->>A: Generate JWT tokens
    A-->>C: Return user data + tokens

    Note over C,E: User receives verification email

    C->>A: POST /auth/verify-email
    A->>A: Validate verification token
    A->>D: Update email_verified = true
    D-->>A: User updated
    A-->>C: Email verified successfully
```

**API Calls:**
```http
# 1. Register user
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "username": "johndoe",
  "password": "securePassword123",
  "firstName": "John",
  "lastName": "Doe"
}

# Response (201 Created)
{
  "success": true,
  "data": {
    "user": { /* user object */ },
    "tokens": {
      "accessToken": "eyJhbGciOiJSUzI1NiIs...",
      "refreshToken": "eyJhbGciOiJSUzI1NiIs...",
      "expiresIn": 3600
    }
  }
}

# 2. Verify email
POST /auth/verify-email
Content-Type: application/json

{
  "token": "verification_token_from_email"
}
```

### 2. User Login Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant D as Database
    participant S as Session Store

    C->>A: POST /auth/login
    A->>A: Validate input format
    A->>D: Find user by email
    D-->>A: User record
    A->>A: Verify password (bcrypt)
    A->>A: Check account status
    A->>S: Create session record
    S-->>A: Session created
    A->>A: Generate JWT tokens
    A->>D: Update last_login_at
    D-->>A: User updated
    A-->>C: Return user data + tokens
```

**API Calls:**
```http
# Login
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123"
}

# Response (200 OK)
{
  "success": true,
  "data": {
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "user@example.com",
      "username": "johndoe",
      "firstName": "John",
      "lastName": "Doe",
      "emailVerified": true,
      "lastLoginAt": "2025-09-28T10:00:00Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJSUzI1NiIs...",
      "refreshToken": "eyJhbGciOiJSUzI1NiIs...",
      "expiresIn": 3600
    }
  }
}
```

### 3. Token Refresh Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant S as Session Store
    participant D as Database

    C->>A: POST /auth/refresh
    Note over C: Include refresh token
    A->>A: Validate refresh token
    A->>S: Check session exists & active
    S-->>A: Session valid
    A->>A: Check token family
    A->>D: Validate user still active
    D-->>A: User status
    A->>A: Generate new token pair
    A->>S: Update session with new tokens
    S-->>A: Session updated
    A-->>C: Return new tokens

    Note over A: Old refresh token invalidated
```

**API Calls:**
```http
# Refresh tokens
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJSUzI1NiIs..."
}

# Response (200 OK)
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJSUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJSUzI1NiIs...",
    "expiresIn": 3600
  }
}
```

### 4. Password Reset Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant D as Database
    participant E as Email Service

    C->>A: POST /auth/forgot-password
    A->>D: Find user by email
    D-->>A: User found
    A->>A: Generate reset token
    A->>D: Store reset token hash
    D-->>A: Token stored
    A->>E: Send reset email
    A-->>C: Reset email sent

    Note over C,E: User receives reset email

    C->>A: POST /auth/reset-password
    A->>A: Validate reset token
    A->>D: Check token exists & not expired
    D-->>A: Token valid
    A->>A: Hash new password
    A->>D: Update password & clear reset token
    D-->>A: Password updated
    A->>A: Invalidate all user sessions
    A-->>C: Password reset successful
```

**API Calls:**
```http
# 1. Request password reset
POST /auth/forgot-password
Content-Type: application/json

{
  "email": "user@example.com"
}

# Response (200 OK)
{
  "success": true,
  "data": {
    "message": "If an account with that email exists, a password reset link has been sent."
  }
}

# 2. Reset password
POST /auth/reset-password
Content-Type: application/json

{
  "token": "reset_token_from_email",
  "newPassword": "newSecurePassword456"
}

# Response (200 OK)
{
  "success": true,
  "data": {
    "message": "Password has been reset successfully."
  }
}
```

### 5. Logout Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as API
    participant S as Session Store

    C->>A: POST /auth/logout
    Note over C: Include access token
    A->>A: Validate access token
    A->>A: Extract session ID
    A->>S: Invalidate session
    S-->>A: Session invalidated
    A-->>C: Logout successful

    Note over C: Clear local tokens
```

**API Calls:**
```http
# Logout
POST /auth/logout
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...

# Response (204 No Content)
```

## Authorization Model

### Permission System
The application uses a simple but effective permission model:

#### User Roles
- **user**: Standard user with full access to their own data
- **admin**: System administrator (future expansion)

#### Permissions
- **prompts:read**: View prompts
- **prompts:write**: Create and edit prompts
- **prompts:delete**: Delete prompts
- **folders:manage**: Manage folder structure
- **tags:manage**: Create and manage tags
- **analytics:view**: View usage analytics

### Resource Access Control
```javascript
// Example permission checks
const userPermissions = jwt.decode(accessToken).permissions;

// Check if user can edit prompts
if (userPermissions.includes('prompts:write')) {
  // Allow edit operation
}

// Check resource ownership
if (prompt.userId === jwt.decode(accessToken).sub) {
  // User owns this prompt
}
```

### Authorization Headers
```http
Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Security Considerations

### Token Security

#### Signing Algorithm
- **Algorithm**: RS256 (RSA with SHA-256)
- **Key Rotation**: Monthly rotation schedule
- **Key Storage**: Hardware Security Module (HSM) or secure vault

#### Token Storage (Client-side)
- **Access Token**: Memory only (JavaScript variable)
- **Refresh Token**: Secure httpOnly cookie with SameSite=Strict
- **Never store in localStorage or sessionStorage**

### Refresh Token Rotation
```javascript
// Client-side token refresh logic
class AuthService {
  async refreshTokens() {
    try {
      const response = await fetch('/auth/refresh', {
        method: 'POST',
        credentials: 'include', // Include httpOnly cookie
      });

      const data = await response.json();
      this.setAccessToken(data.accessToken);
      return data.accessToken;
    } catch (error) {
      // Refresh failed, redirect to login
      this.logout();
      throw error;
    }
  }
}
```

### Password Security
- **Hashing**: bcrypt with salt rounds ≥ 12
- **Validation**: Minimum 8 characters, complexity requirements
- **Breach Detection**: Check against known compromised passwords

### Rate Limiting
```http
# Rate limits by endpoint
POST /auth/login: 5 requests/minute/IP
POST /auth/register: 3 requests/minute/IP
POST /auth/forgot-password: 2 requests/minute/IP
POST /auth/refresh: 10 requests/minute/user
```

### CORS Configuration
```javascript
{
  origin: ['https://app.promptlibrary.com'],
  credentials: true,
  optionsSuccessStatus: 200,
  maxAge: 86400
}
```

## Session Management

### Session Data Structure
```sql
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    session_token VARCHAR(255) UNIQUE,
    refresh_token_hash VARCHAR(255),
    device_info JSONB,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMP,
    last_accessed_at TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);
```

### Session Cleanup
```javascript
// Automatic session cleanup
async function cleanupExpiredSessions() {
  await db.query(`
    UPDATE user_sessions
    SET is_active = FALSE
    WHERE expires_at < NOW() OR is_active = TRUE
  `);
}

// Run every hour
setInterval(cleanupExpiredSessions, 3600000);
```

### Device Management
```http
# Get user sessions
GET /users/me/sessions
Authorization: Bearer {token}

# Response
{
  "success": true,
  "data": [
    {
      "id": "sess_123",
      "deviceInfo": {
        "browser": "Chrome 96.0",
        "os": "macOS 12.0",
        "device": "Desktop"
      },
      "ipAddress": "192.168.1.100",
      "lastAccessed": "2025-09-28T10:00:00Z",
      "isCurrent": true
    }
  ]
}

# Revoke session
DELETE /users/me/sessions/{sessionId}
Authorization: Bearer {token}
```

## Error Handling

### Authentication Errors

#### Invalid Credentials
```json
{
  "success": false,
  "errors": [
    {
      "code": "INVALID_CREDENTIALS",
      "message": "Invalid email or password"
    }
  ]
}
```

#### Token Expired
```json
{
  "success": false,
  "errors": [
    {
      "code": "TOKEN_EXPIRED",
      "message": "Access token has expired",
      "details": {
        "expiredAt": "2025-09-28T10:00:00Z"
      }
    }
  ]
}
```

#### Account Locked
```json
{
  "success": false,
  "errors": [
    {
      "code": "ACCOUNT_LOCKED",
      "message": "Account temporarily locked due to failed login attempts",
      "details": {
        "lockoutExpires": "2025-09-28T11:00:00Z",
        "attemptsRemaining": 0
      }
    }
  ]
}
```

### Client-side Error Handling
```javascript
// Automatic token refresh on 401
axios.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      try {
        await authService.refreshTokens();
        // Retry original request
        return axios.request(error.config);
      } catch (refreshError) {
        // Refresh failed, redirect to login
        authService.logout();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);
```

### Security Event Logging
```javascript
// Audit log for security events
const securityEvents = {
  USER_LOGIN: 'user.login',
  USER_LOGIN_FAILED: 'user.login.failed',
  USER_LOGOUT: 'user.logout',
  TOKEN_REFRESH: 'token.refresh',
  PASSWORD_CHANGE: 'password.change',
  ACCOUNT_LOCKED: 'account.locked',
  SUSPICIOUS_ACTIVITY: 'security.suspicious'
};

async function logSecurityEvent(event, userId, metadata) {
  await auditLog.create({
    event,
    userId,
    metadata,
    ipAddress: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date()
  });
}
```

---

**Document Status**: Complete Draft
**Next Review Date**: 2025-10-05
**Implementation Priority**: High