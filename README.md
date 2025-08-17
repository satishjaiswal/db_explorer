# PostgreSQL Data Explorer

A modern, full-stack web application for exploring and managing PostgreSQL databases with AI-powered natural language query capabilities. Built with FastAPI backend and React frontend, designed as containerized microservices.

## 🚀 Features

### Core Database Management
- **Database Operations**: Create, view, and delete PostgreSQL databases
- **Table Management**: Browse, create, and delete tables with schema visualization
- **Data Exploration**: Paginated data viewing with configurable page sizes (50-1000 rows)
- **SQL Query Runner**: Execute custom SQL queries with syntax highlighting and history

### 🤖 AI-Powered Query Generation
- **Natural Language to SQL**: Convert plain English questions into SQL queries
- **Multiple LLM Support**: Integration with Ollama for local AI models
- **Smart Schema Context**: AI automatically understands your database structure
- **Model Management**: Built-in interface to install and manage AI models
- **Query Validation**: Generated SQL is validated before execution

### Advanced Features
- **Real-time Schema Inspection**: Detailed table schema with constraints and relationships
- **Query History**: Track and reuse previous queries (both manual and AI-generated)
- **Sample Queries**: Pre-built queries for common database operations
- **Error Handling**: Comprehensive error messages and validation

## 🏗️ Architecture

### Backend (FastAPI)
- **Async PostgreSQL Operations**: High-performance database operations using asyncpg
- **Connection Pooling**: Efficient database connection management
- **RESTful API**: Clean, documented API endpoints with OpenAPI/Swagger
- **AI Integration**: Ollama integration for local LLM inference
- **CORS Support**: Configurable cross-origin resource sharing

### Frontend (React)
- **Modern React 18**: Hooks-based architecture with functional components
- **Responsive Design**: Clean, mobile-friendly interface
- **Real-time Updates**: Dynamic data loading and state management
- **Component Architecture**: Modular, reusable React components

### Infrastructure
- **Docker Containerization**: Both services containerized for easy deployment
- **Docker Compose**: Multi-service orchestration with development and production profiles
- **Nginx**: Production-ready web server for frontend
- **Environment Configuration**: Flexible configuration via environment variables

## 🛠️ Technology Stack

**Backend**
- FastAPI (Python web framework)
- asyncpg (PostgreSQL adapter)
- Pydantic (data validation)
- Uvicorn (ASGI server)
- httpx (HTTP client for Ollama)

**Frontend**
- React 18
- React Router (client-side routing)
- Axios (HTTP client)
- Custom CSS (responsive design)

**Infrastructure**
- Docker & Docker Compose
- Nginx (production)
- PostgreSQL (database)

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose
- PostgreSQL database (existing or new)

### Development Setup

1. **Clone and start the application**
   ```bash
   git clone <repository-url>
   cd db_explorer
   
   # Start development environment
   docker-compose --profile dev up -d
   ```

2. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### Production Deployment

```bash
# Build and start production services
docker-compose --profile prod up -d

# Access at http://localhost (frontend) and http://localhost:8000 (API)
```

## 🤖 AI Setup (Optional)

### Install Ollama
```bash
# macOS
brew install ollama

# Linux
curl -fsSL https://ollama.ai/install.sh | sh

# Windows: Download from https://ollama.ai
```

### Install Recommended Models
```bash
# SQL-specialized model (recommended)
ollama pull sqlcoder:7b

# General coding model
ollama pull qwen2.5-coder:7b

# Fast, efficient model
ollama pull gemma2:9b
```

### Using AI Features
1. Navigate to any database
2. Click "🤖 Ask AI"
3. Ask questions like:
   - "Show me all tables with their row counts"
   - "Find users who registered last month"
   - "What are the foreign key relationships?"

## ⚙️ Configuration

### Environment Variables

**Backend** (`backend/.env`)
```env
# PostgreSQL Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=postgres

# API Configuration
API_HOST=0.0.0.0
API_PORT=8000
CORS_ORIGINS=http://localhost:3000

# Ollama Configuration (optional)
OLLAMA_BASE_URL=http://localhost:11434
```

