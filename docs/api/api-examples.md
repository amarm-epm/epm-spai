# API Request/Response Examples

**Version:** 1.0
**Date:** 2025-09-28
**Status:** Draft

## Table of Contents
1. [Overview](#overview)
2. [Authentication Examples](#authentication-examples)
3. [User Management Examples](#user-management-examples)
4. [Folder Management Examples](#folder-management-examples)
5. [Prompt Management Examples](#prompt-management-examples)
6. [Search Examples](#search-examples)
7. [Tag Management Examples](#tag-management-examples)
8. [Import/Export Examples](#importexport-examples)
9. [Error Response Examples](#error-response-examples)
10. [WebSocket Event Examples](#websocket-event-examples)

## Overview

This document provides comprehensive examples of API requests and responses for the AI Prompt Management Library. All examples include proper headers, request bodies, and expected responses with various scenarios including success and error cases.

## Authentication Examples

### User Registration

**Request:**
```http
POST /auth/register HTTP/1.1
Host: api.promptlibrary.com
Content-Type: application/json
Accept: application/json
X-Request-ID: req_12345
User-Agent: PromptLibrary/1.0

{
  "email": "alice.smith@example.com",
  "username": "alicesmith",
  "password": "SecurePass123!",
  "firstName": "Alice",
  "lastName": "Smith"
}
```

**Success Response (201 Created):**
```http
HTTP/1.1 201 Created
Content-Type: application/json
X-Request-ID: req_12345
X-RateLimit-Limit: 3
X-RateLimit-Remaining: 2
X-RateLimit-Reset: 1632850860

{
  "success": true,
  "data": {
    "user": {
      "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "email": "alice.smith@example.com",
      "username": "alicesmith",
      "firstName": "Alice",
      "lastName": "Smith",
      "avatarUrl": null,
      "preferences": {
        "theme": "light",
        "language": "en",
        "emailNotifications": true
      },
      "emailVerified": false,
      "isActive": true,
      "lastLoginAt": null,
      "createdAt": "2025-09-28T14:30:00Z",
      "updatedAt": "2025-09-28T14:30:00Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImF1dGgta2V5LTIwMjUtMDEifQ.eyJzdWIiOiJmNDdhYzEwYi01OGNjLTQzNzItYTU2Ny0wZTAyYjJjM2Q0NzkiLCJlbWFpbCI6ImFsaWNlLnNtaXRoQGV4YW1wbGUuY29tIiwidXNlcm5hbWUiOiJhbGljZXNtaXRoIiwiZmlyc3ROYW1lIjoiQWxpY2UiLCJsYXN0TmFtZSI6IlNtaXRoIiwiZW1haWxWZXJpZmllZCI6ZmFsc2UsInJvbGVzIjpbInVzZXIiXSwicGVybWlzc2lvbnMiOlsicHJvbXB0czpyZWFkIiwicHJvbXB0czp3cml0ZSIsImZvbGRlcnM6bWFuYWdlIiwidGFnczptYW5hZ2UiXSwic2Vzc2lvbklkIjoic2Vzc19hYmMxMjMiLCJpYXQiOjE2MzI4NDcyMDAsImV4cCI6MTYzMjg1MDgwMCwiaXNzIjoiaHR0cHM6Ly9hcGkucHJvbXB0bGlicmFyeS5jb20iLCJhdWQiOiJwcm9tcHRsaWJyYXJ5LWFwcCIsInR5cGUiOiJhY2Nlc3MifQ.signature",
      "refreshToken": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImF1dGgta2V5LTIwMjUtMDEifQ.eyJzdWIiOiJmNDdhYzEwYi01OGNjLTQzNzItYTU2Ny0wZTAyYjJjM2Q0NzkiLCJzZXNzaW9uSWQiOiJzZXNzX2FiYzEyMyIsInRva2VuRmFtaWx5IjoicmZfeHl6Nzg5IiwiaWF0IjoxNjMyODQ3MjAwLCJleHAiOjE2MzU0MzkyMDAsImlzcyI6Imh0dHBzOi8vYXBpLnByb21wdGxpYnJhcnkuY29tIiwiYXVkIjoicHJvbXB0bGlicmFyeS1hcHAiLCJ0eXBlIjoicmVmcmVzaCJ9.signature",
      "expiresIn": 3600
    }
  },
  "meta": {
    "timestamp": "2025-09-28T14:30:00Z",
    "requestId": "req_12345"
  }
}
```

**Error Response (409 Conflict - Email Exists):**
```http
HTTP/1.1 409 Conflict
Content-Type: application/json
X-Request-ID: req_12345

{
  "success": false,
  "errors": [
    {
      "code": "DUPLICATE_RESOURCE",
      "message": "An account with this email address already exists",
      "field": "email",
      "details": {
        "constraint": "unique",
        "value": "alice.smith@example.com"
      }
    }
  ],
  "meta": {
    "timestamp": "2025-09-28T14:30:00Z",
    "requestId": "req_12345"
  }
}
```

### User Login

**Request:**
```http
POST /auth/login HTTP/1.1
Host: api.promptlibrary.com
Content-Type: application/json
Accept: application/json

{
  "email": "alice.smith@example.com",
  "password": "SecurePass123!"
}
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json
Set-Cookie: refreshToken=eyJhbGciOiJSUzI1NiIs...; HttpOnly; Secure; SameSite=Strict; Path=/auth; Max-Age=2592000

{
  "success": true,
  "data": {
    "user": {
      "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
      "email": "alice.smith@example.com",
      "username": "alicesmith",
      "firstName": "Alice",
      "lastName": "Smith",
      "emailVerified": true,
      "lastLoginAt": "2025-09-28T14:45:00Z"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJSUzI1NiIs...",
      "expiresIn": 3600
    }
  }
}
```

## User Management Examples

### Get User Profile

**Request:**
```http
GET /users/me HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/json
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "data": {
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "email": "alice.smith@example.com",
    "username": "alicesmith",
    "firstName": "Alice",
    "lastName": "Smith",
    "avatarUrl": "https://cdn.promptlibrary.com/avatars/f47ac10b.jpg",
    "preferences": {
      "theme": "dark",
      "language": "en",
      "emailNotifications": true,
      "autoSave": true,
      "defaultFolderId": "folder_123"
    },
    "emailVerified": true,
    "isActive": true,
    "lastLoginAt": "2025-09-28T14:45:00Z",
    "createdAt": "2025-09-28T14:30:00Z",
    "updatedAt": "2025-09-28T14:45:00Z"
  }
}
```

### Update User Profile

**Request:**
```http
PUT /users/me HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Content-Type: application/json

{
  "firstName": "Alice",
  "lastName": "Johnson",
  "preferences": {
    "theme": "dark",
    "language": "en",
    "emailNotifications": false,
    "autoSave": true
  }
}
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "data": {
    "id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "email": "alice.smith@example.com",
    "username": "alicesmith",
    "firstName": "Alice",
    "lastName": "Johnson",
    "preferences": {
      "theme": "dark",
      "language": "en",
      "emailNotifications": false,
      "autoSave": true,
      "defaultFolderId": "folder_123"
    },
    "updatedAt": "2025-09-28T15:00:00Z"
  }
}
```

## Folder Management Examples

### Get Folder Tree

**Request:**
```http
GET /folders/tree HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/json
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "data": [
    {
      "id": "folder_root_1",
      "name": "Work Projects",
      "description": "All work-related prompt templates",
      "parentId": null,
      "path": "/work/",
      "depth": 0,
      "sortOrder": 0,
      "metadata": {
        "color": "#3B82F6",
        "icon": "briefcase"
      },
      "promptCount": 15,
      "children": [
        {
          "id": "folder_child_1",
          "name": "Data Analysis",
          "description": "Data science and analytics prompts",
          "parentId": "folder_root_1",
          "path": "/work/data-analysis/",
          "depth": 1,
          "sortOrder": 0,
          "promptCount": 8,
          "children": [
            {
              "id": "folder_grandchild_1",
              "name": "Python Scripts",
              "parentId": "folder_child_1",
              "path": "/work/data-analysis/python/",
              "depth": 2,
              "promptCount": 5,
              "children": []
            }
          ]
        },
        {
          "id": "folder_child_2",
          "name": "Content Writing",
          "parentId": "folder_root_1",
          "path": "/work/content/",
          "depth": 1,
          "sortOrder": 1,
          "promptCount": 7,
          "children": []
        }
      ],
      "createdAt": "2025-09-28T10:00:00Z",
      "updatedAt": "2025-09-28T14:00:00Z"
    },
    {
      "id": "folder_root_2",
      "name": "Personal",
      "description": "Personal prompt collection",
      "parentId": null,
      "path": "/personal/",
      "depth": 0,
      "sortOrder": 1,
      "promptCount": 3,
      "children": [],
      "createdAt": "2025-09-28T10:15:00Z",
      "updatedAt": "2025-09-28T10:15:00Z"
    }
  ]
}
```

### Create Folder

**Request:**
```http
POST /folders HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Content-Type: application/json

{
  "name": "Machine Learning",
  "description": "AI and ML related prompts",
  "parentId": "folder_child_1",
  "sortOrder": 0
}
```

**Success Response (201 Created):**
```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "success": true,
  "data": {
    "id": "folder_new_123",
    "name": "Machine Learning",
    "description": "AI and ML related prompts",
    "parentId": "folder_child_1",
    "path": "/work/data-analysis/machine-learning/",
    "depth": 2,
    "sortOrder": 0,
    "metadata": {},
    "promptCount": 0,
    "createdAt": "2025-09-28T15:30:00Z",
    "updatedAt": "2025-09-28T15:30:00Z"
  }
}
```

## Prompt Management Examples

### Get Prompts with Filtering

**Request:**
```http
GET /prompts?folderId=folder_child_1&tags=python,analysis&page=1&limit=10&sort=updatedAt&order=desc HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/json
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "data": [
    {
      "id": "prompt_123",
      "title": "Python Data Analysis Starter",
      "content": "# Data Analysis Template\n\nAnalyze the following dataset and provide insights:\n\n**Dataset:** {{dataset_description}}\n\n## Analysis Goals\n1. Data quality assessment\n2. Identify key patterns and trends\n3. Statistical summaries\n4. Actionable recommendations\n\n## Python Code\n```python\nimport pandas as pd\nimport numpy as np\nimport matplotlib.pyplot as plt\n\n# Load and explore data\ndf = pd.read_csv('{{file_path}}')\nprint(df.info())\nprint(df.describe())\n\n# Your analysis here...\n```\n\nPlease provide:\n- Data overview and quality issues\n- Key insights and patterns\n- Visualizations\n- Recommendations for next steps",
      "description": "A comprehensive template for starting data analysis projects with Python",
      "folderId": "folder_child_1",
      "variables": [
        {
          "name": "dataset_description",
          "type": "text",
          "description": "Brief description of the dataset to analyze",
          "required": true,
          "defaultValue": ""
        },
        {
          "name": "file_path",
          "type": "text",
          "description": "Path to the data file",
          "required": true,
          "defaultValue": "data.csv"
        },
        {
          "name": "analysis_type",
          "type": "select",
          "description": "Type of analysis to perform",
          "required": false,
          "options": ["exploratory", "statistical", "predictive", "diagnostic"],
          "defaultValue": "exploratory"
        }
      ],
      "tags": [
        {
          "id": "tag_1",
          "name": "python",
          "color": "#3776AB"
        },
        {
          "id": "tag_2",
          "name": "analysis",
          "color": "#FF6B35"
        },
        {
          "id": "tag_3",
          "name": "data-science",
          "color": "#4ECDC4"
        }
      ],
      "metadata": {
        "complexity": "intermediate",
        "estimatedTime": "30-60 minutes",
        "language": "python",
        "category": "data-analysis"
      },
      "usageCount": 12,
      "lastUsedAt": "2025-09-28T13:45:00Z",
      "isFavorite": true,
      "isTemplate": true,
      "fileSize": 1247,
      "createdAt": "2025-09-20T09:00:00Z",
      "updatedAt": "2025-09-28T13:45:00Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 8,
      "totalPages": 1
    },
    "timestamp": "2025-09-28T15:45:00Z",
    "requestId": "req_67890"
  }
}
```

### Create Prompt

**Request:**
```http
POST /prompts HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Content-Type: application/json

{
  "title": "Email Marketing Campaign Generator",
  "content": "Create a compelling email marketing campaign for {{product_name}}.\n\n**Campaign Details:**\n- Product: {{product_name}}\n- Target Audience: {{target_audience}}\n- Campaign Goal: {{campaign_goal}}\n- Email Type: {{email_type}}\n\n**Requirements:**\n1. Subject line (compelling and under 50 characters)\n2. Email body (engaging, benefit-focused)\n3. Clear call-to-action\n4. Personalization elements\n\n**Email Structure:**\n- Hook/Opening\n- Value proposition\n- Social proof (if applicable)\n- Call-to-action\n- Footer\n\n**Tone:** {{tone}}\n**Length:** {{email_length}} words\n\nPlease generate:\n- 3 subject line options\n- Complete email copy\n- A/B testing suggestions",
  "description": "Generate complete email marketing campaigns with multiple variations",
  "folderId": "folder_child_2",
  "variables": [
    {
      "name": "product_name",
      "type": "text",
      "description": "Name of the product or service",
      "required": true
    },
    {
      "name": "target_audience",
      "type": "text",
      "description": "Description of the target audience",
      "required": true
    },
    {
      "name": "campaign_goal",
      "type": "select",
      "description": "Primary goal of the campaign",
      "required": true,
      "options": ["sales", "lead_generation", "awareness", "retention", "upsell"],
      "defaultValue": "sales"
    },
    {
      "name": "email_type",
      "type": "select",
      "description": "Type of marketing email",
      "required": true,
      "options": ["promotional", "newsletter", "welcome", "abandoned_cart", "re_engagement"],
      "defaultValue": "promotional"
    },
    {
      "name": "tone",
      "type": "select",
      "description": "Tone of voice for the email",
      "required": false,
      "options": ["professional", "friendly", "casual", "urgent", "conversational"],
      "defaultValue": "professional"
    },
    {
      "name": "email_length",
      "type": "number",
      "description": "Desired length of email in words",
      "required": false,
      "defaultValue": 200,
      "validation": {
        "min": 50,
        "max": 1000
      }
    }
  ],
  "tags": ["marketing", "email", "copywriting"],
  "metadata": {
    "category": "marketing",
    "industry": "general",
    "difficulty": "beginner"
  },
  "isTemplate": true
}
```

**Success Response (201 Created):**
```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "success": true,
  "data": {
    "id": "prompt_new_456",
    "title": "Email Marketing Campaign Generator",
    "content": "Create a compelling email marketing campaign for {{product_name}}...",
    "description": "Generate complete email marketing campaigns with multiple variations",
    "folderId": "folder_child_2",
    "variables": [
      {
        "name": "product_name",
        "type": "text",
        "description": "Name of the product or service",
        "required": true
      }
      // ... other variables
    ],
    "tags": [
      {
        "id": "tag_marketing",
        "name": "marketing",
        "color": "#8B5CF6"
      },
      {
        "id": "tag_email",
        "name": "email",
        "color": "#EF4444"
      },
      {
        "id": "tag_copywriting",
        "name": "copywriting",
        "color": "#10B981"
      }
    ],
    "metadata": {
      "category": "marketing",
      "industry": "general",
      "difficulty": "beginner"
    },
    "usageCount": 0,
    "lastUsedAt": null,
    "isFavorite": false,
    "isTemplate": true,
    "fileSize": 1456,
    "createdAt": "2025-09-28T16:00:00Z",
    "updatedAt": "2025-09-28T16:00:00Z"
  }
}
```

## Search Examples

### Full-Text Search

**Request:**
```http
GET /search?q=python data analysis&page=1&limit=5&sort=relevance&includeContent=false HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/json
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "data": {
    "results": [
      {
        "id": "prompt_123",
        "title": "Python Data Analysis Starter",
        "description": "A comprehensive template for starting data analysis projects with Python",
        "snippet": "...dataset and provide insights using Python pandas and numpy for statistical analysis...",
        "relevanceScore": 0.96,
        "folder": {
          "id": "folder_child_1",
          "name": "Data Analysis",
          "path": "/work/data-analysis/"
        },
        "tags": ["python", "analysis", "data-science"],
        "highlightedFields": {
          "title": ["Python", "Data", "Analysis"],
          "content": ["python", "data", "analysis", "pandas", "numpy"]
        },
        "lastUsedAt": "2025-09-28T13:45:00Z"
      },
      {
        "id": "prompt_789",
        "title": "Statistical Analysis with Python",
        "description": "Perform statistical analysis on datasets using Python scipy and statsmodels",
        "snippet": "...statistical tests and hypothesis testing using Python libraries...",
        "relevanceScore": 0.89,
        "folder": {
          "id": "folder_grandchild_1",
          "name": "Python Scripts",
          "path": "/work/data-analysis/python/"
        },
        "tags": ["python", "statistics", "analysis"],
        "highlightedFields": {
          "title": ["Statistical", "Analysis", "Python"],
          "content": ["python", "statistical", "analysis"]
        },
        "lastUsedAt": "2025-09-25T11:20:00Z"
      }
    ],
    "suggestions": [
      "python data visualization",
      "python machine learning",
      "data analysis pandas",
      "python statistical analysis"
    ],
    "facets": {
      "tags": [
        { "name": "python", "count": 12 },
        { "name": "analysis", "count": 8 },
        { "name": "data-science", "count": 5 },
        { "name": "statistics", "count": 3 }
      ],
      "folders": [
        { "id": "folder_child_1", "name": "Data Analysis", "count": 5 },
        { "id": "folder_grandchild_1", "name": "Python Scripts", "count": 3 }
      ]
    }
  },
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 5,
      "total": 15,
      "totalPages": 3
    },
    "searchTime": 0.034,
    "timestamp": "2025-09-28T16:15:00Z",
    "requestId": "req_search_123"
  }
}
```

### Search Suggestions

**Request:**
```http
GET /search/suggestions?q=pyth&limit=5 HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/json
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "data": [
    "python data analysis",
    "python machine learning",
    "python web scraping",
    "python automation",
    "python statistics"
  ]
}
```

## Tag Management Examples

### Get All Tags

**Request:**
```http
GET /tags?sort=usage&order=desc HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/json
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "data": [
    {
      "id": "tag_1",
      "name": "python",
      "color": "#3776AB",
      "description": "Python programming language related prompts",
      "usageCount": 15,
      "metadata": {
        "category": "programming"
      },
      "createdAt": "2025-09-20T09:00:00Z",
      "updatedAt": "2025-09-28T13:45:00Z"
    },
    {
      "id": "tag_2",
      "name": "analysis",
      "color": "#FF6B35",
      "description": "Data analysis and insights generation",
      "usageCount": 12,
      "metadata": {
        "category": "data-science"
      },
      "createdAt": "2025-09-20T09:15:00Z",
      "updatedAt": "2025-09-28T14:20:00Z"
    },
    {
      "id": "tag_marketing",
      "name": "marketing",
      "color": "#8B5CF6",
      "description": "Marketing and promotional content",
      "usageCount": 8,
      "metadata": {
        "category": "business"
      },
      "createdAt": "2025-09-22T10:00:00Z",
      "updatedAt": "2025-09-28T16:00:00Z"
    }
  ]
}
```

### Create Tag

**Request:**
```http
POST /tags HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Content-Type: application/json

{
  "name": "automation",
  "color": "#F59E0B",
  "description": "Automation and workflow optimization prompts"
}
```

**Success Response (201 Created):**
```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "success": true,
  "data": {
    "id": "tag_automation",
    "name": "automation",
    "color": "#F59E0B",
    "description": "Automation and workflow optimization prompts",
    "usageCount": 0,
    "metadata": {},
    "createdAt": "2025-09-28T16:30:00Z",
    "updatedAt": "2025-09-28T16:30:00Z"
  }
}
```

## Import/Export Examples

### Export Data

**Request:**
```http
GET /export?format=json&folderId=folder_child_1&includeDeleted=false HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/json
```

**Success Response (200 OK):**
```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "success": true,
  "data": {
    "exportId": "export_abc123",
    "downloadUrl": "https://api.promptlibrary.com/downloads/export_abc123.json",
    "expiresAt": "2025-09-28T17:45:00Z"
  }
}
```

### Import Data

**Request:**
```http
POST /import HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary7MA4YWxkTrZu0gW

