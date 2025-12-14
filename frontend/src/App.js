import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import HomePage from "./pages/HomePage";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import OrchestratorPage from "./pages/OrchestratorPage";
import LogsPage from "./pages/LogsPage";
import { Toaster } from "./components/ui/sonner";
import { Activity, Cpu, FileCode, History } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const Layout = ({ children }) => {
  const navigate = useNavigate();
  
  const navItems = [
    { path: "/", label: "Home", icon: Activity },
    { path: "/projects", label: "Projects", icon: FileCode },
    { path: "/orchestrator", label: "Orchestrator", icon: Cpu },
    { path: "/logs", label: "Logs", icon: History }
  ];

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/60 backdrop-blur-xl border-b border-white/5">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-violet-600 rounded flex items-center justify-center">
                <Cpu className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white font-['Azeret_Mono']" data-testid="app-title">AGENTIC PLATFORM</h1>
                <p className="text-xs text-cyan-400 uppercase tracking-wider">Multi-Agent Orchestrator</p>
              </div>
            </div>
            
            <nav className="flex space-x-1">
              {navItems.map(({ path, label, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  data-testid={`nav-${label.toLowerCase()}`}
                  className="px-4 py-2 rounded-sm text-sm font-mono uppercase tracking-wider transition-all duration-200 hover:bg-white/5 hover:text-cyan-400 text-white/70"
                >
                  <div className="flex items-center space-x-2">
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </div>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {children}
      </main>
      
      <Toaster />
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="/orchestrator" element={<OrchestratorPage />} />
            <Route path="/logs" element={<LogsPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </div>
  );
}

export default App;
