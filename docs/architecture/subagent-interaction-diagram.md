# AI Prompt Management Library - Subagent Interaction Architecture

This diagram shows the Claude Code subagent architecture, their interactions, and the documents they work with during development.

## Architecture Overview

```mermaid
graph TB
    %% Define styles
    classDef initialAgent fill:#4A90E2,stroke:#2E5C8A,stroke-width:3px,color:#fff
    classDef retroAgent fill:#50C878,stroke:#2E7D4E,stroke-width:3px,color:#fff
    classDef planningDoc fill:#FFE5B4,stroke:#D4A574,stroke-width:2px
    classDef apiDoc fill:#E6F3FF,stroke:#7CB9E8,stroke-width:2px
    classDef dbDoc fill:#FFE4E1,stroke:#FF6B6B,stroke-width:2px
    classDef frontendDoc fill:#E8F5E9,stroke:#66BB6A,stroke-width:2px
    classDef testDoc fill:#F3E5F5,stroke:#9C27B0,stroke-width:2px
    classDef guideDoc fill:#FFF3E0,stroke:#FF9800,stroke-width:2px
    classDef codeFile fill:#F5F5F5,stroke:#757575,stroke-width:2px

    %% Main Claude Code Orchestrator
    CLAUDE[Claude Code<br/>Main Agent]:::initialAgent

    %% ===== INITIAL AGENTS (Created at project start) =====
    subgraph INITIAL["🎯 Initial Agents (Project Foundation)"]
        PA[Project Architect<br/>Agent]:::initialAgent
        DM[Data Manager<br/>Agent]:::initialAgent
        UIB[UI Builder<br/>Agent]:::initialAgent
        DOC[Documentation<br/>Writer Agent]:::initialAgent
    end

    %% ===== RETROSPECTIVE AGENTS (Created after backend integration) =====
    subgraph RETRO["🔄 Retrospective Agents (Post-Integration)"]
        QA[QA Testing<br/>Engineer Agent]:::retroAgent
        SE[Search Engine<br/>Architect Agent]:::retroAgent
        DEVOPS[DevOps<br/>Engineer Agent]:::retroAgent
    end

    %% ===== PLANNING DOCUMENTS =====
    subgraph PLANNING["📋 Planning & Architecture Documents"]
        IDEA[project-idea-example.md<br/>Project Vision]:::planningDoc
        TECH[technical-architecture-specification.md<br/>System Architecture]:::planningDoc
        CLAUDE_MD[CLAUDE.md<br/>Agent Instructions]:::planningDoc
    end

    %% ===== API DOCUMENTS =====
    subgraph API["🔌 API Documentation"]
        API_SPEC[api-specification.md<br/>REST API Endpoints]:::apiDoc
        API_EX[api-examples.md<br/>Request/Response Examples]:::apiDoc
        AUTH[authentication-flows.md<br/>Auth Patterns]:::apiDoc
        OPENAPI[openapi-specification.yaml<br/>OpenAPI 3.0 Spec]:::apiDoc
    end

    %% ===== DATABASE DOCUMENTS =====
    subgraph DATABASE["💾 Database Documentation"]
        DB_SCHEMA[database-schema-specification.md<br/>PostgreSQL Schema]:::dbDoc
    end

    %% ===== FRONTEND DOCUMENTS =====
    subgraph FRONTEND["🎨 Frontend Documentation"]
        FE_IMPL[frontend-implementation-guide.md<br/>Implementation Steps]:::frontendDoc
        COMP_ARCH[frontend-component-architecture-specification.md<br/>Component Patterns]:::frontendDoc
        COMP_HIER[component-hierarchy-diagram.md<br/>Component Tree]:::frontendDoc
        DND_SPEC[drag-and-drop-specification.md<br/>DnD Implementation]:::frontendDoc
    end

    %% ===== TESTING DOCUMENTS =====
    subgraph TESTING["🧪 Testing Documentation"]
        E2E[E2E_TEST_REPORT.md<br/>Test Results]:::testDoc
        RETRO_DOC[retro-backend-integration.md<br/>Retrospective & Lessons]:::testDoc
    end

    %% ===== GUIDES =====
    subgraph GUIDES["📚 Development Guides"]
        ERROR[error-handling-guide.md<br/>Error Patterns]:::guideDoc
        SECURITY[security-policies.md<br/>Security Guidelines]:::guideDoc
        DEV_GUIDE[DEVELOPMENT_GUIDELINES.md<br/>Git Workflow]:::guideDoc
    end

    %% ===== CODE FILES =====
    subgraph CODE["💻 Implementation Files"]
        SERVER[server/src/<br/>Backend API]:::codeFile
        CLIENT[client/src/<br/>React Frontend]:::codeFile
        DB[PostgreSQL<br/>Database]:::codeFile
    end

    %% ===== CLAUDE TO AGENTS =====
    CLAUDE -->|delegates architecture| PA
    CLAUDE -->|delegates backend| DM
    CLAUDE -->|delegates UI| UIB
    CLAUDE -->|delegates docs| DOC
    CLAUDE -->|delegates testing| QA
    CLAUDE -->|delegates search| SE
    CLAUDE -->|delegates deployment| DEVOPS

    %% ===== PROJECT ARCHITECT FLOWS =====
    PA -->|reads| IDEA
    PA -->|creates| TECH
    PA -->|creates| CLAUDE_MD
    PA -->|designs| DB_SCHEMA
    PA -->|defines| API_SPEC
    PA -->|guides| UIB
    PA -->|guides| DM

    %% ===== DATA MANAGER FLOWS =====
    DM -->|reads| DB_SCHEMA
    DM -->|reads| API_SPEC
    DM -->|implements| SERVER
    DM -->|creates| DB
    DM -->|writes| API_EX
    DM -->|documents| AUTH

    %% ===== UI BUILDER FLOWS =====
    UIB -->|reads| COMP_ARCH
    UIB -->|reads| FE_IMPL
    UIB -->|reads| API_SPEC
    UIB -->|implements| CLIENT
    UIB -->|creates| DND_SPEC
    UIB -->|documents| COMP_HIER

    %% ===== DOCUMENTATION WRITER FLOWS =====
    DOC -->|creates| API_SPEC
    DOC -->|creates| API_EX
    DOC -->|creates| FE_IMPL
    DOC -->|creates| COMP_ARCH
    DOC -->|creates| ERROR
    DOC -->|creates| SECURITY
    DOC -->|creates| OPENAPI
    DOC -->|updates all| PLANNING
    DOC -->|updates all| API
    DOC -->|updates all| FRONTEND

    %% ===== QA TESTING FLOWS (RETROSPECTIVE) =====
    QA -->|tests| CLIENT
    QA -->|tests| SERVER
    QA -->|validates| API_SPEC
    QA -->|creates| E2E
    QA -->|creates| RETRO_DOC
    QA -->|uses| CLAUDE_MD

    %% ===== SEARCH ENGINE FLOWS (RETROSPECTIVE) =====
    SE -->|reads| DB_SCHEMA
    SE -->|reads| API_SPEC
    SE -->|implements| SERVER
    SE -->|updates| CLIENT
    SE -->|documents| API_EX

    %% ===== DEVOPS FLOWS (RETROSPECTIVE) =====
    DEVOPS -->|reads| TECH
    DEVOPS -->|creates| DEV_GUIDE
    DEVOPS -->|configures| SERVER
    DEVOPS -->|configures| CLIENT
    DEVOPS -->|manages| DB

    %% ===== CROSS-AGENT COLLABORATION =====
    PA -.->|architecture guidance| DM
    PA -.->|architecture guidance| UIB
    DM -.->|API contracts| UIB
    UIB -.->|frontend needs| DM
    QA -.->|test results| UIB
    QA -.->|test results| DM
    QA -.->|insights| DOC
    SE -.->|search API| DM
    SE -.->|search UI| UIB
    DEVOPS -.->|deployment needs| DM
    DEVOPS -.->|deployment needs| UIB

    %% ===== IMPLEMENTATION OUTPUTS =====
    SERVER -->|stores data in| DB
    CLIENT -->|calls| SERVER
    CLIENT -->|queries| DB
```

