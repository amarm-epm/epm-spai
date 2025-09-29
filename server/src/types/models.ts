// User interface
export interface User {
  id: string;
  email: string;
  username: string;
  passwordHash: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  preferences: Record<string, any>;
  emailVerified: boolean;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Folder interface
export interface Folder {
  id: string;
  userId: string;
  parentId?: string;
  name: string;
  description?: string;
  path: string;
  depth: number;
  sortOrder: number;
  metadata: Record<string, any>;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Folder with children for tree representation
export interface FolderWithChildren extends Folder {
  children?: FolderWithChildren[];
  promptCount?: number;
}

// Prompt variable interface
export interface PromptVariable {
  name: string;
  type: 'text' | 'number' | 'boolean' | 'select' | 'multiselect';
  description?: string;
  required?: boolean;
  defaultValue?: any;
  options?: string[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
  };
}

// Prompt interface
export interface Prompt {
  id: string;
  userId: string;
  folderId?: string;
  title: string;
  content: string;
  description?: string;
  variables: PromptVariable[];
  metadata: Record<string, any>;
  usageCount: number;
  lastUsedAt?: Date;
  fileSize: number;
  isFavorite: boolean;
  isTemplate: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Prompt with tags for API responses
export interface PromptWithTags extends Prompt {
  tags: Tag[];
  folder?: Pick<Folder, 'id' | 'name' | 'path'>;
}

// Tag interface
export interface Tag {
  id: string;
  userId: string;
  name: string;
  color: string;
  description?: string;
  usageCount: number;
  metadata: Record<string, any>;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Prompt-Tag association
export interface PromptTag {
  id: string;
  promptId: string;
  tagId: string;
  createdAt: Date;
  createdBy: string;
}

// Search result interface
export interface SearchResult {
  id: string;
  title: string;
  description?: string;
  snippet: string;
  relevanceScore: number;
  folder?: {
    id: string;
    name: string;
    path: string;
  };
  tags: string[];
  highlightedFields: {
    title?: string[];
    content?: string[];
  };
  lastUsedAt?: Date;
}

// Search response interface
export interface SearchResponse {
  results: SearchResult[];
  suggestions: string[];
  facets: {
    tags: Array<{ name: string; count: number }>;
    folders: Array<{ id: string; name: string; count: number }>;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  searchTime: number;
}

// Audit log interface
export interface AuditLog {
  id: string;
  userId?: string;
  entityType: string;
  entityId: string;
  action: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  metadata: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

// API Response interfaces
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
    details?: any;
  };
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    timestamp: string;
    requestId?: string;
  };
  errors?: Array<{
    field?: string;
    message: string;
    value?: any;
  }>;
}

// Database query options
export interface QueryOptions {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  includeDeleted?: boolean;
}

// Folder query options
export interface FolderQueryOptions extends QueryOptions {
  maxDepth?: number;
  includeEmpty?: boolean;
  parentId?: string;
}

// Prompt query options
export interface PromptQueryOptions extends QueryOptions {
  folderId?: string;
  tags?: string[];
  search?: string;
  favorite?: boolean;
  template?: boolean;
  userId: string;
}

// Tag query options
export interface TagQueryOptions extends QueryOptions {
  userId: string;
}

// Search query options
export interface SearchQueryOptions {
  query: string;
  page?: number;
  limit?: number;
  folderId?: string;
  tags?: string[];
  sort?: 'relevance' | 'date' | 'usage';
  includeContent?: boolean;
  userId: string;
}

// Create/Update input types
export interface CreateFolderInput {
  name: string;
  description?: string;
  parentId?: string;
  sortOrder?: number;
  metadata?: Record<string, any>;
}

export interface UpdateFolderInput {
  name?: string;
  description?: string;
  metadata?: Record<string, any>;
}

export interface MoveFolderInput {
  parentId?: string;
  sortOrder?: number;
}

export interface CreatePromptInput {
  title: string;
  content: string;
  description?: string;
  folderId?: string;
  variables?: PromptVariable[];
  tags?: string[];
  metadata?: Record<string, any>;
  isTemplate?: boolean;
}

export interface UpdatePromptInput {
  title?: string;
  content?: string;
  description?: string;
  folderId?: string;
  variables?: PromptVariable[];
  tags?: string[];
  metadata?: Record<string, any>;
  isFavorite?: boolean;
  isTemplate?: boolean;
}

export interface CreateTagInput {
  name: string;
  color?: string;
  description?: string;
  metadata?: Record<string, any>;
}

export interface UpdateTagInput {
  name?: string;
  color?: string;
  description?: string;
  metadata?: Record<string, any>;
}

// Bulk operation types
export interface BulkUpdateInput {
  promptIds: string[];
  operation: 'move' | 'delete' | 'favorite' | 'unfavorite';
  data?: {
    folderId?: string;
  };
}

export interface BulkDeleteInput {
  promptIds: string[];
}