import { useEffect, useState } from "react";
import axios from "axios";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { AlertCircle, Info, AlertTriangle } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function LogsPage() {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [agentFilter, setAgentFilter] = useState('all');

  useEffect(() => {
    fetchLogs();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [logs, searchQuery, levelFilter, agentFilter]);

  const fetchLogs = async () => {
    try {
      const response = await axios.get(`${API}/logs?limit=200`);
      setLogs(response.data);
    } catch (error) {
      console.error('Error fetching logs:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...logs];

    if (searchQuery) {
      filtered = filtered.filter(log =>
        log.message.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (levelFilter !== 'all') {
      filtered = filtered.filter(log => log.level === levelFilter);
    }

    if (agentFilter !== 'all') {
      filtered = filtered.filter(log => log.agent_type === agentFilter);
    }

    setFilteredLogs(filtered);
  };

  const uniqueAgents = [...new Set(logs.map(log => log.agent_type))];

  const getLevelIcon = (level) => {
    switch (level) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-rose-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      default:
        return <Info className="w-4 h-4 text-cyan-400" />;
    }
  };

  const getLevelColor = (level) => {
    switch (level) {
      case 'error':
        return 'bg-rose-500/20 text-rose-500';
      case 'warning':
        return 'bg-amber-400/20 text-amber-400';
      default:
        return 'bg-cyan-400/20 text-cyan-400';
    }
  };

  const formatTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  };

  return (
    <div className="space-y-6" data-testid="logs-page">
      <div>
        <h1 className="text-3xl font-bold text-white uppercase tracking-tight" data-testid="logs-title">System Logs</h1>
        <p className="text-white/70 mt-1">Complete history of agent activities and system events</p>
      </div>

      {/* Filters */}
      <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-sm text-white/70 mb-2 block">Search</label>
            <Input
              data-testid="search-input"
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-black/20 border-white/10 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/50 text-white"
            />
          </div>
          <div>
            <label className="text-sm text-white/70 mb-2 block">Level</label>
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger data-testid="level-filter" className="bg-black/20 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-white/10">
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm text-white/70 mb-2 block">Agent</label>
            <Select value={agentFilter} onValueChange={setAgentFilter}>
              <SelectTrigger data-testid="agent-filter" className="bg-black/20 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-white/10">
                <SelectItem value="all">All Agents</SelectItem>
                {uniqueAgents.map(agent => (
                  <SelectItem key={agent} value={agent}>{agent}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Logs Display */}
      <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white uppercase tracking-wide">Log Entries</h2>
          <span className="text-sm text-white/50 font-mono">
            Showing {filteredLogs.length} of {logs.length}
          </span>
        </div>
        <div className="space-y-2 max-h-[700px] overflow-y-auto" data-testid="logs-list">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-8 text-white/50" data-testid="empty-logs">No logs found</div>
          ) : (
            filteredLogs.map((log, index) => (
              <div
                key={log.id || index}
                data-testid={`log-entry-${index}`}
                className="p-4 rounded bg-black/20 border border-white/5 hover:border-cyan-400/20 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    {getLevelIcon(log.level)}
                    <Badge className={`${getLevelColor(log.level)} font-mono uppercase text-xs`}>
                      {log.level}
                    </Badge>
                    <span className="text-sm text-cyan-400 font-mono font-bold">{log.agent_type}</span>
                  </div>
                  <span className="text-xs text-white/40 font-mono">{formatTime(log.timestamp)}</span>
                </div>
                <p className="text-sm text-white/80 font-mono">{log.message}</p>
                {log.task_id && (
                  <div className="mt-2 text-xs text-white/40 font-mono">
                    Task ID: {log.task_id}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}