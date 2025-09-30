# Drag-and-Drop Specification - AI Prompt Management Library

**Version:** 1.0
**Date:** 2025-09-30
**Status:** Draft - Awaiting Review

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Current State Analysis](#current-state-analysis)
3. [Feature Requirements](#feature-requirements)
4. [Technical Design](#technical-design)
5. [Implementation Plan](#implementation-plan)
6. [User Experience Design](#user-experience-design)
7. [Testing Strategy](#testing-strategy)
8. [Performance Considerations](#performance-considerations)
9. [Accessibility Requirements](#accessibility-requirements)
10. [Risk Assessment](#risk-assessment)

## Executive Summary

### Overview
This specification outlines the implementation of drag-and-drop functionality for moving prompts between folders in the AI Prompt Management Library. Users will be able to drag prompts from the prompt list and drop them onto folders in the folder tree sidebar to reorganize their content efficiently.

### Goals
- Enable intuitive prompt organization through drag-and-drop
- Maintain existing keyboard-based workflows as alternatives
- Ensure accessibility for all users
- Provide clear visual feedback during drag operations
- Integrate seamlessly with existing folder/prompt management

### Key Deliverables
1. Drag-and-drop for prompts → folders
2. Visual feedback system (drag preview, drop zones, hover states)
3. API integration for move operations
4. Comprehensive testing suite
5. Documentation and user guides

## Current State Analysis

### Existing Infrastructure

#### Backend API Support
✅ **Already Available:**
- `PATCH /api/prompts/:id/move` - Move prompt to different folder
  ```json
  {
    "folderId": "target-folder-id-or-null"
  }
  ```

#### Frontend Components
**PromptList Component** (`client/src/components/prompts/PromptList.tsx`):
- Renders list of prompts with search
- Handles selection and deletion
- **Missing:** Drag-and-drop handlers

**FolderTree Component** (`client/src/components/folders/FolderTree.tsx`):
- Renders hierarchical folder structure
- Supports expand/collapse, selection
- **Missing:** Drop zone handlers

#### Technology Stack
- React 18.2.0 with TypeScript
- No existing drag-and-drop library
- Styling: Tailwind CSS with Radix UI primitives

### Gap Analysis

| Required Capability | Current Status | Gap |
|-------------------|---------------|-----|
| Drag-and-drop library | ❌ Not present | Need to add @dnd-kit/core |
| Draggable prompts | ❌ Not implemented | Add draggable behavior |
| Droppable folders | ❌ Not implemented | Add droppable behavior |
| Visual feedback | ❌ Not implemented | Custom overlay components |
| Move API integration | ✅ Backend ready | Frontend integration needed |
| Optimistic updates | ⚠️ Partial (React Query) | Configure for DnD |

## Feature Requirements

### Functional Requirements

#### FR-1: Prompt Dragging
- **FR-1.1:** Users can click and hold on a prompt item to initiate drag
- **FR-1.2:** Drag preview shows prompt title and icon
- **FR-1.3:** Original prompt remains visible with reduced opacity during drag
- **FR-1.4:** Cursor changes to indicate draggable item

#### FR-2: Folder Drop Zones
- **FR-2.1:** All folders in the tree are valid drop targets
- **FR-2.2:** "All Prompts" (root level) is a valid drop target (sets `folderId` to `null`)
- **FR-2.3:** Folders visually indicate when they are valid drop targets
- **FR-2.4:** Hovering over a collapsed folder for 1 second auto-expands it

#### FR-3: Visual Feedback
- **FR-3.1:** Drag overlay shows prompt being moved
- **FR-3.2:** Valid drop targets highlight with border/background change
- **FR-3.3:** Invalid drop targets show disabled cursor
- **FR-3.4:** Drop target indicator (line or highlight) shows where item will be placed

#### FR-4: Move Operation
- **FR-4.1:** Dropping on a folder triggers API call to move prompt
- **FR-4.2:** Optimistic update immediately reflects the change
- **FR-4.3:** If API fails, revert to original state with error message
- **FR-4.4:** Success confirmation via toast notification

#### FR-5: Constraints & Validation
- **FR-5.1:** Cannot drag while editing a prompt
- **FR-5.2:** Cannot drop a prompt onto itself (N/A for prompts)
- **FR-5.3:** Moving to the same folder has no effect (no API call)
- **FR-5.4:** Multi-select not supported in v1 (future enhancement)

### Non-Functional Requirements

#### NFR-1: Performance
- Drag operations start within 100ms of user interaction
- No UI lag during drag operations (60 FPS)
- Move API calls complete within 500ms (with loading state)

#### NFR-2: Accessibility
- All drag-and-drop operations have keyboard alternatives
- Screen reader announces drag start, drop targets, and completion
- Focus management maintains context during operations

#### NFR-3: Browser Support
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

#### NFR-4: Mobile Support
- Touch-enabled drag-and-drop for tablets
- Alternative UI for mobile phones (context menu move option)

## Technical Design

### Library Selection: @dnd-kit

#### Rationale
We chose **@dnd-kit** over alternatives (react-dnd, react-beautiful-dnd) because:

**Advantages:**
- ✅ Modern, actively maintained (2025)
- ✅ Lightweight (~10kb core)
- ✅ Built-in accessibility (keyboard, ARIA, screen reader)
- ✅ Excellent TypeScript support
- ✅ No dependencies
- ✅ Flexible and customizable
- ✅ Touch device support
- ✅ Virtual list compatible

**Trade-offs:**
- ⚠️ Cannot drag to desktop or between browser windows (uses Pointer API, not HTML5 DnD)
- ⚠️ More low-level (requires more setup than react-beautiful-dnd)

**Rejected Alternatives:**
- `react-dnd`: More complex, heavier, uses HTML5 DnD API
- `react-beautiful-dnd`: No longer actively maintained, limited customization
- Native HTML5 DnD: Poor mobile support, complex API, less React-friendly

### Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    DndContext (Root)                    │
│  - Collision detection: pointerWithin                   │
│  - Sensors: Mouse, Touch, Keyboard                      │
│  - Handles: onDragStart, onDragOver, onDragEnd         │
└─────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┴───────────────────┐
        │                                       │
┌───────▼──────────┐                  ┌────────▼─────────┐
│  Draggable Area  │                  │  Droppable Area  │
│  (PromptList)    │                  │  (FolderTree)    │
├──────────────────┤                  ├──────────────────┤
│ useDraggable()   │                  │ useDroppable()   │
│ - promptId       │                  │ - folderId       │
│ - promptData     │                  │ - isOver state   │
└──────────────────┘                  └──────────────────┘
        │                                       │
        └───────────────┬───────────────────────┘
                        │
                ┌───────▼───────┐
                │  DragOverlay  │
                │  (Preview)    │
                └───────────────┘
```

### Component Structure

#### 1. DnD Context Provider
```typescript
// App.tsx or Layout.tsx
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'

export function Layout() {
  const [activePromptId, setActivePromptId] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  const handleDragStart = (event: DragStartEvent) => {
    setActivePromptId(event.active.id as string)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (!over) {
      setActivePromptId(null)
      return
    }

    const promptId = active.id as string
    const targetFolderId = over.id === 'root' ? null : (over.id as string)

    await movePrompt(promptId, targetFolderId)
    setActivePromptId(null)
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {/* App content */}
      <DragOverlay>
        {activePromptId ? <PromptDragPreview promptId={activePromptId} /> : null}
      </DragOverlay>
    </DndContext>
  )
}
```

#### 2. Draggable Prompt Items
```typescript
// PromptList.tsx
import { useDraggable } from '@dnd-kit/core'

interface DraggablePromptItemProps {
  prompt: Prompt
  isSelected: boolean
  onSelect: () => void
  onDelete: () => void
}

function DraggablePromptItem({ prompt, isSelected, onSelect, onDelete }: DraggablePromptItemProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: prompt.id,
    data: { type: 'prompt', prompt }
  })

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        "p-4 cursor-pointer hover:bg-muted/50",
        isSelected && "bg-muted border-l-4 border-l-blue-500",
        isDragging && "opacity-50"
      )}
      onClick={onSelect}
    >
      {/* Prompt content */}
    </div>
  )
}
```

#### 3. Droppable Folders
```typescript
// FolderTree.tsx
import { useDroppable } from '@dnd-kit/core'

function DroppableFolderNode({ folder, level }: DroppableFolderNodeProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: folder.id,
    data: { type: 'folder', folder }
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex items-center gap-1 px-2 py-1.5 rounded cursor-pointer",
        isOver && "bg-blue-100 border-2 border-blue-500"
      )}
    >
      {/* Folder content */}
    </div>
  )
}

// Special "All Prompts" root droppable
function AllPromptsDropZone() {
  const { setNodeRef, isOver } = useDroppable({
    id: 'root',
    data: { type: 'root' }
  })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex items-center gap-1 px-2 py-1.5 rounded",
        isOver && "bg-blue-100 border-2 border-blue-500"
      )}
    >
      📚 All Prompts
    </div>
  )
}
```

#### 4. Drag Overlay (Preview)
```typescript
// PromptDragPreview.tsx
interface PromptDragPreviewProps {
  promptId: string
}

