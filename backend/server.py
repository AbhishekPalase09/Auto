from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, WebSocket, WebSocketDisconnect
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import json
import asyncio
from agents import (
    CoordinatorAgent,
    CodingAgent,
    TestingAgent, 
    LegacyAgent,
    PromptRefinementAgent,
    AgentOrchestrator
)
import io
import csv

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()
orchestrator = AgentOrchestrator(db, manager)

# Models
class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    ado_connection_type: str  # "api" or "file"
    ado_details: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "active"  # active, completed, archived

class WorkItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    ado_id: Optional[str] = None
    title: str
    description: str
    work_item_type: str  # user_story, task, bug
    acceptance_criteria: Optional[List[str]] = None
    status: str = "pending"  # pending, in_progress, completed
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    work_item_id: str
    name: str
    description: str
    task_type: str  # frontend, backend, database, test, integration
    status: str = "pending"  # pending, in_progress, completed, failed
    dependencies: List[str] = []
    assigned_agent: Optional[str] = None
    result: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

class AgentLog(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task_id: Optional[str] = None
    agent_type: str
    message: str
    level: str = "info"  # info, warning, error
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TestResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task_id: str
    test_type: str  # unit, integration, e2e
    passed: bool
    details: Dict[str, Any]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PromptMetric(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    prompt_version: int
    prompt_text: str
    agent_type: str
    success_rate: float
    avg_quality_score: float
    iterations: int
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Collaborative Agentic Platform API", "version": "1.0.0"}

@api_router.post("/projects", response_model=Project)
async def create_project(project: Project):
    doc = project.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.projects.insert_one(doc)
    return project

@api_router.get("/projects", response_model=List[Project])
async def get_projects():
    projects = await db.projects.find({}, {"_id": 0}).to_list(1000)
    for p in projects:
        if isinstance(p.get('created_at'), str):
            p['created_at'] = datetime.fromisoformat(p['created_at'])
    return projects

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if isinstance(project.get('created_at'), str):
        project['created_at'] = datetime.fromisoformat(project['created_at'])
    return project

@api_router.post("/projects/{project_id}/work-items/upload")
async def upload_work_items(project_id: str, file: UploadFile = File(...)):
    content = await file.read()
    work_items = []
    
    try:
        if file.filename.endswith('.json'):
            data = json.loads(content.decode('utf-8'))
            if isinstance(data, list):
                items = data
            else:
                items = data.get('workItems', data.get('items', []))
            
            for item in items:
                work_item = WorkItem(
                    project_id=project_id,
                    ado_id=str(item.get('id', '')),
                    title=item.get('title', item.get('name', 'Untitled')),
                    description=item.get('description', ''),
                    work_item_type=item.get('type', 'user_story').lower(),
                    acceptance_criteria=item.get('acceptanceCriteria', item.get('criteria', []))
                )
                doc = work_item.model_dump()
                doc['created_at'] = doc['created_at'].isoformat()
                await db.work_items.insert_one(doc)
                work_items.append(work_item)
        
        elif file.filename.endswith('.csv'):
            csv_data = csv.DictReader(io.StringIO(content.decode('utf-8')))
            for row in csv_data:
                work_item = WorkItem(
                    project_id=project_id,
                    ado_id=row.get('ID', row.get('id', '')),
                    title=row.get('Title', row.get('title', 'Untitled')),
                    description=row.get('Description', row.get('description', '')),
                    work_item_type=row.get('Type', row.get('type', 'user_story')).lower(),
                    acceptance_criteria=[row.get('AcceptanceCriteria', '')] if row.get('AcceptanceCriteria') else []
                )
                doc = work_item.model_dump()
                doc['created_at'] = doc['created_at'].isoformat()
                await db.work_items.insert_one(doc)
                work_items.append(work_item)
        
        return {"success": True, "count": len(work_items), "work_items": work_items}
    
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error parsing file: {str(e)}")

@api_router.get("/projects/{project_id}/work-items", response_model=List[WorkItem])
async def get_work_items(project_id: str):
    items = await db.work_items.find({"project_id": project_id}, {"_id": 0}).to_list(1000)
    for item in items:
        if isinstance(item.get('created_at'), str):
            item['created_at'] = datetime.fromisoformat(item['created_at'])
    return items

@api_router.post("/work-items/{work_item_id}/process")
async def process_work_item(work_item_id: str):
    work_item = await db.work_items.find_one({"id": work_item_id}, {"_id": 0})
    if not work_item:
        raise HTTPException(status_code=404, detail="Work item not found")
    
    # Start orchestration in background
    asyncio.create_task(orchestrator.process_work_item(work_item_id))
    
    return {"success": True, "message": "Processing started", "work_item_id": work_item_id}

@api_router.get("/work-items/{work_item_id}/tasks", response_model=List[Task])
async def get_tasks(work_item_id: str):
    tasks = await db.tasks.find({"work_item_id": work_item_id}, {"_id": 0}).to_list(1000)
    for task in tasks:
        if isinstance(task.get('created_at'), str):
            task['created_at'] = datetime.fromisoformat(task['created_at'])
        if task.get('completed_at') and isinstance(task['completed_at'], str):
            task['completed_at'] = datetime.fromisoformat(task['completed_at'])
    return tasks

@api_router.get("/logs", response_model=List[AgentLog])
async def get_logs(limit: int = 100):
    logs = await db.agent_logs.find({}, {"_id": 0}).sort("timestamp", -1).limit(limit).to_list(limit)
    for log in logs:
        if isinstance(log.get('timestamp'), str):
            log['timestamp'] = datetime.fromisoformat(log['timestamp'])
    return logs

@api_router.get("/test-results/{task_id}", response_model=List[TestResult])
async def get_test_results(task_id: str):
    results = await db.test_results.find({"task_id": task_id}, {"_id": 0}).to_list(1000)
    for result in results:
        if isinstance(result.get('timestamp'), str):
            result['timestamp'] = datetime.fromisoformat(result['timestamp'])
    return results

@api_router.get("/prompt-metrics", response_model=List[PromptMetric])
async def get_prompt_metrics():
    metrics = await db.prompt_metrics.find({}, {"_id": 0}).sort("timestamp", -1).limit(50).to_list(50)
    for metric in metrics:
        if isinstance(metric.get('timestamp'), str):
            metric['timestamp'] = datetime.fromisoformat(metric['timestamp'])
    return metrics

@api_router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@api_router.get("/stats")
async def get_stats():
    total_projects = await db.projects.count_documents({})
    total_work_items = await db.work_items.count_documents({})
    total_tasks = await db.tasks.count_documents({})
    completed_tasks = await db.tasks.count_documents({"status": "completed"})
    
    return {
        "total_projects": total_projects,
        "total_work_items": total_work_items,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "completion_rate": round((completed_tasks / total_tasks * 100) if total_tasks > 0 else 0, 1)
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()