**Frontend** (`frontend/.env`)
```env
REACT_APP_API_BASE_URL=http://localhost:8000
```

## 📁 Project Structure

```
db_explorer/
├── backend/                    # FastAPI backend
│   ├── app/
│   │   ├── main.py            # Application entry point
│   │   ├── config.py          # Configuration management
│   │   ├── database.py        # Database operations
│   │   ├── llm_service.py     # AI/LLM integration
│   │   ├── models/            # Pydantic data models
│   │   │   ├── database_models.py
│   │   │   ├── llm_models.py
│   │   │   ├── query_models.py
│   │   │   └── table_models.py
│   │   └── routers/           # API route handlers
│   │       ├── databases.py
│   │       ├── llm.py
│   │       ├── queries.py
│   │       └── tables.py
│   ├── requirements.txt       # Python dependencies
│   └── Dockerfile            # Backend container
├── frontend/                  # React frontend
│   ├── src/
│   │   ├── components/        # React components
│   │   │   ├── AIQueryInterface.js
│   │   │   ├── DatabaseExplorer.js
│   │   │   ├── DataViewer.js
│   │   │   ├── ModelManager.js
│   │   │   ├── QueryRunner.js
│   │   │   ├── SchemaViewer.js
│   │   │   └── TableExplorer.js
│   │   ├── services/
│   │   │   └── api.js         # API client
│   │   ├── styles/
│   │   │   └── App.css        # Application styles
│   │   ├── App.js             # Main application
│   │   └── index.js           # React entry point
│   ├── package.json           # Node.js dependencies
│   └── Dockerfile            # Frontend container
├── docker-compose.yml         # Multi-service orchestration
├── .gitignore                # Git ignore rules
└── README.md                 # This file
```

## 🔌 API Endpoints

### Database Operations
- `GET /api/v1/databases` - List all databases
- `POST /api/v1/databases` - Create database
- `DELETE /api/v1/databases/{name}` - Delete database

### Table Operations
- `GET /api/v1/databases/{db}/tables` - List tables
- `POST /api/v1/databases/{db}/tables` - Create table
- `DELETE /api/v1/databases/{db}/tables/{table}` - Delete table
- `GET /api/v1/databases/{db}/tables/{table}/schema` - Get schema
- `GET /api/v1/databases/{db}/tables/{table}/data` - Get data (paginated)

### Query Operations
- `POST /api/v1/databases/{db}/query` - Execute SQL query

### AI/LLM Operations
- `GET /api/v1/llm/models` - List available models
- `POST /api/v1/llm/models/{model}/install` - Install model
- `POST /api/v1/llm/query` - Generate SQL from natural language

## 🔧 Development

### Adding New Features

**Backend**: Add models in `models/`, routes in `routers/`, and update `main.py`

**Frontend**: Create components in `components/`, update API client in `services/api.js`

### Running Tests
```bash
# Backend tests
cd backend
python test_setup.py

# Frontend tests
cd frontend
npm test
```

## 🛡️ Security Features

- **SQL Injection Protection**: Parameterized queries and input validation
- **CORS Configuration**: Configurable allowed origins
- **Input Validation**: Pydantic models validate all API inputs
- **Error Sanitization**: Safe error messages prevent information leakage
- **AI Query Validation**: Generated SQL is validated before execution

## 🚨 Troubleshooting

### Common Issues

**Database Connection Failed**
- Ensure PostgreSQL is running
- Check connection credentials in `.env` files
- Verify network connectivity

**CORS Errors**
- Update `CORS_ORIGINS` in backend `.env`
- Ensure frontend URL is included

**AI Features Not Working**
- Install Ollama: https://ollama.ai
- Pull a model: `ollama pull sqlcoder:7b`
- Check Ollama is running: `ollama list`

### Health Checks
- Backend: http://localhost:8000/api/v1/health
- Frontend: Check browser console for errors

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

---

**Built with ❤️ using FastAPI, React, and modern web technologies**