export function PromptDragPreview({ promptId }: PromptDragPreviewProps) {
  const { data: prompt } = usePrompt(promptId)

  if (!prompt) return null

  return (
    <div className="bg-white shadow-lg rounded-md p-3 border-2 border-blue-500 max-w-xs">
      <div className="flex items-center gap-2">
        <span>📄</span>
        <span className="font-medium text-sm truncate">{prompt.title}</span>
      </div>
    </div>
  )
}
```

### API Integration

#### Move Prompt Hook
```typescript
// hooks/usePromptMutations.ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { movePrompt as movePromptApi } from '@/api/prompts'

export function useMovePrompt() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ promptId, folderId }: { promptId: string, folderId: string | null }) =>
      movePromptApi(promptId, folderId),

    onMutate: async ({ promptId, folderId }) => {
      // Cancel outgoing queries
      await queryClient.cancelQueries({ queryKey: ['prompts'] })

      // Snapshot previous state
      const previousPrompts = queryClient.getQueryData(['prompts'])

      // Optimistically update
      queryClient.setQueryData(['prompts'], (old: Prompt[]) =>
        old.map(p => p.id === promptId ? { ...p, folder_id: folderId } : p)
      )

      return { previousPrompts }
    },

    onError: (err, variables, context) => {
      // Revert optimistic update
      if (context?.previousPrompts) {
        queryClient.setQueryData(['prompts'], context.previousPrompts)
      }
      toast.error('Failed to move prompt')
    },

    onSuccess: (data, { promptId }) => {
      toast.success('Prompt moved successfully')

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['prompts'] })
      queryClient.invalidateQueries({ queryKey: ['folders'] })
    }
  })
}
```

### State Management

#### Drag State
```typescript
interface DragState {
  activePromptId: string | null
  isOverFolderId: string | null
}

