# Frontend Component Hierarchy Diagram

## Visual Component Structure

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│                                      App                                           │
│  ┌─────────────────────────────────────────────────────────────────────────────────┤
│  │                                AppShell                                         │
│  │  • AuthGuard                                                                    │
│  │  • GlobalErrorBoundary                                                          │
│  │  • WebSocketProvider                                                            │
│  │  • QueryClientProvider                                                          │
│  └─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                    │
│  ┌─────────────────────────────────────────────────────────────────────────────────┤
│  │                                Layout                                           │
│  │                                                                                 │
│  │  ┌──────────────────────── Header ────────────────────────┐                     │
│  │  │ HeaderLogo │ GlobalSearch │ CommandPalette │ UserMenu  │                     │
│  │  └────────────────────────────────────────────────────────┘                     │
│  │                                                                                 │
│  │  ┌─Sidebar─┐  ┌────────────── MainContent ──────────────────────────────────┐   │
│  │  │         │  │ ┌──────────── Breadcrumbs ────────────────────────────────┐ │   │
│  │  │ Folder  │  │ └─────────────────────────────────────────────────────────┘ │   │
│  │  │ Tree    │  │                                                             │   │
│  │  │         │  │ ┌─────────────── TabSystem ─────────────────────────────┐   │   │
│  │  │ Quick   │  │ │ Tab1 │ Tab2 │ Tab3 │                    │ [+] │ [x] │ │   │   |
│  │  │ Actions │  │ └───────────────────────────────────────────────────────┘   │   │
│  │  │         │  │                                                             │   │
│  │  │ Sidebar │  │ ┌─────────────── ContentArea ────────────────────────────┐  │   │
│  │  │ Toggle  │  │ │                                                        │  │   │
│  │  │         │  │ │              Pages Component                           │  │   │
│  │  │         │  │ │           (HomePage / PromptEditor /                   │  │   │
│  │  │         │  │ │           SearchResults / Settings)                    │  │   │
│  │  │         │  │ │                                                        │  │   │
│  │  └─────────┘  │ └────────────────────────────────────────────────────────┘  │   │
│  │               └─────────────────────────────────────────────────────────────┘   │
│  └─────────────────────────────────────────────────────────────────────────────────┤
└────────────────────────────────────────────────────────────────────────────────────┘
```

## Detailed Component Breakdown

### 1. Application Shell Layer

```
AppShell
├── AuthGuard
│   ├── LoginRedirect
│   └── PermissionCheck
├── GlobalErrorBoundary
│   ├── ErrorFallback
│   └── ErrorReporting
├── WebSocketProvider
│   ├── ConnectionManager
│   └── RealtimeSync
└── QueryClientProvider
    ├── CacheManager
    └── APIStateSync
```

### 2. Layout Layer

```
Layout
├── Header
│   ├── HeaderLogo
│   │   └── BrandIcon
│   ├── GlobalSearch
│   │   ├── SearchInput
│   │   ├── SearchSuggestions
│   │   └── RecentSearches
│   ├── CommandPalette
│   │   ├── CommandInput
│   │   ├── CommandResults
│   │   └── KeyboardShortcuts
│   └── UserMenu
│       ├── UserAvatar
│       ├── ProfileDropdown
│       ├── SettingsLink
│       └── LogoutButton
├── Sidebar
│   ├── SidebarHeader
│   │   └── CreatePromptButton
│   ├── FolderTree
│   │   ├── FolderTreeNode
│   │   │   ├── FolderIcon
│   │   │   ├── FolderName
│   │   │   ├── ExpandToggle
│   │   │   └── FolderContextMenu
│   │   ├── CreateFolderDialog
│   │   └── FolderDragTarget
│   ├── QuickActions
│   │   ├── FavoritePrompts
│   │   ├── RecentPrompts
│   │   └── TemplatePrompts
│   └── SidebarToggle
└── MainContent
    ├── Breadcrumbs
    │   ├── BreadcrumbItem
    │   └── BreadcrumbSeparator
    ├── TabSystem
    │   ├── TabList
    │   ├── Tab
    │   │   ├── TabTitle
    │   │   ├── DirtyIndicator
    │   │   └── CloseButton
    │   └── NewTabButton
    └── ContentArea
        └── [Page Components]
