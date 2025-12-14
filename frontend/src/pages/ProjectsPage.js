import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Plus, FolderOpen, Calendar, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    ado_connection_type: "file"
  });

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${API}/projects`);
      setProjects(response.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
      toast.error('Failed to load projects');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/projects`, formData);
      toast.success('Project created successfully');
      setIsDialogOpen(false);
      setFormData({ name: "", description: "", ado_connection_type: "file" });
      fetchProjects();
      navigate(`/projects/${response.data.id}`);
    } catch (error) {
      console.error('Error creating project:', error);
      toast.error('Failed to create project');
    }
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'N/A';
    }
  };

  return (
    <div className="space-y-6" data-testid="projects-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white uppercase tracking-tight" data-testid="projects-title">Projects</h1>
          <p className="text-white/70 mt-1">Manage your ADO-integrated projects</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              data-testid="create-project-btn"
              className="bg-cyan-400 text-black hover:bg-cyan-500 hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] font-mono uppercase tracking-wider"
            >
              <Plus className="w-4 h-4 mr-2" /> Create Project
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border border-white/10">
            <DialogHeader>
              <DialogTitle className="text-white font-['Azeret_Mono']" data-testid="dialog-title">Create New Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-white/80">Project Name</Label>
                <Input
                  id="name"
                  data-testid="project-name-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="bg-black/20 border-white/10 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/50 text-white"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description" className="text-white/80">Description</Label>
                <Input
                  id="description"
                  data-testid="project-description-input"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="bg-black/20 border-white/10 focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/50 text-white"
                />
              </div>
              <div>
                <Label htmlFor="connection-type" className="text-white/80">ADO Connection Type</Label>
                <Select 
                  value={formData.ado_connection_type} 
                  onValueChange={(value) => setFormData({ ...formData, ado_connection_type: value })}
                >
                  <SelectTrigger data-testid="connection-type-select" className="bg-black/20 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-white/10">
                    <SelectItem value="file">File Upload (JSON/CSV)</SelectItem>
                    <SelectItem value="api">API Connection</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                type="submit" 
                data-testid="submit-project-btn"
                className="w-full bg-cyan-400 text-black hover:bg-cyan-500 font-mono uppercase tracking-wider"
              >
                Create Project
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {projects.length === 0 ? (
        <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-12 text-center" data-testid="empty-state">
          <FolderOpen className="w-16 h-16 text-white/20 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No Projects Yet</h3>
          <p className="text-white/70 mb-6">Create your first project to get started</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="projects-grid">
          {projects.map((project) => (
            <Card
              key={project.id}
              data-testid={`project-card-${project.id}`}
              className="bg-black/40 backdrop-blur-md border border-white/10 p-6 hover:border-cyan-400/50 transition-all duration-300 cursor-pointer"
              onClick={() => navigate(`/projects/${project.id}`)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-violet-600 rounded flex items-center justify-center">
                  <FolderOpen className="w-5 h-5 text-white" />
                </div>
                <div className={`px-2 py-1 rounded text-xs font-mono uppercase ${
                  project.status === 'active' ? 'bg-emerald-400/20 text-emerald-400' : 'bg-white/10 text-white/70'
                }`}>
                  {project.status}
                </div>
              </div>
              <h3 className="text-lg font-bold text-white mb-2 font-['Azeret_Mono']">{project.name}</h3>
              <p className="text-sm text-white/70 mb-4 line-clamp-2">{project.description || 'No description'}</p>
              <div className="flex items-center text-xs text-white/50">
                <Calendar className="w-3 h-3 mr-1" />
                {formatDate(project.created_at)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}