// Managed in DndContext at root level
```

#### Prompt/Folder State
- Already managed by React Query
- Optimistic updates for immediate feedback
- Automatic rollback on error

### Visual Design

#### Drag States

**Idle State:**
- Prompt items have subtle hover effect
- Cursor: `cursor-pointer`

**Drag Start:**
- Dragged item opacity: 50%
- Drag overlay appears with full opacity
- Cursor: `cursor-grabbing`

**Drag Over Valid Target:**
- Folder background: `bg-blue-100`
- Folder border: `border-2 border-blue-500`
- Cursor: `cursor-move`

**Drag Over Invalid Target:**
- No highlighting
- Cursor: `cursor-not-allowed`

**Drop Success:**
- Brief success animation (green flash)
- Toast notification
- Prompt disappears from source, appears in target

**Drop Failure:**
- Revert animation (item snaps back)
- Error toast
- Red flash on original position

#### Visual Feedback Components

```typescript
// DragIndicator.tsx - Shows where item will drop
export function DragIndicator({ isVisible }: { isVisible: boolean }) {
  if (!isVisible) return null

  return (
    <div className="h-0.5 bg-blue-500 w-full animate-pulse" />
  )
}

// DropZoneHighlight.tsx - Highlights valid drop targets
export function DropZoneHighlight({ isActive }: { isActive: boolean }) {
  return (
    <div className={cn(
      "absolute inset-0 pointer-events-none rounded transition-all",
      isActive && "bg-blue-100/50 ring-2 ring-blue-500 ring-inset"
    )} />
  )
}
```

## Implementation Plan

### Phase 1: Setup & Infrastructure (2-3 hours)

**Tasks:**
1. Install @dnd-kit packages
   ```bash
   npm install @dnd-kit/core @dnd-kit/utilities
   ```

2. Create DnD context wrapper component
   - Location: `client/src/components/dnd/DndProvider.tsx`
   - Configure sensors (mouse, touch, keyboard)
   - Set up collision detection

3. Create drag overlay component
   - Location: `client/src/components/dnd/PromptDragOverlay.tsx`
   - Design drag preview UI

**Deliverables:**
- DnD context integrated into app layout
- Basic drag preview component
- TypeScript types for drag/drop data

### Phase 2: Draggable Prompts (3-4 hours)

**Tasks:**
1. Add `useDraggable` to PromptList items
   - Modify `PromptList.tsx`
   - Extract `DraggablePromptItem` component
   - Add drag handle styling

2. Implement drag state visual feedback
   - Opacity changes during drag
   - Cursor changes
   - Disabled state during edit mode

3. Pass prompt data in drag event
   - Include: `id`, `title`, `folder_id`, `tags`

**Deliverables:**
- Prompt items are draggable
- Visual feedback during drag
- Drag data properly structured

### Phase 3: Droppable Folders (3-4 hours)

**Tasks:**
1. Add `useDroppable` to FolderTree nodes
   - Modify `FolderTree.tsx`
   - Extract `DroppableFolderNode` component
   - Add "All Prompts" root drop zone

2. Implement drop zone visual feedback
   - Highlight on hover
   - Auto-expand collapsed folders (1s delay)
   - Invalid target feedback

3. Add drop zone indicators
   - Border highlights
   - Background color changes

**Deliverables:**
- Folders are droppable targets
- Clear visual feedback for valid/invalid drops
- Root level ("All Prompts") accepts drops

### Phase 4: API Integration (2-3 hours)

**Tasks:**
1. Create `useMovePrompt` mutation hook
   - Location: `client/src/hooks/usePromptMutations.ts`
   - Implement optimistic updates
   - Error handling with rollback

2. Connect `onDragEnd` to API
   - Extract folder ID from drop target
   - Call move API
   - Handle loading/success/error states

3. Implement toast notifications
   - Success: "Prompt moved to {folder name}"
   - Error: "Failed to move prompt. {reason}"

**Deliverables:**
- Working move functionality
- Optimistic UI updates
- Error handling with rollback

### Phase 5: Accessibility (2-3 hours)

**Tasks:**
1. Add keyboard support
   - Arrow keys to select
   - Space/Enter to pick up
   - Arrow keys to navigate
   - Space/Enter to drop
   - Escape to cancel

2. Add ARIA attributes
   - `aria-grabbed` on draggable items
   - `aria-dropeffect` on drop zones
   - Live region announcements

3. Add screen reader instructions
   - Announcement on drag start
   - Announce valid drop targets
   - Confirm on drop

**Deliverables:**
- Full keyboard navigation
- Screen reader support
- WCAG 2.1 AA compliance

### Phase 6: Testing (4-5 hours)

**Tasks:**
1. Unit tests for hooks
2. Integration tests for drag-drop flow
3. E2E tests with Playwright
4. Accessibility testing
5. Cross-browser testing

**Deliverables:**
- 90%+ test coverage
- All E2E scenarios pass
- Accessibility audit pass

### Phase 7: Polish & Documentation (2 hours)

**Tasks:**
1. Performance optimization
2. Animation tuning
3. User documentation
4. Code documentation

**Deliverables:**
- Smooth 60 FPS performance
- Updated user guide
- API documentation

**Total Estimated Time: 18-24 hours (2-3 days)**

## User Experience Design

### User Flow

```
1. User hovers over prompt
   ↓
