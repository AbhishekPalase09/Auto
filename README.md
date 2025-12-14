# Collaborative Agentic Platform

A proof-of-concept multi-agent orchestration platform that automates end-to-end full-stack feature development from Azure DevOps (ADO) user stories.

## Overview

This platform orchestrates multiple specialized AI agents to transform plain-text user stories into deployable, well-tested features with minimal human input.

### Specialized Agents

1. **Coordinator Agent** - Parses user stories and creates comprehensive build plans with task dependencies
2. **Coding Agents** - Generate production-ready code:
   - Frontend Agent: React components with Tailwind CSS
   - Backend Agent: FastAPI endpoints with proper validation
   - Database Agent: MongoDB schemas and models
3. **Testing Agent** - Auto-generates and executes unit/integration tests
4. **Legacy Agent** - Analyzes existing codebases for safe integration
5. **Prompt Refinement Agent** - Continuously improves code generation prompts based on metrics

## Tech Stack

- **Backend**: FastAPI + Python 3.11
- **Frontend**: React 19 + Tailwind CSS
- **Database**: MongoDB
- **AI Integration**: OpenAI GPT-4o via Emergent LLM Key
- **Real-time**: WebSocket for live agent monitoring

## Features

✅ **ADO Integration**: Connect via API or upload work items (JSON/CSV)
✅ **Multi-Agent Orchestration**: Intelligent task distribution and dependency management
✅ **Parallel Execution**: Safe concurrent task processing where applicable
✅ **Full-Stack Generation**: Complete React + FastAPI + MongoDB artifacts
✅ **Automated Testing**: Test generation and execution with pass/fail reporting
✅ **Real-time Monitoring**: Live agent logs and task status via WebSocket
✅ **Legacy Analysis**: Propose integration strategies for existing code
✅ **Prompt Optimization**: Track and improve prompt effectiveness over time

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- MongoDB running on localhost:27017
- Emergent LLM Key (provided in environment)

### Running the Application

Services are managed by supervisor and run automatically:

```bash
# Check status
sudo supervisorctl status

# Restart if needed
sudo supervisorctl restart backend frontend
```

Access the application:
- Frontend: https://collab-ai-dev.preview.emergentagent.com
- API: https://collab-ai-dev.preview.emergentagent.com/api

## Usage Guide

### 1. Create a Project

Navigate to the **Projects** page and create a new project:
- Enter project name and description
- Choose ADO connection type (File Upload or API)

### 2. Upload Work Items

On the project detail page:
- Click "Upload JSON/CSV"
- Select your ADO work items file (see sample format below)
- Work items will be parsed and displayed

### 3. Process Work Items

- Click "Process" on any work item
- The Coordinator agent analyzes the user story
- Specialized agents generate code in parallel
- Testing agent validates generated code
- Monitor progress in the Orchestrator page

### 4. Monitor Agent Activity

Visit the **Orchestrator** page to see:
- Live agent logs with real-time updates
- Task execution status and results
- Agent workflow visualization

## Sample Work Items Format

### JSON Format

```json
[
  {
    "id": "ADO-001",
    "title": "As a user, I want a login button so that I can authenticate",
    "description": "Detailed description of the feature",
    "type": "user_story",
    "acceptanceCriteria": [
      "Criterion 1",
      "Criterion 2"
    ]
  }
]
```

A sample file is provided at `/app/sample_work_items.json`

## API Endpoints

### Projects
- `GET /api/projects` - List all projects
- `POST /api/projects` - Create new project
- `GET /api/projects/{id}` - Get project details

### Work Items
- `POST /api/projects/{id}/work-items/upload` - Upload work items file
- `GET /api/projects/{id}/work-items` - List work items
- `POST /api/work-items/{id}/process` - Start processing

### Monitoring
- `GET /api/logs` - Get agent logs
- `GET /api/work-items/{id}/tasks` - Get tasks for work item
- `GET /api/test-results/{task_id}` - Get test results
- `GET /api/stats` - Get platform statistics
- `WS /api/ws` - WebSocket for real-time updates

## Architecture

### Agent Communication Flow

```
User Story → Coordinator Agent
              ↓
         Build Plan Created
              ↓
    ┌─────────┴─────────┐
    ↓         ↓         ↓
Frontend   Backend   Database
  Agent     Agent      Agent
    ↓         ↓         ↓
    └─────────┬─────────┘
              ↓
        Testing Agent
              ↓
         Test Results
```

## Demo Workflow

1. ✅ Create project "E-commerce Platform"
2. ✅ Upload sample work items (login, user profile, database schema)
3. ✅ Process "Login Feature" user story
4. ✅ Coordinator creates build plan with 4 tasks
5. ✅ Coding agents generate React component, API endpoint, DB model
6. ✅ Testing agent generates tests (5/5 passed)
7. ✅ View generated code and test results
8. ✅ Monitor real-time agent logs

## Troubleshooting

### Backend Not Starting
```bash
tail -n 50 /var/log/supervisor/backend.err.log
sudo supervisorctl restart backend
```

### WebSocket Connection Issues
- Check browser console for errors
- Verify CORS configuration
- Ensure backend is running on 8001