## Agent Descriptions

### 🎯 Initial Agents (Project Foundation)

These agents were created at the beginning of the project to establish the foundation:

#### **Project Architect Agent**
- **Role**: High-level system design and technology selection
- **Key Documents Created**:
  - `technical-architecture-specification.md` - Overall system architecture
  - `CLAUDE.md` - Instructions for Claude Code agents
- **Key Documents Used**:
  - `project-idea-example.md` - Original project vision
- **Responsibilities**:
  - Define tech stack (React, Node.js, PostgreSQL, TypeScript)
  - Design system architecture
  - Establish development patterns
  - Guide other agents

#### **Data Manager Agent**
- **Role**: Backend API and database implementation
- **Key Documents Created**:
  - Backend API code (`server/src/`)
  - API examples and authentication flows
  - Database migrations
- **Key Documents Used**:
  - `database-schema-specification.md` - Database structure
  - `api-specification.md` - API contracts
- **Responsibilities**:
  - Implement REST API endpoints
  - Database schema implementation
  - Business logic and data validation
  - API integration layer

#### **UI Builder Agent**
- **Role**: Frontend React components and user interface
- **Key Documents Created**:
  - React components (`client/src/`)
  - `drag-and-drop-specification.md` - DnD feature spec
  - Component hierarchy documentation
- **Key Documents Used**:
  - `frontend-component-architecture-specification.md`
  - `frontend-implementation-guide.md`
  - `api-specification.md` - API integration
- **Responsibilities**:
  - React component development
  - UI/UX implementation
  - State management
  - Frontend-backend integration