```

### 3. Page Components Layer

#### HomePage
```
HomePage
├── DashboardStats
│   ├── StatCard
│   │   ├── StatIcon
│   │   ├── StatValue
│   │   └── StatLabel
│   └── StatChart
├── RecentPrompts
│   ├── PromptCard
│   │   ├── PromptTitle
│   │   ├── PromptPreview
│   │   ├── PromptTags
│   │   └── PromptMeta
│   └── ViewAllButton
├── FavoritePrompts
│   ├── PromptGrid
│   └── EmptyFavorites
└── QuickSearch
    ├── SearchBox
    └── PopularSearches
```

#### PromptEditorPage
```
PromptEditorPage
├── PromptHeader
│   ├── PromptTitle
│   ├── SaveIndicator
│   ├── ActionButtons
│   │   ├── SaveButton
│   │   ├── DuplicateButton
│   │   ├── DeleteButton
│   │   └── ShareButton
│   └── LastModified
├── PromptEditor
│   ├── EditorPanel
│   │   ├── MonacoEditorWrapper
│   │   │   ├── EditorToolbar
│   │   │   ├── CodeEditor
│   │   │   └── StatusBar
│   │   └── EditorSettings
│   ├── MetadataPanel
│   │   ├── TitleField
│   │   ├── DescriptionField
│   │   ├── TagSelector
│   │   │   ├── TagInput
│   │   │   ├── TagSuggestions
│   │   │   └── SelectedTags
│   │   ├── FolderSelector
│   │   └── CustomMetadata
│   ├── VariablePanel
│   │   ├── VariableList
│   │   ├── VariableEditor
│   │   │   ├── VariableName
│   │   │   ├── VariableType
│   │   │   ├── VariableDescription
│   │   │   └── VariableValidation
│   │   └── AddVariableButton
│   └── PreviewPanel
│       ├── VariableForm
│       ├── RenderedPreview
│       └── CopyButton
└── AutoSaveIndicator
```

#### SearchResultsPage
```
SearchResultsPage
├── SearchHeader
│   ├── SearchInput
│   ├── SearchStats
│   └── SortOptions
├── SearchFilters
│   ├── FilterGroup
│   │   ├── FilterLabel
│   │   ├── FilterOptions
│   │   └── ClearFilter
│   ├── TagFilter
│   ├── FolderFilter
│   ├── DateFilter
│   └── TypeFilter
├── SearchResults
│   ├── ResultItem
│   │   ├── ResultTitle
│   │   ├── ResultSnippet
│   │   ├── ResultMeta
│   │   │   ├── FolderPath
│   │   │   ├── Tags
│   │   │   └── LastModified
│   │   └── ResultActions
│   ├── EmptyResults
│   └── LoadMoreButton
├── SearchSuggestions
│   ├── SuggestionItem
│   └── PopularQueries
└── SearchPagination
    ├── PageNumbers
    ├── PrevButton
    └── NextButton
```

### 4. Shared Components Layer

#### UI Components
```
SharedComponents/UI
├── Button
│   ├── ButtonIcon
│   ├── ButtonText
│   └── LoadingSpinner
├── Input
│   ├── InputLabel
│   ├── InputField
│   ├── InputError
│   └── InputHelp
├── Select
│   ├── SelectTrigger
│   ├── SelectContent
│   ├── SelectOption
│   └── SelectValue
├── Checkbox
│   ├── CheckboxInput
│   ├── CheckboxLabel
│   └── CheckboxDescription
├── Modal
│   ├── ModalOverlay
│   ├── ModalContent
│   ├── ModalHeader
│   ├── ModalBody
│   └── ModalFooter
├── Tooltip
│   ├── TooltipTrigger
│   └── TooltipContent
├── Badge
│   ├── BadgeText
│   └── BadgeIcon
└── LoadingSpinner
    ├── SpinnerIcon
    └── SpinnerText
