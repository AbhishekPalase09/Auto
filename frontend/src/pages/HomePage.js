import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { ArrowRight, Cpu, Code, TestTube, Database, Sparkles, TrendingUp } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function HomePage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const features = [
    {
      icon: Cpu,
      title: "Multi-Agent Orchestration",
      description: "Coordinator, Coding, Testing, Legacy, and Prompt Refinement agents working in harmony"
    },
    {
      icon: Code,
      title: "Full-Stack Generation",
      description: "Automatically generate React components, FastAPI endpoints, and MongoDB schemas"
    },
    {
      icon: TestTube,
      title: "Automated Testing",
      description: "Auto-generate and execute unit, integration, and e2e tests for generated code"
    },
    {
      icon: Database,
      title: "ADO Integration",
      description: "Connect via API or upload work items from Azure DevOps (JSON/CSV)"
    },
    {
      icon: Sparkles,
      title: "Legacy Analysis",
      description: "Analyze existing codebases and propose safe integration strategies"
    },
    {
      icon: TrendingUp,
      title: "Prompt Refinement",
      description: "Continuously improve code generation prompts based on metrics"
    }
  ];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div 
        className="relative rounded-lg overflow-hidden border border-white/10" 
        data-testid="hero-section"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.8), rgba(0,0,0,0.9)), url('https://images.unsplash.com/photo-1759178459518-8c2861970e0a?crop=entropy&cs=srgb&fm=jpg&q=85')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="p-12 lg:p-16">
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 glow-cyan" data-testid="hero-title">
              Collaborative<br />Agentic Platform
            </h1>
            <p className="text-lg text-white/80 mb-8" data-testid="hero-description">
              Transform Azure DevOps user stories into production-ready, fully-tested features through
              intelligent multi-agent orchestration. Zero manual coding required.
            </p>
            <div className="flex space-x-4">
              <Button 
                onClick={() => navigate('/projects')} 
                data-testid="get-started-btn"
                className="bg-cyan-400 text-black hover:bg-cyan-500 hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] font-mono uppercase tracking-wider transition-all duration-200"
              >
                Get Started <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
              <Button 
                onClick={() => navigate('/orchestrator')} 
                data-testid="view-orchestrator-btn"
                variant="outline"
                className="border-cyan-400/20 text-cyan-400 hover:bg-cyan-400/10 font-mono uppercase tracking-wider"
              >
                View Orchestrator
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4" data-testid="stats-grid">
          <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6 hover:border-cyan-400/50 transition-colors duration-300">
            <div className="text-sm uppercase tracking-[0.2em] text-cyan-400 mb-2">Projects</div>
            <div className="text-3xl font-bold text-white font-['Azeret_Mono']" data-testid="stat-projects">{stats.total_projects}</div>
          </Card>
          <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6 hover:border-cyan-400/50 transition-colors duration-300">
            <div className="text-sm uppercase tracking-[0.2em] text-violet-400 mb-2">Work Items</div>
            <div className="text-3xl font-bold text-white font-['Azeret_Mono']" data-testid="stat-work-items">{stats.total_work_items}</div>
          </Card>
          <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6 hover:border-cyan-400/50 transition-colors duration-300">
            <div className="text-sm uppercase tracking-[0.2em] text-emerald-400 mb-2">Tasks</div>
            <div className="text-3xl font-bold text-white font-['Azeret_Mono']" data-testid="stat-tasks">{stats.total_tasks}</div>
          </Card>
          <Card className="bg-black/40 backdrop-blur-md border border-white/10 p-6 hover:border-cyan-400/50 transition-colors duration-300">
            <div className="text-sm uppercase tracking-[0.2em] text-amber-400 mb-2">Completion</div>
            <div className="text-3xl font-bold text-white font-['Azeret_Mono']" data-testid="stat-completion">{stats.completion_rate}%</div>
          </Card>
        </div>
      )}

      {/* Features Grid */}
      <div className="space-y-4" data-testid="features-section">
        <h2 className="text-2xl font-bold text-white uppercase tracking-wide">Platform Capabilities</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card 
                key={index} 
                className="bg-black/40 backdrop-blur-md border border-white/10 p-6 hover:border-violet-400/50 transition-all duration-300"
                data-testid={`feature-card-${index}`}
              >
                <Icon className="w-8 h-8 text-cyan-400 mb-4" />
                <h3 className="text-lg font-bold text-white mb-2 font-['Azeret_Mono']">{feature.title}</h3>
                <p className="text-sm text-white/70">{feature.description}</p>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}