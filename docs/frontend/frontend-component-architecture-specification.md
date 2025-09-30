# Frontend Component Architecture Specification - AI Prompt Management Library

**Version:** 1.0
**Date:** 2025-09-28
**Status:** Complete

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Component Hierarchy Overview](#component-hierarchy-overview)
3. [Core Architecture Patterns](#core-architecture-patterns)
4. [Layout Components](#layout-components)
5. [Feature Components](#feature-components)
6. [Shared Component Library](#shared-component-library)
7. [State Management Architecture](#state-management-architecture)
8. [Routing & Navigation](#routing--navigation)
9. [TypeScript Interfaces](#typescript-interfaces)
10. [Performance Optimization](#performance-optimization)
11. [Accessibility Implementation](#accessibility-implementation)
12. [Responsive Design Strategy](#responsive-design-strategy)
13. [Development Patterns](#development-patterns)

## Executive Summary

This document defines the complete frontend component architecture for the AI Prompt Management Library, a modern React 18+ application built with TypeScript. The architecture follows a hierarchical component structure with clear separation of concerns, emphasizing reusability, accessibility, and performance.

### Key Architectural Decisions
- **Framework**: React 18+ with TypeScript for type safety and modern features
- **State Management**: Zustand for global state, React Query for server state
- **UI Library**: Tailwind CSS with shadcn/ui components for consistency
- **Editor**: Monaco Editor integration for professional prompt editing
- **Build Tool**: Vite for fast development and optimized production builds

### Design Principles
1. **Component Composition**: Favor composition over inheritance
2. **Single Responsibility**: Each component has one clear purpose
3. **Type Safety**: Complete TypeScript coverage with exported interfaces
4. **Performance First**: Optimized rendering with React.memo and code splitting
5. **Accessibility by Default**: WCAG 2.1 AA compliance throughout

## Component Hierarchy Overview

```
App
├── AppShell
│   ├── AuthGuard
│   ├── GlobalErrorBoundary
│   ├── WebSocketProvider
│   └── QueryClientProvider
├── Layout
│   ├── Header
│   │   ├── HeaderLogo
│   │   ├── GlobalSearch
│   │   ├── CommandPalette
│   │   └── UserMenu
│   ├── Sidebar
│   │   ├── FolderTree
│   │   │   ├── FolderTreeNode
│   │   │   ├── CreateFolderDialog
│   │   │   └── FolderContextMenu
│   │   ├── QuickActions
│   │   └── SidebarToggle
│   ├── MainContent
│   │   ├── ContentArea
│   │   ├── Breadcrumbs
│   │   └── TabSystem
│   └── Footer (optional)
├── Pages
│   ├── HomePage
│   │   ├── DashboardStats
│   │   ├── RecentPrompts
│   │   ├── FavoritePrompts
│   │   └── QuickSearch
│   ├── PromptEditorPage
│   │   ├── PromptEditor
│   │   │   ├── MonacoEditorWrapper
│   │   │   ├── VariablePanel
│   │   │   ├── MetadataPanel
│   │   │   └── PreviewPanel
│   │   ├── PromptHeader
│   │   └── SaveIndicator
│   ├── SearchResultsPage
│   │   ├── SearchFilters
│   │   ├── SearchResults
│   │   ├── SearchSuggestions
│   │   └── SearchPagination
│   └── SettingsPage
│       ├── ProfileSettings
│       ├── PreferencesSettings
│       └── ImportExportSettings
├── Modals
│   ├── ConfirmDialog
│   ├── PromptInfoDialog
│   ├── TagManagerDialog
│   └── SettingsDialog
└── SharedComponents
    ├── UI
    │   ├── Button
    │   ├── Input
    │   ├── Select
    │   ├── Checkbox
    │   ├── Modal
    │   ├── Tooltip
    │   ├── Badge
    │   └── LoadingSpinner
    ├── Form
    │   ├── FormField
    │   ├── FormValidation
    │   └── FormSubmit
    ├── Data
    │   ├── Table
    │   ├── Card
    │   ├── List
    │   └── EmptyState
    └── Feedback
        ├── Toast
        ├── ProgressBar
        └── ErrorBoundary
```

## Core Architecture Patterns

### 1. Component Composition Pattern

```tsx
// Example: Composable Modal System
interface ModalProps {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal = ({ children, isOpen, onClose, size = 'md' }: ModalProps) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={cn('max-w-md', sizeClasses[size])}>
        {children}
      </DialogContent>
    </Dialog>
  );
};

// Usage with composition
<Modal isOpen={isOpen} onClose={onClose} size="lg">
  <Modal.Header>
    <Modal.Title>Create New Prompt</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    <PromptForm onSubmit={handleSubmit} />
  </Modal.Body>
  <Modal.Footer>
    <Button variant="secondary" onClick={onClose}>Cancel</Button>
    <Button type="submit">Create</Button>
  </Modal.Footer>
</Modal>
```

### 2. Custom Hooks Pattern

```tsx
// Custom hook for API integration
export const usePrompts = (filters?: PromptFilters) => {
  return useQuery({
    queryKey: ['prompts', filters],
    queryFn: () => api.prompts.getList(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Custom hook for real-time updates
export const useRealtimePrompts = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = websocket.subscribe('prompt.updated', (data) => {
      queryClient.invalidateQueries(['prompts']);
    });

    return unsubscribe;
  }, [queryClient]);
};
```

### 3. Error Boundary Pattern

```tsx
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<
  PropsWithChildren,
  ErrorBoundaryState
> {
  constructor(props: PropsWithChildren) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    // Send to error tracking service
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }

    return this.props.children;
  }
}
```

## Layout Components

### 1. AppShell Component

**Purpose**: Root application container managing global providers and routing

```tsx
interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <WebSocketProvider>
              <GlobalErrorBoundary>
                <Toaster />
                {children}
              </GlobalErrorBoundary>
            </WebSocketProvider>
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};
```

**Key Features**:
- Global state providers
- Error boundary wrapper
- Toast notification system
- Authentication context
- WebSocket connection management

### 2. Header Component

**Purpose**: Top navigation bar with global actions and user menu

```tsx
interface HeaderProps {
  user: User;
  onToggleSidebar: () => void;
  sidebarCollapsed: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onToggleSidebar,
  sidebarCollapsed
}) => {
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="flex-1 mx-4">
          <GlobalSearch onOpenCommandPalette={() => setIsCommandPaletteOpen(true)} />
        </div>

        <UserMenu user={user} />

        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
        />
      </div>
    </header>
  );
};
```

**Key Features**:
- Responsive sidebar toggle
- Global search with command palette
- User menu with profile and settings
- Keyboard shortcuts (Cmd+K for command palette)

### 3. Sidebar Component

**Purpose**: Navigation panel with folder tree and quick actions

```tsx
interface SidebarProps {
  isCollapsed: boolean;
  selectedFolderId?: string;
  onFolderSelect: (folderId: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  selectedFolderId,
  onFolderSelect
}) => {
  const { data: folderTree, isLoading } = useFolderTree();

  return (
    <aside
      className={cn(
        'border-r bg-background transition-all duration-300',
        isCollapsed ? 'w-16' : 'w-64'
      )}
      aria-label="Navigation sidebar"
    >
      <div className="p-4">
        {!isCollapsed && (
          <QuickActions className="mb-4" />
        )}

        <nav aria-label="Folder navigation">
          {isLoading ? (
            <SkeletonLoader count={5} />
          ) : (
            <FolderTree
              folders={folderTree}
              selectedId={selectedFolderId}
              onSelect={onFolderSelect}
              collapsed={isCollapsed}
            />
          )}
        </nav>
      </div>
    </aside>
  );
};
```

**Key Features**:
- Collapsible design for space efficiency
- Folder tree with drag-and-drop support
- Context menus for folder operations
- Quick action buttons for common tasks

## Feature Components

### 1. FolderTree Component

**Purpose**: Hierarchical folder navigation with full tree operations

```tsx
interface FolderTreeProps {
  folders: FolderNode[];
  selectedId?: string;
  onSelect: (folderId: string) => void;
  collapsed?: boolean;
  maxDepth?: number;
}

export const FolderTree: React.FC<FolderTreeProps> = ({
  folders,
  selectedId,
  onSelect,
  collapsed = false,
  maxDepth = 10
}) => {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [draggedNode, setDraggedNode] = useState<string | null>(null);

  const toggleNode = useCallback((nodeId: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  return (
    <div className="folder-tree" role="tree">
      {folders.map(folder => (
        <FolderTreeNode
          key={folder.id}
          folder={folder}
          isSelected={selectedId === folder.id}
          isExpanded={expandedNodes.has(folder.id)}
          onSelect={onSelect}
          onToggle={toggleNode}
          onDragStart={setDraggedNode}
          collapsed={collapsed}
          level={0}
          maxDepth={maxDepth}
        />
      ))}
    </div>
  );
};
```

**Key Features**:
- Virtual scrolling for large folder trees
- Drag-and-drop folder reorganization
- Keyboard navigation (arrow keys, Enter, Space)
- Context menu integration
- Lazy loading of deep folder structures

### 2. PromptEditor Component

**Purpose**: Professional code editor for prompt content with metadata editing

```tsx
interface PromptEditorProps {
  prompt?: Prompt;
  onSave: (prompt: Partial<Prompt>) => Promise<void>;
  onDelete?: () => Promise<void>;
  readonly?: boolean;
}

export const PromptEditor: React.FC<PromptEditorProps> = ({
  prompt,
  onSave,
  onDelete,
  readonly = false
}) => {
  const [content, setContent] = useState(prompt?.content || '');
  const [metadata, setMetadata] = useState(prompt?.metadata || {});
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      await onSave({
        ...prompt,
        content,
        metadata,
        updatedAt: new Date().toISOString()
      });
      setIsDirty(false);
      toast.success('Prompt saved successfully');
    } catch (error) {
      toast.error('Failed to save prompt');
    } finally {
      setIsSaving(false);
    }
  }, [content, metadata, onSave, prompt]);

  // Auto-save functionality
  useAutoSave(handleSave, { delay: 2000, enabled: isDirty && !readonly });

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col">
        <PromptHeader
          prompt={prompt}
          isDirty={isDirty}
          isSaving={isSaving}
          onSave={handleSave}
          onDelete={onDelete}
          readonly={readonly}
        />

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
          <div className="lg:col-span-2">
            <MonacoEditorWrapper
              value={content}
              onChange={setContent}
              language="markdown"
              readonly={readonly}
              onFormatDocument={() => {/* Format prompt content */}}
            />
          </div>

          <div className="space-y-4">
            <MetadataPanel
              metadata={metadata}
              onChange={setMetadata}
              readonly={readonly}
            />

            <VariablePanel
              variables={prompt?.variables || []}
              onChange={(variables) => setMetadata(prev => ({ ...prev, variables }))}
              readonly={readonly}
            />

            <PreviewPanel
              content={content}
              variables={metadata.variables || []}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
```

**Key Features**:
- Monaco Editor integration with syntax highlighting
- Auto-save with debouncing
- Real-time content preview
- Variable extraction and validation
- Metadata editing panel
- Keyboard shortcuts for common operations

### 3. SearchInterface Component

**Purpose**: Comprehensive search with filters, suggestions, and results

```tsx
interface SearchInterfaceProps {
  initialQuery?: string;
  filters?: SearchFilters;
  onResultSelect: (prompt: Prompt) => void;
}

export const SearchInterface: React.FC<SearchInterfaceProps> = ({
  initialQuery = '',
  filters,
  onResultSelect
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [activeFilters, setActiveFilters] = useState(filters || {});
  const [selectedResult, setSelectedResult] = useState<number>(-1);

  const {
    data: searchResults,
    isLoading,
    error
  } = useSearchPrompts({
    query,
    filters: activeFilters,
    enabled: query.length >= 2
  });

  const { data: suggestions } = useSearchSuggestions({
    query,
    enabled: query.length >= 1
  });

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    if (!searchResults?.results) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedResult(prev =>
          prev < searchResults.results.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedResult(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedResult >= 0) {
          onResultSelect(searchResults.results[selectedResult]);
        }
        break;
    }
  }, [searchResults, selectedResult, onResultSelect]);

  return (
    <div className="search-interface">
      <div className="relative">
        <SearchInput
          value={query}
          onChange={setQuery}
          onKeyDown={handleKeyDown}
          placeholder="Search prompts..."
          autoFocus
        />

        {suggestions && suggestions.length > 0 && (
          <SearchSuggestions
            suggestions={suggestions}
            onSelect={setQuery}
          />
        )}
      </div>

      <SearchFilters
        filters={activeFilters}
        onChange={setActiveFilters}
        facets={searchResults?.facets}
      />

      {isLoading && <SearchLoadingSkeleton />}

      {error && (
        <ErrorMessage
          message="Search failed. Please try again."
          retry={() => window.location.reload()}
        />
      )}

      {searchResults && (
        <SearchResults
          results={searchResults.results}
          selectedIndex={selectedResult}
          onSelect={onResultSelect}
          query={query}
        />
      )}
    </div>
  );
};
```

**Key Features**:
- Real-time search with debouncing
- Advanced filtering with faceted search
- Keyboard navigation through results
- Search suggestions and autocomplete
- Result highlighting and snippets

## Shared Component Library

### 1. Button Component

```tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({
    className,
    variant = 'primary',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    children,
    disabled,
    ...props
  }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size }), className)}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading && <Spinner className="mr-2 h-4 w-4" />}
        {!loading && leftIcon && <span className="mr-2">{leftIcon}</span>}
        {children}
        {rightIcon && <span className="ml-2">{rightIcon}</span>}
      </button>
    );
  }
);
```

### 2. Modal Component System

```tsx
interface ModalContextValue {
  isOpen: boolean;
  onClose: () => void;
}

const ModalContext = createContext<ModalContextValue | null>(null);

export const Modal: React.FC<ModalProps> & {
  Header: typeof ModalHeader;
  Title: typeof ModalTitle;
  Body: typeof ModalBody;
  Footer: typeof ModalFooter;
} = ({ children, isOpen, onClose, size = 'md' }) => {
  const contextValue = useMemo(() => ({ isOpen, onClose }), [isOpen, onClose]);

  return (
    <ModalContext.Provider value={contextValue}>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className={cn('max-w-md', sizeClasses[size])}>
          {children}
        </DialogContent>
      </Dialog>
    </ModalContext.Provider>
  );
};

// Compound components
Modal.Header = ModalHeader;
Modal.Title = ModalTitle;
Modal.Body = ModalBody;
Modal.Footer = ModalFooter;
```

### 3. Form Components

```tsx
interface FormFieldProps {
  name: string;
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactElement;
}

export const FormField: React.FC<FormFieldProps> = ({
  name,
  label,
  error,
  required = false,
  children
}) => {
  const id = `field-${name}`;

  return (
    <div className="form-field">
      <Label htmlFor={id} className={cn(required && 'required')}>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>

      {React.cloneElement(children, {
        id,
        name,
        'aria-invalid': !!error,
        'aria-describedby': error ? `${id}-error` : undefined
      })}

      {error && (
        <div id={`${id}-error`} className="text-sm text-destructive mt-1">
          {error}
        </div>
      )}
    </div>
  );
};
```

## State Management Architecture

### 1. Zustand Store Structure

```tsx
interface AppState {
  // UI State
  ui: {
    sidebarCollapsed: boolean;
    activeTheme: 'light' | 'dark' | 'system';
    commandPaletteOpen: boolean;
  };

  // Application State
  currentUser: User | null;
  selectedFolderId: string | null;
  openTabs: PromptTab[];
  activeTabId: string | null;

  // Actions
  actions: {
    toggleSidebar: () => void;
    setTheme: (theme: 'light' | 'dark' | 'system') => void;
    openCommandPalette: () => void;
    closeCommandPalette: () => void;
    selectFolder: (folderId: string) => void;
    openTab: (prompt: Prompt) => void;
    closeTab: (tabId: string) => void;
    setActiveTab: (tabId: string) => void;
  };
}

export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set, get) => ({
        ui: {
          sidebarCollapsed: false,
          activeTheme: 'system',
          commandPaletteOpen: false,
        },
        currentUser: null,
        selectedFolderId: null,
        openTabs: [],
        activeTabId: null,

        actions: {
          toggleSidebar: () =>
            set(state => ({
              ui: { ...state.ui, sidebarCollapsed: !state.ui.sidebarCollapsed }
            })),

          setTheme: (theme) =>
            set(state => ({
              ui: { ...state.ui, activeTheme: theme }
            })),

          selectFolder: (folderId) =>
            set({ selectedFolderId: folderId }),

          openTab: (prompt) =>
            set(state => {
              const existingTab = state.openTabs.find(tab => tab.promptId === prompt.id);
              if (existingTab) {
                return { activeTabId: existingTab.id };
              }

              const newTab: PromptTab = {
                id: generateId(),
                promptId: prompt.id,
                title: prompt.title,
                isDirty: false,
                content: prompt.content
              };

              return {
                openTabs: [...state.openTabs, newTab],
                activeTabId: newTab.id
              };
            }),

          closeTab: (tabId) =>
            set(state => {
              const newTabs = state.openTabs.filter(tab => tab.id !== tabId);
              const activeTab = state.activeTabId === tabId
                ? newTabs[0]?.id || null
                : state.activeTabId;

              return {
                openTabs: newTabs,
                activeTabId: activeTab
              };
            })
        }
      }),
      {
        name: 'app-storage',
        partialize: (state) => ({
          ui: state.ui,
          selectedFolderId: state.selectedFolderId
        })
      }
    )
  )
);
```

### 2. React Query Integration

```tsx
// Query keys factory
export const queryKeys = {
  all: ['prompts'] as const,
  lists: () => [...queryKeys.all, 'list'] as const,
  list: (filters: PromptFilters) => [...queryKeys.lists(), filters] as const,
  details: () => [...queryKeys.all, 'detail'] as const,
  detail: (id: string) => [...queryKeys.details(), id] as const,

  folders: {
    all: ['folders'] as const,
    tree: () => [...queryKeys.folders.all, 'tree'] as const,
    detail: (id: string) => [...queryKeys.folders.all, 'detail', id] as const,
  },

  search: {
    all: ['search'] as const,
    results: (query: string, filters: SearchFilters) =>
      [...queryKeys.search.all, 'results', query, filters] as const,
    suggestions: (query: string) =>
      [...queryKeys.search.all, 'suggestions', query] as const,
  }
};

// Custom hooks for data fetching
export const usePrompts = (filters?: PromptFilters) => {
  return useQuery({
    queryKey: queryKeys.list(filters || {}),
    queryFn: () => api.prompts.getList(filters),
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
  });
};

export const usePrompt = (id: string) => {
  return useQuery({
    queryKey: queryKeys.detail(id),
    queryFn: () => api.prompts.getById(id),
    enabled: !!id,
  });
};

// Mutation hooks
export const useCreatePrompt = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.prompts.create,
    onSuccess: (newPrompt) => {
      // Optimistic update
      queryClient.setQueryData(
        queryKeys.detail(newPrompt.id),
        newPrompt
      );

      // Invalidate list queries
      queryClient.invalidateQueries(queryKeys.lists());

      toast.success('Prompt created successfully');
    },
    onError: (error) => {
      toast.error('Failed to create prompt');
    }
  });
};
```

## Routing & Navigation

### 1. Route Structure

```tsx
// Route definitions
export const routes = {
  home: '/',
  prompt: '/prompt/:id',
  folder: '/folder/:id',
  search: '/search',
  settings: '/settings',
  profile: '/profile',
} as const;

// Router configuration
export const AppRouter: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="prompt/:id" element={<PromptEditorPage />} />
        <Route path="folder/:id" element={<FolderViewPage />} />
        <Route path="search" element={<SearchResultsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="/auth" element={<AuthLayout />}>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
```

### 2. Navigation Utilities

```tsx
// Type-safe navigation helpers
export const useAppNavigation = () => {
  const navigate = useNavigate();

  return {
    goToPrompt: (id: string) => navigate(`/prompt/${id}`),
    goToFolder: (id: string) => navigate(`/folder/${id}`),
    goToSearch: (query?: string) => {
      const searchParams = query ? `?q=${encodeURIComponent(query)}` : '';
      navigate(`/search${searchParams}`);
    },
    goHome: () => navigate('/'),
    goBack: () => navigate(-1),
  };
};

// Breadcrumb generation
export const useBreadcrumbs = () => {
  const location = useLocation();
  const { data: folderTree } = useFolderTree();

  return useMemo(() => {
    const pathSegments = location.pathname.split('/').filter(Boolean);
    const breadcrumbs: BreadcrumbItem[] = [
      { label: 'Home', href: '/', icon: Home }
    ];

    // Generate breadcrumbs based on current route
    if (pathSegments[0] === 'folder' && pathSegments[1]) {
      const folderId = pathSegments[1];
      const folderPath = getFolderPath(folderTree, folderId);

      folderPath.forEach(folder => {
        breadcrumbs.push({
          label: folder.name,
          href: `/folder/${folder.id}`,
          icon: Folder
        });
      });
    }

    return breadcrumbs;
  }, [location.pathname, folderTree]);
};
```

## TypeScript Interfaces

### 1. Core Component Interfaces

```tsx
// Base component props
interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

// Layout component interfaces
interface LayoutProps extends BaseComponentProps {
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}

interface SidebarProps extends BaseComponentProps {
  isCollapsed: boolean;
  onToggle: () => void;
  selectedFolderId?: string;
  onFolderSelect: (folderId: string) => void;
}

interface HeaderProps extends BaseComponentProps {
  user: User;
  onToggleSidebar: () => void;
  sidebarCollapsed: boolean;
}

// Data component interfaces
interface FolderTreeProps extends BaseComponentProps {
  folders: FolderNode[];
  selectedId?: string;
  onSelect: (folderId: string) => void;
  onCreateFolder?: (parentId?: string) => void;
  onRenameFolder?: (folderId: string, newName: string) => void;
  onDeleteFolder?: (folderId: string) => void;
  onMoveFolder?: (folderId: string, newParentId: string) => void;
  collapsed?: boolean;
  maxDepth?: number;
}

interface PromptEditorProps extends BaseComponentProps {
  prompt?: Prompt;
  onSave: (prompt: Partial<Prompt>) => Promise<void>;
  onDelete?: () => Promise<void>;
  onDuplicate?: () => Promise<void>;
  readonly?: boolean;
  autoSave?: boolean;
  autoSaveDelay?: number;
}

interface SearchInterfaceProps extends BaseComponentProps {
  initialQuery?: string;
  filters?: SearchFilters;
  onResultSelect: (prompt: Prompt) => void;
  onFilterChange?: (filters: SearchFilters) => void;
  showFilters?: boolean;
  maxResults?: number;
}

// Form component interfaces
interface FormFieldProps extends BaseComponentProps {
  name: string;
  label: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  helpText?: string;
}

interface ValidationProps {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => string | null;
}

// Modal component interfaces
interface ModalProps extends BaseComponentProps {
  isOpen: boolean;
  onClose: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  title?: string;
  description?: string;
}

interface ConfirmDialogProps extends Omit<ModalProps, 'children'> {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'default' | 'destructive';
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}
```

### 2. Data Model Interfaces

```tsx
// API response interfaces
interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    pagination?: PaginationMeta;
    timestamp: string;
    requestId: string;
  };
  errors?: ApiError[];
}

interface ApiError {
  code: string;
  message: string;
  field?: string;
  details?: Record<string, any>;
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Application data interfaces
interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  preferences: UserPreferences;
  emailVerified: boolean;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: string;
  emailNotifications: boolean;
  autoSave: boolean;
  autoSaveDelay: number;
  sidebarCollapsed: boolean;
  editorSettings: EditorSettings;
}

interface EditorSettings {
  fontSize: number;
  fontFamily: string;
  tabSize: number;
  wordWrap: boolean;
  showMinimap: boolean;
  theme: string;
}

interface Folder {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  path: string;
  depth: number;
  sortOrder: number;
  metadata: Record<string, any>;
  promptCount?: number;
  children?: Folder[];
  createdAt: string;
  updatedAt: string;
}

interface FolderNode extends Folder {
  children: FolderNode[];
  isExpanded?: boolean;
  isSelected?: boolean;
}

interface Prompt {
  id: string;
  title: string;
  content: string;
  description?: string;
  folderId?: string;
  variables: PromptVariable[];
  tags: Tag[];
  metadata: Record<string, any>;
  usageCount: number;
  lastUsedAt?: string;
  isFavorite: boolean;
  isTemplate: boolean;
  fileSize: number;
  createdAt: string;
  updatedAt: string;
}

interface PromptVariable {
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

interface Tag {
  id: string;
  name: string;
  color: string;
  description?: string;
  usageCount: number;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

// UI state interfaces
interface PromptTab {
  id: string;
  promptId: string;
  title: string;
  isDirty: boolean;
  content: string;
  metadata?: Record<string, any>;
}

interface SearchFilters {
  folderId?: string;
  tags?: string[];
  favorite?: boolean;
  template?: boolean;
  dateRange?: {
    start: string;
    end: string;
  };
  fileSize?: {
    min?: number;
    max?: number;
  };
  usageCount?: {
    min?: number;
    max?: number;
  };
}

interface SearchResult {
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
    description?: string[];
  };
  lastUsedAt?: string;
  createdAt: string;
}

interface BreadcrumbItem {
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
  isActive?: boolean;
}
```

### 3. Hook Interfaces

```tsx
// Custom hook return types
interface UsePromptsReturn {
  data?: Prompt[];
  isLoading: boolean;
  isError: boolean;
  error?: Error;
  refetch: () => void;
  hasNextPage?: boolean;
  fetchNextPage?: () => void;
}

interface UseSearchReturn {
  results?: SearchResult[];
  suggestions?: string[];
  facets?: SearchFacets;
  isLoading: boolean;
  isError: boolean;
  error?: Error;
  searchTime?: number;
  totalResults?: number;
}

interface UseAutoSaveReturn {
  isDirty: boolean;
  isSaving: boolean;
  lastSaved?: Date;
  save: () => Promise<void>;
  reset: () => void;
}

interface UseKeyboardShortcutsOptions {
  shortcuts: Record<string, () => void>;
  enabled?: boolean;
  preventDefault?: boolean;
}

interface UseClipboardReturn {
  copy: (text: string) => Promise<boolean>;
  paste: () => Promise<string>;
  isSupported: boolean;
}
```

## Performance Optimization

### 1. Code Splitting Strategy

```tsx
// Lazy loading for route components
const HomePage = lazy(() => import('../pages/HomePage'));
const PromptEditorPage = lazy(() => import('../pages/PromptEditorPage'));
const SearchResultsPage = lazy(() => import('../pages/SearchResultsPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));

// Lazy loading for heavy components
const MonacoEditor = lazy(() => import('../components/MonacoEditor'));
const CommandPalette = lazy(() => import('../components/CommandPalette'));

// Component-level code splitting
export const PromptEditor: React.FC<PromptEditorProps> = (props) => {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <MonacoEditor {...props} />
    </Suspense>
  );
};
```

### 2. Memoization Patterns

```tsx
// React.memo for expensive components
export const FolderTreeNode = React.memo<FolderTreeNodeProps>(({
  folder,
  isSelected,
  isExpanded,
  onSelect,
  onToggle,
  level
}) => {
  // Component implementation
}, (prevProps, nextProps) => {
  // Custom equality check for complex props
  return (
    prevProps.folder.id === nextProps.folder.id &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.isExpanded === nextProps.isExpanded &&
    prevProps.level === nextProps.level
  );
});

// useMemo for expensive calculations
export const useFilteredPrompts = (prompts: Prompt[], filters: SearchFilters) => {
  return useMemo(() => {
    return prompts.filter(prompt => {
      if (filters.folderId && prompt.folderId !== filters.folderId) return false;
      if (filters.favorite && !prompt.isFavorite) return false;
      if (filters.tags && !filters.tags.some(tag =>
        prompt.tags.some(t => t.name === tag)
      )) return false;

      return true;
    });
  }, [prompts, filters]);
};

// useCallback for event handlers
export const useFolderActions = () => {
  const createFolder = useCreateFolder();
  const updateFolder = useUpdateFolder();
  const deleteFolder = useDeleteFolder();

  const handleCreateFolder = useCallback(async (parentId?: string, name?: string) => {
    try {
      const folderName = name || await promptForName('Enter folder name');
      await createFolder.mutateAsync({ name: folderName, parentId });
    } catch (error) {
      toast.error('Failed to create folder');
    }
  }, [createFolder]);

  const handleRenameFolder = useCallback(async (folderId: string) => {
    try {
      const newName = await promptForName('Enter new folder name');
      await updateFolder.mutateAsync({ id: folderId, name: newName });
    } catch (error) {
      toast.error('Failed to rename folder');
    }
  }, [updateFolder]);

  return { handleCreateFolder, handleRenameFolder };
};
```

### 3. Virtual Scrolling

```tsx
// Virtual scrolling for large lists
interface VirtualizedListProps<T> {
  items: T[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  overscan?: number;
}

export const VirtualizedList = <T,>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  overscan = 5
}: VirtualizedListProps<T>) => {
  const [scrollTop, setScrollTop] = useState(0);

  const visibleItems = useMemo(() => {
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(
      startIndex + Math.ceil(containerHeight / itemHeight) + overscan,
      items.length
    );

    return items.slice(
      Math.max(0, startIndex - overscan),
      endIndex
    ).map((item, index) => ({
      item,
      index: startIndex + index,
      top: (startIndex + index) * itemHeight
    }));
  }, [items, scrollTop, itemHeight, containerHeight, overscan]);

  return (
    <div
      style={{ height: containerHeight, overflow: 'auto' }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        {visibleItems.map(({ item, index, top }) => (
          <div
            key={index}
            style={{
              position: 'absolute',
              top,
              left: 0,
              right: 0,
              height: itemHeight
            }}
          >
            {renderItem(item, index)}
          </div>
        ))}
      </div>
    </div>
  );
};
```

## Accessibility Implementation

### 1. ARIA Patterns

```tsx
// Accessible folder tree with ARIA
export const FolderTree: React.FC<FolderTreeProps> = ({ folders }) => {
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);

  const handleKeyDown = useCallback((e: KeyboardEvent, nodeId: string) => {
    switch (e.key) {
      case 'ArrowRight':
        // Expand node or move to first child
        break;
      case 'ArrowLeft':
        // Collapse node or move to parent
        break;
      case 'ArrowDown':
        // Move to next visible node
        break;
      case 'ArrowUp':
        // Move to previous visible node
        break;
      case 'Enter':
      case ' ':
        // Select/activate node
        break;
      case 'Home':
        // Move to first node
        break;
      case 'End':
        // Move to last visible node
        break;
    }
  }, []);

  return (
    <div
      role="tree"
      aria-label="Folder navigation"
      aria-multiselectable="false"
    >
      {folders.map(folder => (
        <FolderTreeNode
          key={folder.id}
          folder={folder}
          level={0}
          setSize={folders.length}
          posInSet={folders.indexOf(folder) + 1}
          isFocused={focusedNodeId === folder.id}
          onKeyDown={handleKeyDown}
        />
      ))}
    </div>
  );
};

// Accessible tree node
interface FolderTreeNodeProps {
  folder: FolderNode;
  level: number;
  setSize: number;
  posInSet: number;
  isFocused: boolean;
  onKeyDown: (e: KeyboardEvent, nodeId: string) => void;
}

export const FolderTreeNode: React.FC<FolderTreeNodeProps> = ({
  folder,
  level,
  setSize,
  posInSet,
  isFocused,
  onKeyDown
}) => {
  const hasChildren = folder.children.length > 0;

  return (
    <div
      role="treeitem"
      aria-expanded={hasChildren ? folder.isExpanded : undefined}
      aria-level={level + 1}
      aria-setsize={setSize}
      aria-posinset={posInSet}
      aria-selected={folder.isSelected}
      tabIndex={isFocused ? 0 : -1}
      onKeyDown={(e) => onKeyDown(e, folder.id)}
      style={{ paddingLeft: `${level * 16}px` }}
    >
      {hasChildren && (
        <button
          aria-label={folder.isExpanded ? 'Collapse folder' : 'Expand folder'}
          onClick={() => toggleExpanded(folder.id)}
        >
          {folder.isExpanded ? <ChevronDown /> : <ChevronRight />}
        </button>
      )}

      <span aria-label={`Folder: ${folder.name}`}>
        {folder.name}
      </span>

      {hasChildren && folder.isExpanded && (
        <div role="group">
          {folder.children.map((child, index) => (
            <FolderTreeNode
              key={child.id}
              folder={child}
              level={level + 1}
              setSize={folder.children.length}
              posInSet={index + 1}
              isFocused={false}
              onKeyDown={onKeyDown}
            />
          ))}
        </div>
      )}
    </div>
  );
};
```

### 2. Focus Management

```tsx
// Focus trap for modals
export const useFocusTrap = (isActive: boolean) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isActive || !containerRef.current) return;

    const focusableElements = containerRef.current.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    firstElement?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive]);

  return containerRef;
};

// Restore focus when component unmounts
export const useRestoreFocus = () => {
  const previouslyFocusedElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previouslyFocusedElementRef.current = document.activeElement as HTMLElement;

    return () => {
      previouslyFocusedElementRef.current?.focus();
    };
  }, []);
};
```

### 3. Screen Reader Support

```tsx
// Live region for dynamic content announcements
export const LiveRegion: React.FC<{
  message: string;
  priority?: 'polite' | 'assertive';
}> = ({ message, priority = 'polite' }) => {
  return (
    <div
      aria-live={priority}
      aria-atomic="true"
      className="sr-only"
    >
      {message}
    </div>
  );
};

// Accessible search with live results announcement
export const SearchInterface: React.FC<SearchInterfaceProps> = ({ onResultSelect }) => {
  const [query, setQuery] = useState('');
  const [liveMessage, setLiveMessage] = useState('');
  const { data: results, isLoading } = useSearchPrompts({ query });

  useEffect(() => {
    if (isLoading) {
      setLiveMessage('Searching...');
    } else if (results) {
      setLiveMessage(
        `Found ${results.length} result${results.length === 1 ? '' : 's'} for "${query}"`
      );
    }
  }, [results, isLoading, query]);

  return (
    <div>
      <SearchInput
        value={query}
        onChange={setQuery}
        aria-label="Search prompts"
        aria-describedby="search-help"
      />

      <div id="search-help" className="sr-only">
        Use arrow keys to navigate results, Enter to select
      </div>

      <LiveRegion message={liveMessage} />

      {results && (
        <SearchResults
          results={results}
          onSelect={onResultSelect}
          aria-label="Search results"
        />
      )}
    </div>
  );
};
```

## Responsive Design Strategy

### 1. Breakpoint System

```tsx
// Tailwind breakpoint configuration
export const breakpoints = {
  xs: '475px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

// Custom hook for responsive behavior
export const useResponsive = () => {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  });

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return {
    ...windowSize,
    isMobile: windowSize.width < 768,
    isTablet: windowSize.width >= 768 && windowSize.width < 1024,
    isDesktop: windowSize.width >= 1024,
  };
};
```

### 2. Responsive Components

```tsx
// Responsive sidebar behavior
export const Sidebar: React.FC<SidebarProps> = ({ isCollapsed, onToggle }) => {
  const { isMobile, isTablet } = useResponsive();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Auto-collapse on mobile
  useEffect(() => {
    if (isMobile && !isCollapsed) {
      onToggle();
    }
  }, [isMobile, isCollapsed, onToggle]);

  if (isMobile) {
    return (
      <>
        {/* Mobile drawer */}
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetContent side="left" className="w-64 p-0">
            <SidebarContent />
          </SheetContent>
        </Sheet>

        {/* Mobile trigger button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsMobileMenuOpen(true)}
          className="fixed top-4 left-4 z-50 md:hidden"
        >
          <Menu className="h-4 w-4" />
        </Button>
      </>
    );
  }

  return (
    <aside
      className={cn(
        'border-r bg-background transition-all duration-300',
        isCollapsed ? 'w-16' : 'w-64',
        isTablet && isCollapsed && 'w-12'
      )}
    >
      <SidebarContent collapsed={isCollapsed} />
    </aside>
  );
};

// Responsive grid layout
export const PromptGrid: React.FC<{ prompts: Prompt[] }> = ({ prompts }) => {
  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {prompts.map(prompt => (
        <PromptCard key={prompt.id} prompt={prompt} />
      ))}
    </div>
  );
};

// Responsive editor layout
export const PromptEditor: React.FC<PromptEditorProps> = ({ prompt }) => {
  const { isMobile } = useResponsive();

  if (isMobile) {
    return (
      <div className="flex flex-col h-full">
        <Tabs defaultValue="editor" className="flex-1">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="editor">Editor</TabsTrigger>
            <TabsTrigger value="metadata">Details</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>

          <TabsContent value="editor" className="flex-1">
            <MonacoEditor content={prompt?.content} />
          </TabsContent>

          <TabsContent value="metadata" className="flex-1">
            <MetadataPanel metadata={prompt?.metadata} />
          </TabsContent>

          <TabsContent value="preview" className="flex-1">
            <PreviewPanel content={prompt?.content} />
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
      <div className="lg:col-span-2">
        <MonacoEditor content={prompt?.content} />
      </div>

      <div className="space-y-4">
        <MetadataPanel metadata={prompt?.metadata} />
        <PreviewPanel content={prompt?.content} />
      </div>
    </div>
  );
};
```

### 3. Container Queries (Future Enhancement)

```tsx
// Container query hook for advanced responsive behavior
export const useContainerQuery = (ref: RefObject<HTMLElement>) => {
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!ref.current) return;

    const resizeObserver = new ResizeObserver(entries => {
      for (const entry of entries) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    resizeObserver.observe(ref.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [ref]);

  return {
    ...containerSize,
    isSmall: containerSize.width < 400,
    isMedium: containerSize.width >= 400 && containerSize.width < 600,
    isLarge: containerSize.width >= 600,
  };
};
```

## Development Patterns

### 1. Component Development Workflow

```tsx
// 1. Start with interface definition
interface ComponentProps {
  // Define all props with clear types
}

// 2. Create base component with proper typing
export const Component = React.forwardRef<HTMLElement, ComponentProps>(
  (props, ref) => {
    // Implementation
  }
);

// 3. Add display name for debugging
Component.displayName = 'Component';

// 4. Export types along with component
export type { ComponentProps };

// 5. Create stories for Storybook (if using)
export default {
  title: 'Components/Component',
  component: Component,
  parameters: {
    docs: {
      description: {
        component: 'Component description and usage guidelines.'
      }
    }
  }
} as ComponentMeta<typeof Component>;
```

### 2. Testing Patterns

```tsx
// Component testing with React Testing Library
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Test utilities
const createTestQueryClient = () => new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = createTestQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

// Example component test
describe('PromptEditor', () => {
  const mockPrompt = {
    id: '1',
    title: 'Test Prompt',
    content: 'Test content',
    // ... other required fields
  };

  it('renders prompt content', () => {
    render(
      <PromptEditor
        prompt={mockPrompt}
        onSave={jest.fn()}
      />,
      { wrapper: TestWrapper }
    );

    expect(screen.getByDisplayValue('Test content')).toBeInTheDocument();
  });

  it('calls onSave when save button is clicked', async () => {
    const mockSave = jest.fn();

    render(
      <PromptEditor
        prompt={mockPrompt}
        onSave={mockSave}
      />,
      { wrapper: TestWrapper }
    );

    const saveButton = screen.getByRole('button', { name: /save/i });
    await userEvent.click(saveButton);

    expect(mockSave).toHaveBeenCalledWith(
      expect.objectContaining({
        id: '1',
        content: 'Test content'
      })
    );
  });

  it('shows loading state during save', async () => {
    const mockSave = jest.fn(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(
      <PromptEditor
        prompt={mockPrompt}
        onSave={mockSave}
      />,
      { wrapper: TestWrapper }
    );

    const saveButton = screen.getByRole('button', { name: /save/i });
    await userEvent.click(saveButton);

    expect(screen.getByRole('button', { name: /saving/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
    });
  });
});
```

### 3. Error Handling Patterns

```tsx
// Global error handling
export const GlobalErrorBoundary: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={(error, errorInfo) => {
        console.error('Global error:', error, errorInfo);
        // Send to error tracking service
        errorTracking.captureException(error, {
          extra: errorInfo,
          tags: { component: 'GlobalErrorBoundary' }
        });
      }}
    >
      {children}
    </ErrorBoundary>
  );
};

// Component-specific error handling
export const useErrorHandler = () => {
  const handleError = useCallback((error: Error, context?: string) => {
    console.error(`Error in ${context}:`, error);

    // Show user-friendly error message
    toast.error(
      getErrorMessage(error) || 'An unexpected error occurred. Please try again.'
    );

    // Send to error tracking
    errorTracking.captureException(error, {
      tags: { context },
      user: getCurrentUser(),
    });
  }, []);

  return handleError;
};

// API error handling
export const handleApiError = (error: unknown): ApiError => {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.errors) {
      return error.response.data.errors[0];
    }

    return {
      code: 'NETWORK_ERROR',
      message: 'Network error. Please check your connection.',
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred.',
  };
};
```

### 4. Performance Monitoring

```tsx
// Performance monitoring hook
export const usePerformanceMonitor = (componentName: string) => {
  useEffect(() => {
    const startTime = performance.now();

    return () => {
      const endTime = performance.now();
      const renderTime = endTime - startTime;

      if (renderTime > 100) { // Threshold for slow renders
        console.warn(`Slow render detected: ${componentName} took ${renderTime}ms`);

        // Send to analytics
        analytics.track('slow_render', {
          component: componentName,
          renderTime,
          timestamp: new Date().toISOString(),
        });
      }
    };
  }, [componentName]);
};

// Bundle size monitoring
export const analyzeBundleSize = () => {
  if (process.env.NODE_ENV === 'development') {
    import('webpack-bundle-analyzer').then(({ BundleAnalyzerPlugin }) => {
      // Bundle analysis logic
    });
  }
};
```

---

## Implementation Priority

### Phase 1: Core Infrastructure (Week 1-2)
1. **AppShell and Layout Components**
   - Basic routing setup
   - Layout components (Header, Sidebar, MainContent)
   - Theme provider and basic styling

2. **Shared Component Library**
   - Button, Input, Modal, Loading components
   - Form components with validation
   - Toast notification system

### Phase 2: Navigation and Basic Features (Week 3-4)
3. **Folder Management**
   - FolderTree component with basic navigation
   - Folder creation, deletion, and renaming
   - Drag-and-drop functionality

4. **Search Interface**
   - Basic search input and results display
   - Search suggestions and filtering
   - Command palette integration

### Phase 3: Core Editing Experience (Week 5-6)
5. **Prompt Editor**
   - Monaco Editor integration
   - Metadata panel and variable extraction
   - Auto-save functionality

6. **State Management**
   - Zustand store implementation
   - React Query integration for API calls
   - WebSocket integration for real-time updates

### Phase 4: Polish and Optimization (Week 7-8)
7. **Performance Optimization**
   - Code splitting and lazy loading
   - Virtual scrolling for large lists
   - Memoization and optimization

8. **Accessibility and Responsive Design**
   - ARIA implementation
   - Mobile-responsive layouts
   - Keyboard navigation

**Document Status**: Complete
**Implementation Ready**: Yes
**Estimated Implementation Time**: 8 weeks
**Team Size**: 2-3 frontend developers