/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform } from "motion/react";
import { 
  Building2, Camera, Map, Shield, Code, Bell, 
  MapPin, AlertTriangle, AlertCircle, Sparkles 
} from "lucide-react";
import { CivicReport, SystemNotification } from "./types";
import ReportForm from "./components/ReportForm";
import InteractiveMap from "./components/InteractiveMap";
import OfficialDashboard from "./components/OfficialDashboard";
import NotificationsCentre from "./components/NotificationsCentre";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("report");
  const [reports, setReports] = useState<CivicReport[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [focusReport, setFocusReport] = useState<CivicReport | null>(null);
  const [loading, setLoading] = useState(true);

  // Mouse Parallax Logic
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  const handleMouseMove = (e: React.MouseEvent) => {
    const { clientX, clientY } = e;
    const targetX = clientX - window.innerWidth / 2;
    const targetY = clientY - window.innerHeight / 2;
    mouseX.set(targetX);
    mouseY.set(targetY);
  };

  const bgX = useTransform(mouseX, [-500, 500], [20, -20]);
  const bgY = useTransform(mouseY, [-500, 500], [20, -20]);
  const fgX = useTransform(mouseX, [-500, 500], [-10, 10]);
  const fgY = useTransform(mouseY, [-500, 500], [-10, 10]);

  // Fetch initial data
  const fetchData = async () => {
    try {
      const reportsRes = await fetch("/api/reports");
      const notificationsRes = await fetch("/api/notifications");
      
      if (reportsRes.ok && notificationsRes.ok) {
        const reportsData = await reportsRes.json();
        const notificationsData = await notificationsRes.json();
        setReports(reportsData);
        setNotifications(notificationsData);
      }
    } catch (err) {
      console.error("Error syncing platform data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Real-time updates: Poll the local persistent server every 3500ms
    const interval = setInterval(fetchData, 3500);
    return () => clearInterval(interval);
  }, []);

  const handleReportSubmitted = (newReport: CivicReport) => {
    setReports((prev) => [newReport, ...prev]);
    // Redirect to the interactive map automatically to view their submission pinned!
    setFocusReport(newReport);
    setActiveTab("map");
  };

  const handleReportStatusUpdated = (updatedReport: CivicReport) => {
    setReports((prev) => prev.map((r) => (r.id === updatedReport.id ? updatedReport : r)));
  };

  const handleFocusOnMap = (report: CivicReport) => {
    setFocusReport(report);
    setActiveTab("map");
  };

  const handleClearNotifications = async () => {
    try {
      const res = await fetch("/api/notifications/clear", { method: "POST" });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div 
      className="min-h-screen bg-transparent text-slate-100 font-sans flex flex-col antialiased relative overflow-hidden"
      onMouseMove={handleMouseMove}
    >
      {/* Elegant Ambient Background */}
      <motion.div 
        style={{ x: bgX, y: bgY }}
        className="pointer-events-none fixed top-[-30%] left-[-20%] w-[80vw] h-[80vw] rounded-full bg-blue-600/10 blur-[140px]"
      />
      <motion.div 
        style={{ x: fgX, y: fgY }}
        className="pointer-events-none fixed bottom-[-20%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-indigo-500/10 blur-[120px]"
      />

      {/* Dynamic Header: Glassmorphism */}
      <header className="glass-panel sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between">
          
          {/* Logo Brand Panel */}
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-xl flex items-center justify-center font-bold text-white text-lg shadow-lg shadow-blue-500/20">
              C
            </div>
            <div className="flex flex-col justify-center">
              <h1 className="font-semibold text-[15px] text-white tracking-wide leading-tight">
                CivicReport <span className="text-blue-400 font-normal">Architect</span>
              </h1>
              <span className="text-[10px] text-slate-400 font-medium tracking-wide flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-blue-400" />
                Active Auditor Pro
              </span>
            </div>
          </div>

          {/* Navigation Items - Soft pill tabs */}
          <nav className="hidden md:flex items-center gap-2 p-1.5 bg-slate-900/50 rounded-2xl border border-white/5 backdrop-blur-md">
            <button
              id="tab-btn-report"
              onClick={() => { setActiveTab("report"); setFocusReport(null); }}
              className={`px-4 py-2 rounded-xl transition-all duration-300 flex items-center gap-2 text-sm font-medium ${
                activeTab === "report" 
                  ? "bg-white/15 text-white shadow-sm" 
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Camera className="h-4 w-4" />
              File Report
            </button>

            <button
              id="tab-btn-map"
              onClick={() => setActiveTab("map")}
              className={`px-4 py-2 rounded-xl transition-all duration-300 flex items-center gap-2 text-sm font-medium ${
                activeTab === "map" 
                  ? "bg-white/15 text-white shadow-sm" 
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Map className="h-4 w-4" />
              Public Map
            </button>

            <button
              id="tab-btn-dashboard"
              onClick={() => { setActiveTab("dashboard"); setFocusReport(null); }}
              className={`px-4 py-2 rounded-xl transition-all duration-300 flex items-center gap-2 text-sm font-medium ${
                activeTab === "dashboard" 
                  ? "bg-white/15 text-white shadow-sm" 
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Shield className="h-4 w-4" />
              Dashboard
            </button>
          </nav>

          {/* Right side alert indicator & Mobile tab list */}
          <div className="flex items-center gap-4">
            <button
              id="tab-btn-notifications"
              onClick={() => { setActiveTab("notifications"); setFocusReport(null); }}
              className={`relative p-2 rounded-xl transition-all duration-300 ${
                activeTab === "notifications" ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
              aria-label="Alert Centre"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1.5 h-2.5 w-2.5 bg-blue-500 rounded-full ring-2 ring-[#0f172a] animate-pulse" />
              )}
            </button>

            <div className="md:hidden">
              <select
                id="mobile-navigation-picker"
                value={activeTab}
                onChange={(e) => {
                  setActiveTab(e.target.value);
                  setFocusReport(null);
                }}
                className="text-sm bg-slate-900/80 text-white px-3 py-2 rounded-xl border border-white/10 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              >
                <option value="report">File Report</option>
                <option value="map">Public Map</option>
                <option value="dashboard">Dashboard</option>
                <option value="notifications">Alerts</option>
              </select>
            </div>
          </div>

        </div>
      </header>

      {/* Main Container Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 flex flex-col justify-center relative z-10">
        
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32 text-slate-300">
            <span className="animate-spin h-10 w-10 border-4 border-blue-500/20 border-t-blue-500 rounded-full mb-4 shadow-[0_0_20px_rgba(59,130,246,0.3)]" />
            <span className="text-sm font-medium text-slate-400 tracking-wide text-glow">Syncing Civic Records...</span>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
              className="w-full"
            >
              {activeTab === "report" && (
                <ReportForm 
                  onReportSubmitted={handleReportSubmitted} 
                  onTabChange={(tab) => setActiveTab(tab)}
                />
              )}
              {activeTab === "map" && (
                <InteractiveMap 
                  reports={reports} 
                  onFocusReport={focusReport}
                />
              )}
              {activeTab === "dashboard" && (
                <OfficialDashboard 
                  reports={reports} 
                  onReportStatusUpdated={handleReportStatusUpdated}
                  onFocusOnMap={handleFocusOnMap}
                />
              )}
              {activeTab === "notifications" && (
                <NotificationsCentre 
                  notifications={notifications} 
                  onClearNotifications={handleClearNotifications}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}

      </main>

      {/* Structured Footer Metric Bar */}
      <footer className="glass-panel py-4 relative z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-slate-400">Platform Uptime</span>
              <span className="font-semibold text-slate-200">99.9%</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-slate-400">Avg Audit Time</span>
              <span className="font-semibold text-slate-200">1.4s</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-slate-400">Server Sync</span>
              <span className="font-semibold text-blue-400 text-glow flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                Active
              </span>
            </div>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">
            CivicLink v2.1.0-stable — Real-time Firebase Sync
          </div>
        </div>
      </footer>

    </div>
  );
}