```

#### Form Components
```
SharedComponents/Form
├── FormField
│   ├── FieldLabel
│   ├── FieldInput
│   ├── FieldError
│   └── FieldHelp
├── FormValidation
│   ├── ValidationMessage
│   └── ValidationIcon
└── FormSubmit
    ├── SubmitButton
    └── CancelButton
```

#### Data Components
```
SharedComponents/Data
├── Table
│   ├── TableHeader
│   ├── TableBody
│   ├── TableRow
│   ├── TableCell
│   └── TablePagination
├── Card
│   ├── CardHeader
│   ├── CardContent
│   └── CardFooter
├── List
│   ├── ListItem
│   ├── ListIcon
│   └── ListText
└── EmptyState
    ├── EmptyIcon
    ├── EmptyTitle
    ├── EmptyDescription
    └── EmptyAction
```

### 5. Modal System Layer

```
Modals
├── ConfirmDialog
│   ├── ConfirmIcon
│   ├── ConfirmTitle
│   ├── ConfirmMessage
│   └── ConfirmActions
├── PromptInfoDialog
│   ├── PromptDetails
│   ├── PromptStats
│   └── PromptHistory
├── TagManagerDialog
│   ├── TagList
│   ├── TagEditor
│   │   ├── TagName
│   │   ├── TagColor
│   │   └── TagDescription
│   └── TagActions
└── SettingsDialog
    ├── SettingsTabs
    ├── ProfileSettings
    ├── PreferencesSettings
    └── ImportExportSettings
```

## Component Interaction Flow

### Data Flow Pattern
```
User Action → Event Handler → State Update → Component Re-render → UI Update
     ↓              ↓              ↓               ↓              ↓
   onClick    → handleClick  → setState     → React.render → DOM Update
   onType     → handleChange → updateQuery  → re-render    → Search Results
   onSave     → handleSave   → API Call     → optimistic   → Success Toast
```

### State Management Flow
```
Component State (useState)
     ↓
Global State (Zustand)
     ↓
Server State (React Query)
     ↓
Real-time Updates (WebSocket)
     ↓
Cache Invalidation
     ↓
Component Re-render
```

### Event Propagation
```
Child Component Event
     ↓
Parent Event Handler
     ↓
State Management Action
     ↓
Global State Update
     ↓
All Subscribed Components Update
```

## Component Communication Patterns

### 1. Parent-Child Communication
```tsx
// Props down, events up
<ParentComponent>
  <ChildComponent
    data={parentData}
    onAction={handleChildAction}
  />
</ParentComponent>
```

### 2. Sibling Communication
```tsx
// Through shared parent state
const Parent = () => {
  const [sharedState, setSharedState] = useState();

  return (
    <>
      <SiblingA onUpdate={setSharedState} />
      <SiblingB data={sharedState} />
    </>
  );
};
```

### 3. Global Communication
```tsx
// Through Zustand store
const ComponentA = () => {
  const updateGlobalState = useAppStore(state => state.actions.update);
  // ...
};

const ComponentB = () => {
  const globalData = useAppStore(state => state.data);
  // ...
};
```

### 4. Cross-Component Real-time Updates
```tsx
// Through WebSocket events
const useRealtimeUpdates = (eventType, handler) => {
  useEffect(() => {
    const unsubscribe = websocket.subscribe(eventType, handler);
    return unsubscribe;
  }, [eventType, handler]);
};
```

---

This component hierarchy provides a clear visual representation of how all components fit together in the AI Prompt Management Library frontend architecture. Each component has a specific responsibility and clear interfaces for communication with other components.