------WebKitFormBoundary7MA4YWxkTrZu0gW
Content-Disposition: form-data; name="file"; filename="prompts-export.json"
Content-Type: application/json

{
  "version": "1.0",
  "exportDate": "2025-09-28T16:45:00Z",
  "folders": [...],
  "prompts": [...],
  "tags": [...]
}
------WebKitFormBoundary7MA4YWxkTrZu0gW
Content-Disposition: form-data; name="options"

{
  "overwrite": false,
  "preserveIds": false,
  "targetFolderId": "folder_child_1"
}
------WebKitFormBoundary7MA4YWxkTrZu0gW--
```

**Success Response (202 Accepted):**
```http
HTTP/1.1 202 Accepted
Content-Type: application/json

{
  "success": true,
  "data": {
    "importId": "import_def456",
    "status": "processing"
  }
}
```

## Error Response Examples

### Validation Error (422 Unprocessable Entity)

**Request:**
```http
POST /prompts HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Content-Type: application/json

{
  "title": "",
  "content": "Test content",
  "variables": [
    {
      "name": "invalid name!",
      "type": "invalid_type"
    }
  ]
}
```

**Error Response:**
```http
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/json

{
  "success": false,
  "errors": [
    {
      "code": "VALIDATION_ERROR",
      "message": "Title cannot be empty",
      "field": "title",
      "details": {
        "constraint": "minLength",
        "expected": "minimum 1 character"
      }
    },
    {
      "code": "VALIDATION_ERROR",
      "message": "Invalid variable name format",
      "field": "variables[0].name",
      "details": {
        "constraint": "pattern",
        "expected": "alphanumeric characters, underscores, and hyphens only"
      }
    },
    {
      "code": "VALIDATION_ERROR",
      "message": "Invalid variable type",
      "field": "variables[0].type",
      "details": {
        "constraint": "enum",
        "expected": ["text", "number", "boolean", "select", "multiselect"]
      }
    }
  ],
  "meta": {
    "timestamp": "2025-09-28T17:00:00Z",
    "requestId": "req_error_123"
  }
}
```

### Rate Limit Exceeded (429 Too Many Requests)

**Request:**
```http
POST /auth/login HTTP/1.1
Host: api.promptlibrary.com
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "wrongpassword"
}
```

**Error Response:**
```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1632851460
Retry-After: 60