2. Cursor changes to indicate draggable
   ↓
3. User clicks and starts dragging
   ↓
4. Drag overlay appears showing prompt
   ↓
5. Original prompt fades (50% opacity)
   ↓
6. User drags over folder tree
   ↓
7. Valid folders highlight as cursor passes
   ↓
8. User hovers over target folder
   ↓
9. Folder highlights with blue border
   ↓
10. User releases mouse
    ↓
11. Prompt moves to folder (optimistic update)
    ↓
12. Toast notification confirms success
    ↓
13. Folder tree updates prompt counts
```

### Edge Cases & Handling

| Scenario | Expected Behavior |
|---------|------------------|
| Drag and release outside drop zones | Prompt snaps back to original position |
| Drag to same folder | No action, prompt stays in place |
| API call fails | Revert to original position + error toast |
| Dragging while editing | Drag disabled, edit mode indicator shown |
| Quick click (not drag) | Select prompt (existing behavior) |
| Drag over collapsed folder | Auto-expand after 1 second |
| Network offline | Immediate error + retry option |
| Multiple rapid moves | Queue/debounce operations |

### Keyboard Alternative

For accessibility and power users:

**Context Menu Approach:**
1. Select prompt (click or keyboard)
2. Right-click or press `Shift+F10`
3. Choose "Move to..." option
4. Modal opens with folder tree
5. Select destination folder
6. Press Enter to confirm

**Keyboard Shortcuts:**
- `Cmd/Ctrl + X`: Cut prompt
- Navigate to folder
- `Cmd/Ctrl + V`: Move prompt to folder

## Testing Strategy

### Unit Tests

```typescript
// DraggablePromptItem.test.tsx
describe('DraggablePromptItem', () => {
  it('renders prompt content', () => {})
  it('applies draggable attributes', () => {})
  it('shows reduced opacity when dragging', () => {})
  it('disables drag during edit mode', () => {})
})

