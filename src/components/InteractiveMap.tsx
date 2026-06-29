import React, { useEffect, useRef, useState } from "react";
import { CivicReport } from "../types";
import { Filter, MapPin, ZoomIn, Shield, Navigation, AlertCircle } from "lucide-react";

interface InteractiveMapProps {
  reports: CivicReport[];
  onFocusReport?: CivicReport | null;
}

export default function InteractiveMap({ reports, onFocusReport }: InteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersGroupRef = useRef<any>(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [leafletError, setLeafletError] = useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedPriority, setSelectedPriority] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Local report lists matching filters
  const filteredReports = reports.filter((report) => {
    const matchesCategory = selectedCategory === "all" || report.category === selectedCategory;
    const matchesPriority = selectedPriority === "all" || report.priority === selectedPriority;
    const matchesStatus = selectedStatus === "all" || report.status === selectedStatus;
    return matchesCategory && matchesPriority && matchesStatus;
  });

  // 1. Dynamic Script Injection for Leaflet
  useEffect(() => {
    // If already loaded
    if ((window as any).L) {
      setLeafletLoaded(true);
      return;
    }

    let isMounted = true;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => {
      if (isMounted) {
        setLeafletLoaded(true);
      }
    };
    script.onerror = () => {
      if (isMounted) {
        setLeafletError(true);
      }
    };
    document.body.appendChild(script);

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Map Initialization
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;

    const L = (window as any).L;
    if (!L) return;

    // Destroy existing map instance to prevent duplicate bindings
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Default center around Seattle WA
    const initialLat = onFocusReport?.latitude || 47.6111;
    const initialLng = onFocusReport?.longitude || -122.3364;

    const map = L.map(mapContainerRef.current).setView([initialLat, initialLng], 13);
    mapInstanceRef.current = map;

    // OSM Tile layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Group layer for markers so we can wipe and rebuild them dynamically
    markersGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [leafletLoaded]);

  // 3. Render / Update Pins dynamically on map whenever filter list or report list updates
  useEffect(() => {
    const L = (window as any).L;
    if (!leafletLoaded || !L || !mapInstanceRef.current || !markersGroupRef.current) return;

    // Clear existing markers
    markersGroupRef.current.clearLayers();

    // Map color coding of priorities
    const getColorForPriority = (priority: string) => {
      switch (priority) {
        case "critical": return "#DC2626"; // red
        case "high": return "#EA580C"; // orange
        case "medium": return "#2563EB"; // blue
        default: return "#16A34A"; // green
      }
    };

    filteredReports.forEach((rep) => {
      const pinColor = getColorForPriority(rep.priority);
      
      // Creating custom visual marker pins using leaflet divIcon - Premium Rounded Pin
      const markerHtmlStyles = `
        background-color: ${pinColor};
        width: 1.5rem;
        height: 1.5rem;
        display: block;
        left: -0.75rem;
        top: -0.75rem;
        position: relative;
        border-radius: 50%;
        border: 2px solid rgba(255, 255, 255, 0.8);
        box-shadow: 0 4px 12px rgba(0,0,0,0.4), 0 0 0 4px ${pinColor}33;
        transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      `;

      const icon = L.divIcon({
        className: "custom-pin-marker",
        iconAnchor: [0, 6],
        popupAnchor: [0, -12],
        html: `<span style="${markerHtmlStyles}" />`
      });

      // Category and Status labels
      const statusLabels: Record<string, string> = {
        submitted: "Submitted",
        under_review: "Under Review",
        in_progress: "In Progress",
        resolved: "Resolved"
      };

      const popupHtml = `
        <div style="font-family: 'Inter', sans-serif; padding: 6px; min-width: 180px;">
          <h4 style="margin: 0 0 6px; font-size: 14px; font-weight: 600; color: #0F172A; letter-spacing: -0.2px;">${rep.title}</h4>
          <p style="margin: 0 0 10px; font-size: 12px; color: #475569; max-height: 48px; overflow: hidden; text-overflow: ellipsis; line-height: 1.4;">${rep.description}</p>
          <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px;">
            <span style="font-size: 10px; padding: 2px 8px; background: #F1F5F9; color: #475569; border-radius: 12px; font-weight: 500;">${rep.category}</span>
            <span style="font-size: 10px; padding: 2px 8px; background: ${pinColor}15; color: ${pinColor}; font-weight: 600; text-transform: uppercase; border-radius: 12px; border: 1px solid ${pinColor}30;">${rep.priority}</span>
          </div>
          <div style="border-top: 1px solid #E2E8F0; padding-top: 8px; font-size: 11px; display: flex; justify-content: space-between; align-items: center;">
            <span style="color: #64748B; font-weight: 500;">Status</span>
            <span style="font-weight: 600; color: ${rep.status === 'resolved' ? '#10B981' : '#0F172A'}">${(statusLabels[rep.status] || rep.status)}</span>
          </div>
        </div>
      `;

      const marker = L.marker([rep.latitude, rep.longitude], { icon })
        .bindPopup(popupHtml)
        .addTo(markersGroupRef.current);
    });
  }, [leafletLoaded, filteredReports]);

  // 4. Focus trigger: center map if official/citizen focuses on a single card
  useEffect(() => {
    if (!leafletLoaded || !mapInstanceRef.current || !onFocusReport) return;
    mapInstanceRef.current.setView([onFocusReport.latitude, onFocusReport.longitude], 15);
  }, [leafletLoaded, onFocusReport]);

  const handleFlyTo = (rep: CivicReport) => {
    if (!leafletLoaded || !mapInstanceRef.current) return;
    mapInstanceRef.current.setView([rep.latitude, rep.longitude], 15);
  };

  return (
    <div className="glass-panel rounded-3xl overflow-hidden max-w-6xl mx-auto my-4 grid grid-cols-1 lg:grid-cols-12 min-h-[500px]">
      
      {/* Sidebar with filter lists */}
      <div className="lg:col-span-4 border-r border-white/5 bg-slate-900/60 backdrop-blur p-6 flex flex-col h-[550px] lg:h-auto z-10 relative">
        <div className="space-y-4 mb-4">
          <div className="flex items-center gap-2 border-b border-white/10 pb-4">
            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
              <Filter className="h-4 w-4 text-blue-400" />
            </div>
            <h3 className="font-semibold text-white tracking-wide text-sm">Map Filters</h3>
          </div>

          {/* Filter 1: Category */}
          <div className="space-y-1.5">
            <label htmlFor="filter-category" className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">Category</label>
            <select
              id="filter-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs bg-slate-900/50 text-slate-300 px-4 py-2.5 rounded-2xl border border-white/10 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 appearance-none cursor-pointer"
              style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px top 50%', backgroundSize: '10px auto' }}
            >
              <option value="all">All Categories</option>
              <option value="Pothole">Pothole / Road Damage</option>
              <option value="Sanitation">Sanitation / Trash Overflow</option>
              <option value="Power Outage">Power Outage / Lamps</option>
              <option value="Water Leak">Water Leak / Drainage</option>
              <option value="Public Safety">Public Safety</option>
              <option value="Other">Other Issues</option>
            </select>
          </div>

          {/* Filter 2: Priority */}
          <div className="space-y-1.5">
            <label htmlFor="filter-priority" className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">Severity</label>
            <select
              id="filter-priority"
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="w-full text-xs bg-slate-900/50 text-slate-300 px-4 py-2.5 rounded-2xl border border-white/10 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 appearance-none cursor-pointer"
              style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px top 50%', backgroundSize: '10px auto' }}
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Filter 3: Status */}
          <div className="space-y-1.5">
            <label htmlFor="filter-status" className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">Resolution Status</label>
            <select
              id="filter-status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-xs bg-slate-900/50 text-slate-300 px-4 py-2.5 rounded-2xl border border-white/10 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 appearance-none cursor-pointer"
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

        {/* Dynamic pinned list */}
        <div className="flex-1 overflow-y-auto space-y-3 border-t border-white/10 pt-4 scrollbar-thin">
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-2">
            <span>List of Issues ({filteredReports.length})</span>
            <span>Click to Focus</span>
          </div>

          {filteredReports.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs bg-slate-900/30 rounded-2xl border border-white/5 font-medium">
              No matching records.
            </div>
          ) : (
            filteredReports.map((r) => (
              <div
                key={r.id}
                onClick={() => handleFlyTo(r)}
                className="group cursor-pointer bg-slate-900/40 hover:bg-slate-900/60 rounded-2xl p-4 border border-white/5 hover:border-white/20 transition-all flex items-start gap-3"
              >
                {/* Visual Badge */}
                <span className="w-3 h-3 rounded-full mt-1 shrink-0 shadow-sm" style={{
                  backgroundColor: r.priority === 'critical' ? '#F43F5E' : r.priority === 'high' ? '#F97316' : r.priority === 'medium' ? '#3B82F6' : '#22C55E',
                  boxShadow: `0 0 10px ${r.priority === 'critical' ? '#F43F5E' : r.priority === 'high' ? '#F97316' : r.priority === 'medium' ? '#3B82F6' : '#22C55E'}80`
                }} />
                
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-slate-200 tracking-wide truncate group-hover:text-white transition-colors">{r.title}</h4>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{r.locationName}</p>
                  
                  <div className="flex items-center gap-2 mt-2 text-[10px] font-semibold">
                    <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full border border-white/5">{r.category}</span>
                    <span className="capitalize" style={{
                      color: r.priority === 'critical' ? '#F43F5E' : r.priority === 'high' ? '#F97316' : r.priority === 'medium' ? '#60A5FA' : '#4ADE80'
                    }}>{r.priority}</span>
                  </div>
                </div>

                <div className="text-slate-500 group-hover:text-blue-400 transition-colors shrink-0 self-center">
                  <ZoomIn className="h-5 w-5" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Actual Map Canvas viewport */}
      <div className="lg:col-span-8 relative flex flex-col h-[400px] lg:h-auto border-l border-white/5">
        {leafletError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 text-slate-300 p-6 text-center backdrop-blur z-20">
            <AlertCircle className="h-10 w-10 text-rose-500 mb-3 drop-shadow-md" />
            <h4 className="font-semibold text-white tracking-widest text-sm mb-1">Unable to load maps</h4>
            <p className="text-xs max-w-sm mt-1 text-slate-400">
              Please check your network connection. OpenStreetMap CDN resource calls were rejected.
            </p>
          </div>
        ) : !leafletLoaded ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 text-slate-400 backdrop-blur z-20">
            <span className="animate-spin h-8 w-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full mb-3 shadow-[0_0_15px_rgba(59,130,246,0.3)]" />
            <span className="text-xs font-semibold tracking-wider text-slate-300">Initializing Map Engine...</span>
          </div>
        ) : null}

        <div id="leaflet-map-element" ref={mapContainerRef} className="flex-1 w-full h-full" style={{ zIndex: 1 }} />

        {/* Floating Controls Overlay */}
        <div className="absolute bottom-6 left-6 bg-slate-900/80 backdrop-blur text-white p-4 rounded-2xl z-10 shadow-2xl text-[11px] max-w-xs border border-white/10 pointer-events-none" style={{ zIndex: 10 }}>
          <div className="flex items-center gap-2 font-semibold tracking-wider mb-2">
            <Shield className="h-4 w-4 text-blue-400" />
            <span>Interactive Map Engine</span>
          </div>
          <p className="text-slate-400 leading-relaxed font-medium">
            OSM Geolocation Layer initialized correctly. Click on any report in the left sidebar to fly the camera over instantly.
          </p>
        </div>
      </div>

    </div>
  );
}
