# AI Prompt Management Library

A modern web-based tool for organizing, discovering, and managing AI prompt templates. Built with React, TypeScript, Node.js, and PostgreSQL.

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ and npm (for local development)

### Development Setup

1. **Clone and navigate to the project:**
   ```bash
   git clone <repository-url>
   cd ai-prompt-management-library
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your preferred settings
   ```

3. **Start the development environment:**
   ```bash
   npm run dev
   ```
   This will start:
   - PostgreSQL database on port 5432
   - Redis cache on port 6379
   - Backend API on port 3001
   - Frontend development server on port 3000
   - pgAdmin on port 5050 (optional, use `docker-compose --profile tools up`)

4. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - API Health Check: http://localhost:3001/health
   - pgAdmin: http://localhost:5050 (admin@promptlibrary.dev / admin)

### Development Commands

```bash
# Start all services
npm run dev

# Start in detached mode
npm run dev:detached

# Stop all services
npm run down

# View logs
npm run logs

# Reset database (removes all data)
npm run reset:db

# Run tests
npm run test

# Lint code
npm run lint

# Type check
npm run typecheck
```

## 🏗️ Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI components
│   │   ├── pages/          # Route components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── stores/         # Zustand stores
│   │   ├── api/            # API client functions
│   │   └── types/          # TypeScript type definitions
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── routes/         # API routes
│   │   ├── controllers/    # Route handlers
│   │   ├── services/       # Business logic
│   │   ├── middleware/     # Express middleware
│   │   ├── database/       # Database utilities
│   │   └── config/         # Configuration files
│   └── package.json
├── database/               # Database schemas and migrations
├── docs/                   # Technical documentation
├── tasks/                  # Project management and planning
├── decisions/              # Architecture Decision Records (ADRs)
└── docker-compose.yml      # Development environment
```

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI component library
- **Zustand** - State management
- **React Query** - Server state management
- **Monaco Editor** - Code editor
- **React Router** - Client-side routing

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **TypeScript** - Type safety
- **PostgreSQL** - Primary database
- **Redis** - Session storage and caching
- **Socket.io** - Real-time features
- **Winston** - Logging
- **JWT** - Authentication

### DevOps
- **Docker** - Containerization
- **Docker Compose** - Local development
- **ESLint** - Code linting
- **Prettier** - Code formatting

## 📊 Features (Planned)

### Core Functionality
- ✅ **Project Structure** - Complete monorepo setup
- ✅ **Database Schema** - PostgreSQL with full-text search
- ✅ **API Specification** - 50+ REST endpoints
- ✅ **Frontend Architecture** - React component system
- 🔄 **Folder Management** - Hierarchical organization
- 🔄 **Prompt Editor** - Monaco editor integration
- 🔄 **Search & Discovery** - Full-text search
- 🔄 **Tagging System** - Cross-folder categorization
- 🔄 **Real-time Features** - Auto-save and collaboration

### Advanced Features
- 🔄 **Command Palette** - Keyboard-driven workflows
- 🔄 **Import/Export** - Multiple format support
- 🔄 **Analytics** - Usage insights and statistics
- 🔄 **Collaboration** - Multi-user editing
- 🔄 **Version History** - Prompt versioning
- 🔄 **Templates** - Prompt template system

## 🧪 Development Status

This project is currently in active development. The foundation is complete with:

- ✅ Complete technical specifications
- ✅ Database schema and API design
- ✅ Development environment setup
- ✅ Basic project structure
- 🔄 Feature implementation in progress

## 📚 Documentation

- [Technical Architecture](./docs/technical-architecture-specification.md)
- [Database Schema](./docs/database-schema-specification.md)
- [API Specification](./docs/api-specification.md)
- [Frontend Architecture](./docs/frontend-component-architecture-specification.md)
- [Architecture Decision Records](./decisions/)

## 🤝 Contributing

1. Follow the established code style and conventions
2. Write tests for new features
3. Update documentation as needed
4. Create ADRs for significant architectural decisions

## 📄 License

MIT License - see LICENSE file for details.