{
  "success": false,
  "errors": [
    {
      "code": "RATE_LIMIT_EXCEEDED",
      "message": "Too many failed login attempts. Please try again in 60 seconds.",
      "retryAfter": 60
    }
  ],
  "meta": {
    "timestamp": "2025-09-28T17:00:00Z",
    "requestId": "req_rate_limit_123"
  }
}
```

### Resource Not Found (404 Not Found)

**Request:**
```http
GET /prompts/nonexistent-id HTTP/1.1
Host: api.promptlibrary.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/json
```

**Error Response:**
```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "success": false,
  "errors": [
    {
      "code": "RESOURCE_NOT_FOUND",
      "message": "Prompt not found",
      "details": {
        "resourceType": "prompt",
        "resourceId": "nonexistent-id"
      }
    }
  ],
  "meta": {
    "timestamp": "2025-09-28T17:00:00Z",
    "requestId": "req_not_found_123"
  }
}
```

## WebSocket Event Examples

### Connection and Authentication

**Client to Server:**
```json
{
  "type": "auth",
  "data": {
    "token": "eyJhbGciOiJSUzI1NiIs..."
  }
}
```

**Server Response:**
```json
{
  "type": "auth_success",
  "data": {
    "userId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "connectionId": "conn_xyz789"
  }
}
```

### Real-time Prompt Update

**Server to Client:**
```json
{
  "type": "prompt.updated",
  "data": {
    "promptId": "prompt_123",
    "userId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "changes": {
      "title": "Updated Python Data Analysis Starter",
      "content": "# Enhanced Data Analysis Template\n...",
      "updatedAt": "2025-09-28T17:15:00Z"
    },
    "changeType": "content_update",
    "timestamp": "2025-09-28T17:15:00Z"
  }
}
```

### Folder Structure Change

**Server to Client:**
```json
{
  "type": "folder.created",
  "data": {
    "folder": {
      "id": "folder_new_789",
      "name": "Deep Learning",
      "parentId": "folder_child_1",
      "path": "/work/data-analysis/deep-learning/",
      "depth": 2,
      "createdAt": "2025-09-28T17:20:00Z"
    },
    "userId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "timestamp": "2025-09-28T17:20:00Z"
  }
}
```

### Tag Added to Prompt

**Server to Client:**
```json
{
  "type": "tag.added",
  "data": {
    "promptId": "prompt_123",
    "tag": {
      "id": "tag_automation",
      "name": "automation",
      "color": "#F59E0B"
    },
    "userId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "timestamp": "2025-09-28T17:25:00Z"
  }
}
```

---

**Document Status**: Complete Draft
**Next Review Date**: 2025-10-05
**Implementation Priority**: High