// DroppableFolderNode.test.tsx
describe('DroppableFolderNode', () => {
  it('renders folder content', () => {})
  it('applies droppable attributes', () => {})
  it('highlights when drag is over', () => {})
  it('expands after hover delay', () => {})
})

// useMovePrompt.test.tsx
describe('useMovePrompt', () => {
  it('calls API with correct parameters', () => {})
  it('performs optimistic update', () => {})
  it('reverts on error', () => {})
  it('shows success toast', () => {})
})
```

### Integration Tests

```typescript
// DragAndDrop.integration.test.tsx
describe('Drag and Drop Integration', () => {
  it('moves prompt to folder via drag and drop', async () => {
    // Render app
    // Find prompt
    // Drag to folder
    // Verify API call
    // Verify UI update
  })

  it('handles API error gracefully', async () => {
    // Mock API failure
    // Perform drag/drop
    // Verify rollback
    // Verify error message
  })
})
```

### E2E Tests (Playwright)

```typescript
// drag-and-drop.spec.ts
test.describe('Drag and Drop', () => {
  test('move prompt to different folder', async ({ page }) => {
    await page.goto('http://localhost:5173')

    // Find prompt
    const prompt = page.locator('[data-testid="prompt-item"]').first()

    // Find target folder
    const folder = page.locator('[data-testid="folder-node"]').first()

    // Drag and drop
    await prompt.dragTo(folder)

    // Verify move
    await expect(page.locator('text=Prompt moved successfully')).toBeVisible()

    // Verify prompt is in new folder
    await folder.click()
    await expect(prompt).toBeVisible()
  })

  test('keyboard alternative works', async ({ page }) => {
    // Select prompt
    // Open context menu
    // Choose "Move to"
    // Select folder
    // Verify move
  })
})
```

### Accessibility Tests

```typescript
// accessibility.test.tsx
describe('Accessibility', () => {
  it('has correct ARIA attributes', () => {})
  it('keyboard navigation works', () => {})
  it('screen reader announcements work', () => {})
  it('focus management is correct', () => {})
  it('passes axe-core audit', () => {})
})
```

### Manual Test Checklist

- [ ] Drag prompt to folder - success
- [ ] Drag prompt to root - success
- [ ] Drag prompt to same folder - no change
- [ ] Drag prompt and release outside - snap back
- [ ] Drag during edit mode - disabled
- [ ] Auto-expand collapsed folders
- [ ] Keyboard shortcuts work
- [ ] Touch devices work (tablet)
- [ ] Error handling works (network offline)
- [ ] Optimistic updates work
- [ ] Rollback on error works
- [ ] Toast notifications appear
- [ ] Screen reader announces correctly
- [ ] Cross-browser compatibility
- [ ] Performance (60 FPS, no lag)

## Performance Considerations

### Optimization Strategies

1. **Lazy Loading:**
   - Only render visible folders in tree (virtual scrolling if needed)
   - Load prompt details on demand

2. **Memoization:**
   ```typescript
   const DraggablePromptItem = React.memo(({ prompt }) => {
     // Component implementation
   }, (prev, next) => prev.prompt.id === next.prompt.id)
   ```

3. **Debouncing:**
   - Debounce auto-expand folder logic (1s delay)
   - Throttle drag over events

4. **Optimistic Updates:**
   - Update UI immediately
   - Rollback only if API fails
   - Reduces perceived latency

5. **Efficient Re-renders:**
   - Use React Query for caching
   - Minimize context re-renders
   - Use `useDraggable`/`useDroppable` selectively

### Performance Targets

| Metric | Target | Critical |
|--------|--------|----------|
| Time to Drag (TTD) | < 100ms | < 200ms |
| Frame Rate | 60 FPS | 30 FPS |
| API Call | < 500ms | < 1000ms |
| UI Rollback | < 100ms | < 200ms |

## Accessibility Requirements

### WCAG 2.1 Compliance

#### Level A (Required)
- ✅ Keyboard navigation for all drag/drop operations
- ✅ Alternative text for all interactive elements
- ✅ Focus indicators visible
- ✅ No keyboard traps

#### Level AA (Target)
- ✅ Contrast ratio ≥ 4.5:1 for text
- ✅ Focus indicators ≥ 3:1 contrast
- ✅ Multiple ways to accomplish tasks (drag OR context menu)
- ✅ Headings and labels descriptive

### Keyboard Support

| Key | Action |
|-----|--------|
| `Tab` | Navigate between prompts/folders |
| `Space` | Select/Pick up item |
| `Enter` | Activate/Drop item |
| `Arrow Keys` | Navigate while holding item |
| `Escape` | Cancel drag operation |
| `Shift + F10` | Open context menu |

### Screen Reader Announcements

```typescript
const announcements = {
  dragStart: "Picked up prompt: {title}. Use arrow keys to navigate. Press Enter to drop, Escape to cancel.",
  dragOver: "Over folder: {folderName}. Press Enter to move here.",
  dragCancel: "Drag cancelled. Prompt returned to original position.",
  dropSuccess: "Prompt moved to {folderName}.",
  dropError: "Move failed. {errorMessage}"
}
```

### ARIA Attributes

```typescript
<div
  role="button"
  aria-grabbed={isDragging}
  aria-label={`Move ${prompt.title} to a different folder`}
  tabIndex={0}
