import { useEffect, useState } from "react";
import axios from "axios";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Activity, Code, TestTube, Database, Sparkles, CheckCircle2, Clock, XCircle } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function OrchestratorPage() {
  const [logs, setLogs] = useState([]);
  const [workItems, setWorkItems] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [ws, setWs] = useState(null);

  useEffect(() => {
    fetchLogs();
    fetchAllWorkItems();
    connectWebSocket();

    return () => {
      if (ws) ws.close();
    };
  }, []);

  const connectWebSocket = () => {
    try {
      const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
      const socket = new WebSocket(`${wsUrl}/api/ws`);
      
      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === 'agent_log') {
          setLogs(prev => [message.data, ...prev].slice(0, 100));
        } else if (message.type === 'task_created' || message.type === 'task_completed') {
          fetchAllWorkItems();
        }
      };

      socket.onerror = (error) => {
        console.log('WebSocket error:', error);
      };

      setWs(socket);
    } catch (error) {
      console.log('WebSocket connection failed:', error);
    }
  };

  const fetchLogs = async () => {
    try {
      const response = await axios.get(`${API}/logs?limit=50`);
      setLogs(response.data);
    } catch (error) {
      console.error('Error fetching logs:', error);
    }
  };

  const fetchAllWorkItems = async () => {
    try {
      const projectsResponse = await axios.get(`${API}/projects`);
      const allItems = [];
      const allTasks = [];

      for (const project of projectsResponse.data) {
        const itemsResponse = await axios.get(`${API}/projects/${project.id}/work-items`);
        allItems.push(...itemsResponse.data);

        for (const item of itemsResponse.data) {
          if (item.status !== 'pending') {
            const tasksResponse = await axios.get(`${API}/work-items/${item.id}/tasks`);
            allTasks.push(...tasksResponse.data);
          }
        }
      }

      setWorkItems(allItems);
      setTasks(allTasks);
    } catch (error) {
      console.error('Error fetching work items:', error);
    }
  };

  const getAgentIcon = (agentType) => {
    const icons = {
      'Coordinator': Activity,
      'Coding_frontend': Code,
      'Coding_backend': Code,
      'Coding_database': Database,
      'Testing': TestTube,
      'PromptRefinement': Sparkles
    };
    const Icon = icons[agentType] || Activity;
    return <Icon className="w-4 h-4" />;
  };

  const getAgentColor = (agentType) => {
    const colors = {
      'Coordinator': 'text-cyan-400',
      'Coding_frontend': 'text-violet-400',
      'Coding_backend': 'text-blue-400',
      'Coding_database': 'text-emerald-400',
      'Testing': 'text-amber-400',
      'PromptRefinement': 'text-rose-400'
    };
    return colors[agentType] || 'text-white';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'in_progress':
        return <Clock className="w-4 h-4 text-amber-400 animate-pulse" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-rose-500" />;
      default:
        return <Clock className="w-4 h-4 text-white/50" />;
    }
  };

  const formatTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return 'N/A';
    }
  };

  return (
    <div className="space-y-6" data-testid="orchestrator-page">
      <div>
        <h1 className="text-3xl font-bold text-white uppercase tracking-tight" data-testid="orchestrator-title">Agent Orchestrator</h1>
        <p className="text-white/70 mt-1">Real-time monitoring of agent communication and task execution</p>
      </div>

      <Tabs defaultValue="logs" className="space-y-4">
        <TabsList className="bg-black/40 border border-white/10">
          <TabsTrigger value="logs" data-testid="tab-logs" className="data-[state=active]:bg-cyan-400 data-[state=active]:text-black font-mono uppercase tracking-wider">Live Logs</TabsTrigger>
          <TabsTrigger value="tasks" data-testid="tab-tasks" className="data-[state=active]:bg-cyan-400 data-[state=active]:text-black font-mono uppercase tracking-wider">Tasks</TabsTrigger>
          <TabsTrigger value="workflow" data-testid="tab-workflow" className="data-[state=active]:bg-cyan-400 data-[state=active]:text-black font-mono uppercase tracking-wider">Workflow</TabsTrigger>
        </TabsList>

        <TabsContent value="logs" data-testid="logs-tab-content">
          <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white uppercase tracking-wide">Agent Activity Stream</h2>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                <span className="text-sm text-emerald-400 font-mono">Live</span>
              </div>
            </div>
            <div className="space-y-2 max-h-[600px] overflow-y-auto scanlines" data-testid="logs-container">
              {logs.length === 0 ? (
                <div className="text-center py-8 text-white/50">No agent activity yet</div>
              ) : (
                logs.map((log, index) => (
                  <div
                    key={log.id || index}
                    data-testid={`log-entry-${index}`}
                    className="flex items-start space-x-3 p-3 rounded bg-black/20 border border-white/5 hover:border-cyan-400/20 transition-colors"
                  >
                    <div className={`mt-1 ${getAgentColor(log.agent_type)}`}>
                      {getAgentIcon(log.agent_type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className={`text-sm font-mono font-bold ${getAgentColor(log.agent_type)}`}>
                          {log.agent_type}
                        </span>
                        <span className="text-xs text-white/40 font-mono">{formatTime(log.timestamp)}</span>
                      </div>
                      <p className="text-sm text-white/80 font-mono">{log.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="tasks" data-testid="tasks-tab-content">
          <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6">
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wide">All Tasks</h2>
            <div className="space-y-3" data-testid="tasks-container">
              {tasks.length === 0 ? (
                <div className="text-center py-8 text-white/50">No tasks created yet</div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    data-testid={`task-${task.id}`}
                    className="p-4 rounded bg-black/20 border border-white/5 hover:border-violet-400/30 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(task.status)}
                        <h3 className="text-white font-mono font-bold">{task.name}</h3>
                      </div>
                      <Badge className="bg-violet-400/20 text-violet-400 font-mono uppercase">
                        {task.task_type}
                      </Badge>
                    </div>
                    <p className="text-sm text-white/60 mb-2">{task.description}</p>
                    <div className="flex items-center space-x-4 text-xs text-white/40 font-mono">
                      <span>Agent: {task.assigned_agent || 'Unassigned'}</span>
                      <span>Status: {task.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="workflow" data-testid="workflow-tab-content">
          <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6">
            <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wide">Agent Workflow</h2>
            <div className="space-y-6" data-testid="workflow-diagram">
              {/* Workflow visualization */}
              <div className="flex items-center justify-center space-x-4 p-8">
                <div className="text-center">
                  <div className="w-16 h-16 bg-cyan-400/20 border-2 border-cyan-400 rounded-lg flex items-center justify-center mb-2">
                    <Activity className="w-8 h-8 text-cyan-400" />
                  </div>
                  <div className="text-sm text-white font-mono">Coordinator</div>
                </div>
                <div className="w-12 h-0.5 bg-white/20"></div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-violet-400/20 border-2 border-violet-400 rounded-lg flex items-center justify-center mb-2">
                    <Code className="w-8 h-8 text-violet-400" />
                  </div>
                  <div className="text-sm text-white font-mono">Coding</div>
                </div>
                <div className="w-12 h-0.5 bg-white/20"></div>
                <div className="text-center">
                  <div className="w-16 h-16 bg-amber-400/20 border-2 border-amber-400 rounded-lg flex items-center justify-center mb-2">
                    <TestTube className="w-8 h-8 text-amber-400" />
                  </div>
                  <div className="text-sm text-white font-mono">Testing</div>
                </div>
              </div>
              <div className="text-center text-white/70">
                <p>Coordinator analyzes user stories → Coding agents generate code → Testing agent validates</p>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}