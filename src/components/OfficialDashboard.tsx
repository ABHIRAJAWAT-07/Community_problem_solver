import React, { useState } from "react";
import { CivicReport } from "../types";
import { 
  Shield, CheckCircle2, AlertTriangle, Clock, Search, Filter, 
  MapPin, Globe, ChevronDown, ChevronUp, MessageSquare, Loader2, Cpu
} from "lucide-react";

interface OfficialDashboardProps {
  reports: CivicReport[];
  onReportStatusUpdated: (updatedReport: CivicReport) => void;
  onFocusOnMap: (report: CivicReport) => void;
}

export default function OfficialDashboard({ reports, onReportStatusUpdated, onFocusOnMap }: OfficialDashboardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState("");

  // Status update states
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [tempNotes, setTempNotes] = useState("");
  const [tempStatus, setTempStatus] = useState<any>("");

  // Filter & Search Reports
  const filteredReports = reports.filter((rep) => {
    const matchesSearch = 
      rep.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      rep.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rep.locationName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === "all" || rep.category === categoryFilter;
    const matchesPriority = priorityFilter === "all" || rep.priority === priorityFilter;
    const matchesStatus = statusFilter === "all" || rep.status === statusFilter;

    return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
  });

  // KPI Calculations
  const totalCases = reports.length;
  const pendingCases = reports.filter(r => r.status === "submitted" || r.status === "under_review").length;
  const activeCases = reports.filter(r => r.status === "in_progress").length;
  const resolvedCases = reports.filter(r => r.status === "resolved").length;

  const handleToggleExpand = (rep: CivicReport) => {
    if (expandedReportId === rep.id) {
      setExpandedReportId(null);
    } else {
      setExpandedReportId(rep.id);
      setTempStatus(rep.status);
      setTempNotes(rep.officialNotes || "");
    }
  };

  const handleUpdateStatusAndNotes = async (repId: string) => {
    setUpdatingId(repId);
    try {
      const res = await fetch(`/api/reports/${repId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: tempStatus,
          officialNotes: tempNotes
        })
      });

      if (!res.ok) throw new Error("Failed to save status updates");
      const updated: CivicReport = await res.json();
      onReportStatusUpdated(updated);
      alert("Ticket status and official response successfully updated!");
    } catch (err) {
      console.error(err);
      alert("Error saving updates. Try again.");
    } finally {
      setUpdatingId(null);
    }
  };

  const statusColors: Record<string, string> = {
    submitted: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    under_review: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    in_progress: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    resolved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
  };

  const priorityColors: Record<string, string> = {
    critical: "bg-rose-500/10 text-rose-400 border-rose-500/20 font-semibold",
    high: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    medium: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    low: "bg-slate-500/10 text-slate-400 border-slate-500/20"
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto my-4">
      <div aria-live="polite" className="sr-only">{liveMessage}</div>
      
      {/* 1. Analytics KPIs Banner - Soft Premium Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {/* KPI 1 */}
        <div id="kpi-total" className="glass-card p-6 rounded-3xl relative overflow-hidden flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-400 tracking-wider">Total Reports</span>
          <div className="flex items-baseline gap-2 mt-4">
            <span className="text-4xl font-bold text-white tracking-tight">{totalCases}</span>
            <span className="text-[11px] text-slate-500 font-medium">tickets</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div id="kpi-pending" className="glass-card p-6 rounded-3xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl -mr-8 -mt-8" />
          <span className="text-[11px] font-semibold text-slate-400 tracking-wider">Pending Review</span>
          <div className="flex items-baseline gap-2 mt-4 relative z-10">
            <span className="text-4xl font-bold text-white tracking-tight">{pendingCases}</span>
            <span className="text-[11px] text-amber-400 font-medium">triage</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div id="kpi-active" className="glass-card p-6 rounded-3xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl -mr-8 -mt-8" />
          <span className="text-[11px] font-semibold text-slate-400 tracking-wider">In Progress</span>
          <div className="flex items-baseline gap-2 mt-4 relative z-10">
            <span className="text-4xl font-bold text-white tracking-tight">{activeCases}</span>
            <span className="text-[11px] text-blue-400 font-medium">crews</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div id="kpi-resolved" className="glass-card p-6 rounded-3xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl -mr-8 -mt-8" />
          <span className="text-[11px] font-semibold text-slate-400 tracking-wider">Resolved</span>
          <div className="flex items-baseline gap-2 mt-4 relative z-10">
            <span className="text-4xl font-bold text-white tracking-tight">{resolvedCases}</span>
            <span className="text-[11px] text-emerald-400 font-medium">done</span>
          </div>
        </div>
      </div>

      {/* 2. Controls Panel (Search & Filters) - Glassmorphic Pill Panel */}
      <div className="glass-card rounded-3xl p-5 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-4 top-3 h-4 w-4 text-slate-400" />
          <input
            id="dash-search"
            type="text"
            placeholder="Search by keywords, street..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 bg-slate-900/50 border border-white/10 rounded-2xl text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all duration-300"
          />
        </div>

        <div className="flex flex-wrap gap-3 w-full md:w-auto justify-end">
          {/* Filter Category */}
          <select
            id="dash-filter-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-sm font-medium text-slate-300 bg-slate-900/50 border border-white/10 px-4 py-2.5 rounded-2xl focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all appearance-none pr-8 cursor-pointer"
            style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px top 50%', backgroundSize: '10px auto' }}
          >
            <option value="all">All Categories</option>
            <option value="Pothole">Pothole / Road Damage</option>
            <option value="Sanitation">Sanitation</option>
            <option value="Power Outage">Power Outage</option>
            <option value="Water Leak">Water Leak</option>
            <option value="Public Safety">Public Safety</option>
            <option value="Other">Other</option>
          </select>

          {/* Filter Priority */}
          <select
            id="dash-filter-priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-sm font-medium text-slate-300 bg-slate-900/50 border border-white/10 px-4 py-2.5 rounded-2xl focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all appearance-none pr-8 cursor-pointer"
            style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px top 50%', backgroundSize: '10px auto' }}
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {/* Filter Status */}
          <select
            id="dash-filter-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-sm font-medium text-slate-300 bg-slate-900/50 border border-white/10 px-4 py-2.5 rounded-2xl focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all appearance-none pr-8 cursor-pointer"
            style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px top 50%', backgroundSize: '10px auto' }}
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="under_review">Under Review</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* 3. Reports List */}
      <div className="space-y-4">
        {filteredReports.length === 0 ? (
          <div className="text-center py-16 glass-card rounded-3xl text-slate-400 text-sm font-medium">
            No active civic reports match your selected search filters.
          </div>
        ) : (
          filteredReports.map((rep) => {
            const isExpanded = expandedReportId === rep.id;

            return (
              <div 
                key={rep.id} 
                id={`ticket-card-${rep.id}`}
                tabIndex={0}
                onFocus={() => setLiveMessage(`card selected`)}
                onBlur={() => setLiveMessage("")}
                className={`floating-card glass-card rounded-3xl overflow-hidden ${
                  isExpanded ? "ring-1 ring-white/20" : ""
                }`}
              >
                {/* Header Row (Summary View) */}
                <div 
                  onClick={() => handleToggleExpand(rep)}
                  className="p-5 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-bold text-white text-base sm:text-lg tracking-wide">{rep.title}</h3>
                      <span className={`text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full border ${statusColors[rep.status]}`}>
                        {rep.status.replace("_", " ")}
                      </span>
                      <span className={`text-[10px] font-semibold uppercase px-2.5 py-1 rounded-full border ${priorityColors[rep.priority]}`}>
                        {rep.priority}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400 font-medium">
                      <span className="flex items-center gap-1.5 text-slate-300">
                        <MapPin className="h-4 w-4 text-blue-400" />
                        {rep.locationName}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                        {rep.category}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                        {new Date(rep.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6 border-t border-white/10 sm:border-t-0 pt-4 sm:pt-0 shrink-0">
                    <div className="text-right hidden sm:block">
                      <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wider block mb-0.5">Reporter</span>
                      <span className="text-sm font-semibold text-slate-300">{rep.isAnonymous ? "Anonymous" : rep.reporterName}</span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-slate-800/50 flex items-center justify-center border border-white/5">
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Details Panel */}
                {isExpanded && (
                  <div className="border-t border-white/5 bg-slate-900/40 p-6 sm:p-8 space-y-8 animate-fade-in text-sm">
                    
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                      {/* Left: Description, Image and Location Details */}
                      <div className="md:col-span-7 space-y-6">
                        <div className="space-y-3">
                          <h4 className="font-semibold text-slate-300 text-xs uppercase tracking-wider flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                            Citizen Description
                          </h4>
                          <p className="text-slate-300 bg-slate-900/50 p-5 rounded-2xl border border-white/5 leading-relaxed whitespace-pre-wrap font-medium">
                            {rep.description || <em className="text-slate-500">No descriptive text provided.</em>}
                          </p>
                        </div>

                        {/* Image Evidence */}
                        {rep.imageUrl && (
                          <div className="space-y-3">
                            <h4 className="font-semibold text-slate-300 text-xs uppercase tracking-wider flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                              Visual Evidence
                            </h4>
                            <div className="bg-slate-900/50 p-2 rounded-2xl border border-white/5 inline-block overflow-hidden max-w-full">
                              <img 
                                src={rep.imageUrl} 
                                alt="Visual evidence uploaded by reporter" 
                                className="max-h-64 object-cover rounded-xl"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                          </div>
                        )}

                        {/* Location Coordinate reference */}
                        <div className="flex items-center justify-between bg-slate-900/50 px-5 py-4 rounded-2xl border border-white/5">
                          <div className="text-sm">
                            <span className="text-slate-400 block uppercase font-semibold text-[10px] tracking-wider mb-0.5">Coordinates</span>
                            <span className="font-medium text-slate-200 font-mono">{rep.latitude.toFixed(5)}, {rep.longitude.toFixed(5)}</span>
                          </div>
                          <button 
                            id={`btn-fly-map-${rep.id}`}
                            onClick={() => onFocusOnMap(rep)}
                            className="btn-premium px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold tracking-wide border border-white/10 flex items-center gap-2"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            Show on Map
                          </button>
                        </div>
                      </div>

                      {/* Right: Gemini Auditor Intelligence Panel */}
                      <div className="md:col-span-5 space-y-4">
                        <div className="glass-panel rounded-2xl p-6 relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                          <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-white/5 relative z-10">
                            <Cpu className="h-5 w-5 text-indigo-400" />
                            <h4 className="font-semibold tracking-wider text-xs text-white uppercase">Gemini AI Audit</h4>
                          </div>

                          {rep.aiAnalysis ? (
                            <div className="space-y-5 text-sm relative z-10">
                              {/* Classified Info */}
                              <div className="grid grid-cols-2 gap-3 bg-slate-900/50 p-4 rounded-2xl border border-white/5">
                                <div>
                                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider mb-1">AI Category</span>
                                  <span className="font-medium text-slate-200">{rep.aiAnalysis.classifiedCategory}</span>
                                </div>
                                <div>
                                  <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider mb-1">AI Severity</span>
                                  <span className="font-medium text-amber-400 capitalize">{rep.aiAnalysis.suggestedPriority}</span>
                                </div>
                              </div>

                              {/* Evidence verification */}
                              <div className="space-y-2">
                                <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider">Evidence Status</span>
                                <div className="flex items-center gap-2 mb-2">
                                  <span className={`h-2 w-2 rounded-full ${rep.aiAnalysis.isEvidenceVerified ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" : "bg-rose-500"}`} />
                                  <span className="font-medium text-slate-200 text-xs">
                                    {rep.aiAnalysis.isEvidenceVerified ? "Visual Verification Passed" : "Inconclusive Image Data"}
                                  </span>
                                </div>
                                <p className="text-slate-300 text-xs leading-relaxed bg-slate-900/30 p-3 rounded-xl border border-white/5">
                                  {rep.aiAnalysis.evidenceNotes}
                                </p>
                              </div>

                              {/* Multilingual Translation Block */}
                              {rep.aiAnalysis.detectedLanguage && rep.aiAnalysis.detectedLanguage !== "English" && (
                                <div className="bg-slate-900/40 p-4 rounded-xl border border-white/5 space-y-2">
                                  <span className="text-slate-400 text-[10px] font-semibold block uppercase tracking-wider">
                                    Translation ({rep.aiAnalysis.detectedLanguage} → EN)
                                  </span>
                                  <p className="text-slate-300 text-xs leading-relaxed italic">
                                    "{rep.aiAnalysis.translatedDescription}"
                                  </p>
                                </div>
                              )}

                              {/* Reasoning Deep Dive */}
                              <div className="pt-2">
                                <span className="text-slate-400 block text-[10px] uppercase tracking-wider font-semibold mb-2">
                                  Reasoning Trace
                                </span>
                                <div className="max-h-40 overflow-y-auto text-slate-400 bg-slate-900/60 p-4 rounded-xl border border-white/5 text-[11px] leading-relaxed whitespace-pre-wrap font-mono scrollbar-thin">
                                  {rep.aiAnalysis.reasoning}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <p className="text-slate-400 text-sm italic relative z-10 flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                              Pending AI analysis...
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Department Official Controls Block */}
                    <div className="glass-card rounded-3xl p-6 space-y-5 mt-6">
                      <h4 className="font-semibold text-white text-sm tracking-wide flex items-center gap-2">
                        <Shield className="h-4 w-4 text-blue-400" />
                        Municipal Action Center
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
                        {/* Status Select */}
                        <div className="md:col-span-3 space-y-2">
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">Progress Status</label>
                          <select
                            id={`select-status-${rep.id}`}
                            value={tempStatus}
                            onChange={(e) => setTempStatus(e.target.value)}
                            className="w-full text-sm bg-slate-900/50 border border-white/10 px-4 py-3 rounded-2xl text-slate-200 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all appearance-none cursor-pointer"
                            style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px top 50%', backgroundSize: '10px auto' }}
                          >
                            <option value="submitted">Submitted</option>
                            <option value="under_review">Under Review</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </div>

                        {/* Dispatch Notes */}
                        <div className="md:col-span-6 space-y-2">
                          <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">Official Dispatch Notes</label>
                          <input
                            id={`input-notes-${rep.id}`}
                            type="text"
                            placeholder="e.g., Road crew dispatched, expected completion in 48 hours."
                            value={tempNotes}
                            onChange={(e) => setTempNotes(e.target.value)}
                            className="w-full text-sm bg-slate-900/50 border border-white/10 px-4 py-3 rounded-2xl text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all"
                          />
                        </div>

                        {/* Save Trigger */}
                        <div className="md:col-span-3">
                          <button
                            id={`btn-save-notes-${rep.id}`}
                            type="button"
                            onClick={() => handleUpdateStatusAndNotes(rep.id)}
                            disabled={updatingId === rep.id}
                            className="btn-premium w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white text-xs font-semibold tracking-widest rounded-2xl transition-all flex items-center justify-center gap-2"
                          >
                            {updatingId === rep.id ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                SAVING...
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                COMMIT UPDATE
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
}