>
  {/* Prompt content */}
</div>

<div
  role="option"
  aria-dropeffect="move"
  aria-label={`Drop zone: ${folder.name}`}
>
  {/* Folder content */}
</div>

<div role="status" aria-live="polite" className="sr-only">
  {announcement}
</div>
```

## Risk Assessment

### Technical Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| @dnd-kit bugs | Low | Medium | Extensive testing, fallback to context menu |
| Performance issues with large lists | Medium | Medium | Virtual scrolling, pagination |
| API failures during move | Medium | Medium | Optimistic updates + rollback |
| Browser compatibility | Low | High | Polyfills, fallback UI |
| Accessibility gaps | Medium | High | Comprehensive testing, WCAG audit |

### UX Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Accidental moves | Medium | Medium | Confirmation for moves, undo feature |
| Confusing for new users | Low | Medium | Onboarding tooltip, help documentation |
| Mobile usability issues | Medium | High | Touch-optimized UI, gesture support |
| Discoverability | Medium | Low | Visual affordances, hover states |

### Mitigation Strategies

1. **Extensive Testing:**
   - Unit, integration, E2E tests
   - Manual testing on multiple devices/browsers
   - User acceptance testing (UAT)

2. **Feature Flags:**
   - Roll out to subset of users first
   - Easy rollback if issues arise

3. **Monitoring:**
   - Track drag/drop success rates
   - Monitor API error rates
   - Collect user feedback

4. **Fallback Options:**
   - Context menu always available
   - Keyboard shortcuts as alternative
   - Classic move dialog as last resort

5. **Documentation:**
   - User guide with GIFs/videos
   - Tooltips on first use
   - Help icon with instructions

## Success Metrics

### Quantitative Metrics

| Metric | Target | Excellent |
|--------|--------|-----------|
| Feature adoption rate | > 50% within 1 week | > 80% |
| Drag success rate | > 95% | > 99% |
| Average time to move prompt | < 3 seconds | < 2 seconds |
| Error rate | < 1% | < 0.1% |
| Accessibility compliance | WCAG AA | WCAG AAA |

### Qualitative Metrics

- User satisfaction survey: > 4/5 stars
- Positive feedback mentions: > 70%
- Support ticket reduction: > 30%
- Feature discoverability: > 80% find without help

## Appendix

### Dependencies

```json
{
  "dependencies": {
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/utilities": "^3.2.2"
  }
}
```

### File Structure

```
client/src/
├── components/
│   ├── dnd/
│   │   ├── DndProvider.tsx          (NEW)
│   │   ├── PromptDragOverlay.tsx    (NEW)
│   │   └── DragIndicator.tsx        (NEW)
│   ├── prompts/
│   │   ├── PromptList.tsx           (MODIFIED)
│   │   └── DraggablePromptItem.tsx  (NEW)
│   └── folders/
│       ├── FolderTree.tsx           (MODIFIED)
│       └── DroppableFolderNode.tsx  (NEW)
├── hooks/
│   └── usePromptMutations.ts        (MODIFIED)
└── utils/
    └── dnd-helpers.ts               (NEW)
```

### API Endpoint Reference

```http
PATCH /api/prompts/:id/move
Content-Type: application/json
Authorization: Bearer {token}

Request Body:
{
  "folderId": "target-folder-id" | null
}

Response (200):
{
  "success": true,
  "data": {
    "id": "prompt-id",
    "folderId": "target-folder-id",
    "updatedAt": "2025-09-30T10:00:00Z"
  }
}

Error (400):
{
  "success": false,
  "error": {
    "code": "INVALID_FOLDER",
    "message": "Target folder does not exist"
  }
}
```

### References

- [@dnd-kit Documentation](https://docs.dndkit.com)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [React Query Optimistic Updates](https://tanstack.com/query/latest/docs/react/guides/optimistic-updates)

---

**Document Status:** Ready for Review
**Next Steps:**
1. Review specification with team
2. Obtain approval to proceed
3. Begin Phase 1 implementation
4. Schedule UAT after Phase 6