import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Upload, Play, FileText, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ProjectDetailPage() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [workItems, setWorkItems] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchProject();
    fetchWorkItems();
  }, [projectId]);

  const fetchProject = async () => {
    try {
      const response = await axios.get(`${API}/projects/${projectId}`);
      setProject(response.data);
    } catch (error) {
      console.error('Error fetching project:', error);
      toast.error('Failed to load project');
    }
  };

  const fetchWorkItems = async () => {
    try {
      const response = await axios.get(`${API}/projects/${projectId}/work-items`);
      setWorkItems(response.data);
    } catch (error) {
      console.error('Error fetching work items:', error);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(
        `${API}/projects/${projectId}/work-items/upload`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      toast.success(`Uploaded ${response.data.count} work items`);
      fetchWorkItems();
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Failed to upload work items');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleProcess = async (workItemId) => {
    try {
      await axios.post(`${API}/work-items/${workItemId}/process`);
      toast.success('Processing started! Check Orchestrator page for live updates.');
      fetchWorkItems();
    } catch (error) {
      console.error('Error processing work item:', error);
      toast.error('Failed to start processing');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'in_progress':
        return <Clock className="w-4 h-4 text-amber-400 animate-pulse" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-rose-500" />;
      default:
        return <Clock className="w-4 h-4 text-white/50" />;
    }
  };

  if (!project) {
    return <div className="text-white" data-testid="loading-state">Loading...</div>;
  }

  return (
    <div className="space-y-6" data-testid="project-detail-page">
      {/* Project Header */}
      <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6">
        <h1 className="text-3xl font-bold text-white mb-2 font-['Azeret_Mono']" data-testid="project-name">{project.name}</h1>
        <p className="text-white/70 mb-4">{project.description || 'No description'}</p>
        <div className="flex items-center space-x-4">
          <div className={`px-3 py-1 rounded text-xs font-mono uppercase ${
            project.status === 'active' ? 'bg-emerald-400/20 text-emerald-400' : 'bg-white/10 text-white/70'
          }`}>
            {project.status}
          </div>
          <div className="text-sm text-white/50">
            Connection: <span className="text-cyan-400 font-mono">{project.ado_connection_type}</span>
          </div>
        </div>
      </Card>

      {/* Upload Section */}
      <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6">
        <h2 className="text-xl font-bold text-white mb-4 uppercase tracking-wide" data-testid="upload-section-title">Upload Work Items</h2>
        <div className="flex items-center space-x-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv"
            onChange={handleFileUpload}
            className="hidden"
            data-testid="file-input"
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            data-testid="upload-btn"
            className="bg-cyan-400 text-black hover:bg-cyan-500 hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] font-mono uppercase tracking-wider"
          >
            <Upload className="w-4 h-4 mr-2" />
            {isUploading ? 'Uploading...' : 'Upload JSON/CSV'}
          </Button>
          <p className="text-sm text-white/50">Supported formats: JSON, CSV</p>
        </div>
      </Card>

      {/* Work Items List */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-white uppercase tracking-wide" data-testid="work-items-title">Work Items ({workItems.length})</h2>
        {workItems.length === 0 ? (
          <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-8 text-center" data-testid="empty-work-items">
            <FileText className="w-12 h-12 text-white/20 mx-auto mb-4" />
            <p className="text-white/70">No work items uploaded yet. Upload a file to get started.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4" data-testid="work-items-grid">
            {workItems.map((item) => (
              <Card
                key={item.id}
                data-testid={`work-item-${item.id}`}
                className="bg-black/40 backdrop-blur-md border border-white/10 p-6 hover:border-violet-400/50 transition-colors duration-300"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      {getStatusIcon(item.status)}
                      <h3 className="text-lg font-bold text-white font-['Azeret_Mono']">{item.title}</h3>
                      <div className="px-2 py-1 rounded text-xs font-mono uppercase bg-violet-400/20 text-violet-400">
                        {item.work_item_type}
                      </div>
                    </div>
                    <p className="text-sm text-white/70 mb-4">{item.description}</p>
                    {item.acceptance_criteria && item.acceptance_criteria.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-xs uppercase tracking-wider text-cyan-400 mb-1">Acceptance Criteria</div>
                        {item.acceptance_criteria.map((criteria, index) => (
                          <div key={index} className="text-xs text-white/60 flex items-start">
                            <span className="text-cyan-400 mr-2">•</span>
                            <span>{criteria}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="ml-4">
                    {item.status === 'pending' && (
                      <Button
                        onClick={() => handleProcess(item.id)}
                        data-testid={`process-btn-${item.id}`}
                        size="sm"
                        className="bg-cyan-400 text-black hover:bg-cyan-500 font-mono uppercase tracking-wider"
                      >
                        <Play className="w-4 h-4 mr-2" /> Process
                      </Button>
                    )}
                    {item.status === 'in_progress' && (
                      <div className="text-sm text-amber-400 font-mono" data-testid={`status-${item.id}`}>
                        Processing...
                      </div>
                    )}
                    {item.status === 'completed' && (
                      <div className="text-sm text-emerald-400 font-mono" data-testid={`status-${item.id}`}>
                        Completed
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}