#### **Documentation Writer Agent**
- **Role**: Comprehensive documentation creation
- **Key Documents Created**:
  - `api-specification.md` - 800+ lines of API docs
  - `frontend-implementation-guide.md`
  - `component-architecture-specification.md`
  - `error-handling-guide.md`
  - `security-policies.md`
  - `openapi-specification.yaml`
- **Responsibilities**:
  - Create technical documentation
  - Write API specifications
  - Document patterns and best practices
  - Maintain documentation consistency

### 🔄 Retrospective Agents (Post-Integration)

These agents were created after the backend integration retrospective to address identified needs:

#### **QA Testing Engineer Agent** ⭐ NEW
- **Role**: Comprehensive testing and quality assurance
- **Created After**: Backend integration revealed testing gaps
- **Key Documents Created**:
  - `E2E_TEST_REPORT.md` - Comprehensive test results
  - `retro-backend-integration.md` - Lessons learned
- **Key Documents Used**:
  - `CLAUDE.md` - Playwright MCP testing instructions
  - `api-specification.md` - API validation
- **Responsibilities**:
  - End-to-end testing with Playwright MCP
  - API integration validation
  - Frontend functionality testing
  - Test documentation and reporting
  - Retrospective analysis

#### **Search Engine Architect Agent** ⭐ NEW
- **Role**: Implement search functionality
- **Created After**: Search was identified as key feature
- **Key Documents Used**:
  - `database-schema-specification.md` - Database structure
  - `api-specification.md` - Search endpoints
- **Key Documents Updated**:
  - Backend search implementation
  - Frontend search UI components
  - API documentation for search endpoints
- **Responsibilities**:
  - Full-text search implementation
  - Search autocomplete
  - Real-time search results
  - Tag filtering integration

#### **DevOps Engineer Agent** ⭐ NEW
- **Role**: Development workflow and deployment
- **Created After**: Git workflow issues identified
- **Key Documents Created**:
  - `DEVELOPMENT_GUIDELINES.md` - Git workflow rules
- **Key Documents Used**:
  - `technical-architecture-specification.md`
- **Responsibilities**:
  - Docker Compose configuration
  - Development environment setup
  - Git workflow establishment
  - Port mapping and CORS configuration
  - CI/CD foundation

## Document Lifecycle

### Phase 1: Planning & Architecture (Project Architect)
```
project-idea-example.md → technical-architecture-specification.md
                        → database-schema-specification.md
                        → api-specification.md
```

### Phase 2: Implementation (Data Manager + UI Builder)
```
API Spec + DB Schema → Backend Implementation (server/src/)
Component Arch → Frontend Implementation (client/src/)
```

### Phase 3: Documentation (Documentation Writer)
```
Implementation → API Documentation
              → Frontend Guides
              → Security & Error Handling Guides
```

### Phase 4: Testing & Retrospective (QA Testing Engineer)
```
Implementation → E2E Testing
              → Test Report
              → Retrospective Document
              → Process Improvements
```

### Phase 5: Search Feature (Search Engine Architect)
```
API Spec → Search Backend Implementation
        → Search Frontend UI
        → Updated Documentation
```

### Phase 6: Workflow Standardization (DevOps Engineer)
```
Git Issues → Development Guidelines
          → Git Workflow Rules
          → Feature Branch Process
```

## Key Insights

### Agent Collaboration Patterns

1. **Sequential Flow**: Project Architect → Data Manager → UI Builder → Documentation Writer
2. **Parallel Work**: Data Manager and UI Builder can work simultaneously on backend/frontend
3. **Feedback Loop**: QA Testing Engineer provides feedback to all development agents
4. **Continuous Documentation**: Documentation Writer updates docs after each sprint

### Document Dependencies

- **API Specification** is the contract between Data Manager and UI Builder
- **Database Schema** is the foundation for Data Manager
- **Component Architecture** guides UI Builder
- **Test Reports** inform all agents about quality issues
- **Retrospectives** drive creation of new agents (QA, Search, DevOps)

### Retrospective Impact

The backend integration retrospective (`retro-backend-integration.md`) directly led to:
1. ✅ Creation of **QA Testing Engineer Agent** - for systematic testing
2. ✅ Creation of **Search Engine Architect Agent** - for search feature implementation
3. ✅ Creation of **DevOps Engineer Agent** - for workflow and deployment
4. ✅ Enhanced testing strategy with Playwright MCP
5. ✅ Git workflow standardization

## Current Architecture State

```
✅ Initial Agents: All active and operational
✅ Retrospective Agents: All created and integrated
✅ Documentation: Comprehensive and up-to-date
✅ Testing: E2E tests passing (100% pass rate)
✅ Git Workflow: Standardized with feature branches
```

---

**Legend:**
- 🔵 Blue boxes: Initial agents (project foundation)
- 🟢 Green boxes: Retrospective agents (created post-integration)
- Solid lines: Direct interaction/creation
- Dashed lines: Collaboration and guidance
- Document colors: Organized by category (Planning, API, Database, Frontend, Testing, Guides)