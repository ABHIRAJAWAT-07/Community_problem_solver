import React, { useState, useRef } from "react";
import { MapPin, Camera, AlertTriangle, User, UserX, Upload, Loader2, CheckCircle } from "lucide-react";
import { CivicReport } from "../types";

interface ReportFormProps {
  onReportSubmitted: (newReport: CivicReport) => void;
  onTabChange: (tab: string) => void;
}

const SEATTLE_HOTSPOTS = [
  { name: "Downtown Seattle (Pine St & 5th Ave)", lat: 47.6111, lng: -122.3364 },
  { name: "Space Needle Area (Broad St)", lat: 47.6205, lng: -122.3493 },
  { name: "Pike Place Market", lat: 47.6097, lng: -122.3422 },
  { name: "Capitol Hill (Broadway & Denny)", lat: 47.6083, lng: -122.3278 },
  { name: "University District", lat: 47.6621, lng: -122.3138 }
];

export default function ReportForm({ onReportSubmitted, onTabChange }: ReportFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Pothole");
  const [reporterName, setReporterName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  
  // Geolocation
  const [latitude, setLatitude] = useState<number>(47.6111);
  const [longitude, setLongitude] = useState<number>(-122.3364);
  const [locationName, setLocationName] = useState("Pine St & 5th Ave, Seattle, WA");
  const [gpsLoading, setGpsLoading] = useState(false);

  // Image Upload
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<CivicReport | null>(null);

  // Handle Geolocation Detection
  const handleAutoDetectLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocationName(`Gps Coords: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`);
        setGpsLoading(false);
      },
      (error) => {
        console.error("GPS error:", error);
        alert("Unable to retrieve location automatically. Setting default Seattle coordinates.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleHotspotSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const spot = SEATTLE_HOTSPOTS.find(h => h.name === e.target.value);
    if (spot) {
      setLatitude(spot.lat);
      setLongitude(spot.lng);
      setLocationName(spot.name);
    }
  };

  // Convert image to base64
  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload a valid image file.");
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  // Submit Report
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Please specify a title for the issue.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title,
        description,
        category,
        latitude,
        longitude,
        locationName,
        imageUrl: imagePreview,
        reporterName: isAnonymous ? "Anonymous Citizen" : (reporterName || "Jane Doe"),
        isAnonymous
      };

      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error("Failed to submit report");
      }

      const freshReport: CivicReport = await res.json();
      setSubmittedReport(freshReport);
      onReportSubmitted(freshReport);
      
      // Clear Form
      setTitle("");
      setDescription("");
      setImageFile(null);
      setImagePreview(null);
      setReporterName("");
      setSubmitSuccess(true);
    } catch (err) {
      console.error(err);
      alert("Submission error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitSuccess && submittedReport) {
    return (
      <div id="submission-success-card" className="glass-card p-10 text-center max-w-2xl mx-auto my-8 animate-fade-in rounded-3xl">
        <div className="mx-auto flex items-center justify-center h-20 w-20 bg-emerald-500/10 rounded-full shadow-[0_0_30px_rgba(16,185,129,0.2)] mb-6">
          <CheckCircle className="h-10 w-10 text-emerald-400" />
        </div>
        <h2 className="text-3xl font-bold text-white tracking-tight mb-3">Report Filed Successfully</h2>
        <p className="text-slate-400 mb-8 max-w-md mx-auto text-sm font-medium leading-relaxed">
          Your civic report has been registered. Our automated <strong className="text-indigo-400">Gemini AI Engine</strong> has successfully processed your inputs.
        </p>

        {/* AI Action Summary Badge */}
        <div className="bg-slate-900/40 rounded-2xl p-6 mb-8 text-left border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-10 -mt-10" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2 border-b border-white/5 pb-3 relative z-10">
            <Cpu className="h-4 w-4 text-indigo-400" />
            Instant AI Auditing Logs
          </h4>
          <div className="grid grid-cols-2 gap-4 mb-5 text-sm relative z-10">
            <div>
              <span className="text-slate-500 block uppercase tracking-wider text-[10px] font-semibold mb-1">Classified Category</span>
              <span className="font-medium text-slate-200">{submittedReport.category}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase tracking-wider text-[10px] font-semibold mb-1">Calculated Priority</span>
              <span className="capitalize font-medium inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] border" style={{
                backgroundColor: submittedReport.priority === 'critical' ? 'rgba(244,63,94,0.1)' : submittedReport.priority === 'high' ? 'rgba(249,115,22,0.1)' : submittedReport.priority === 'medium' ? 'rgba(59,130,246,0.1)' : 'rgba(34,197,94,0.1)',
                color: submittedReport.priority === 'critical' ? '#fb7185' : submittedReport.priority === 'high' ? '#fb923c' : submittedReport.priority === 'medium' ? '#60a5fa' : '#4ade80',
                borderColor: submittedReport.priority === 'critical' ? 'rgba(244,63,94,0.2)' : submittedReport.priority === 'high' ? 'rgba(249,115,22,0.2)' : submittedReport.priority === 'medium' ? 'rgba(59,130,246,0.2)' : 'rgba(34,197,94,0.2)'
              }}>
                {submittedReport.priority}
              </span>
            </div>
          </div>
          {submittedReport.aiAnalysis && (
            <div className="text-sm text-slate-300 border-t border-white/5 pt-4 relative z-10 space-y-4">
              <div>
                <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px] block mb-2">Evidence Analysis Note</span>
                <p className="italic bg-slate-900/50 p-3.5 rounded-xl border border-white/5 text-xs leading-relaxed">{submittedReport.aiAnalysis.evidenceNotes}</p>
              </div>
              {submittedReport.aiAnalysis.detectedLanguage !== "English" && (
                <div>
                  <span className="font-semibold text-slate-400 uppercase tracking-wider text-[10px] block mb-2">Multilingual Translation ({submittedReport.aiAnalysis.detectedLanguage} → English)</span>
                  <p className="italic bg-slate-900/50 p-3.5 rounded-xl border border-white/5 text-xs leading-relaxed">{submittedReport.aiAnalysis.translatedDescription}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            id="btn-new-report"
            onClick={() => setSubmitSuccess(false)}
            className="btn-premium px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold tracking-wide text-sm rounded-2xl transition flex items-center justify-center"
          >
            File Another Report
          </button>
          <button
            id="btn-goto-map"
            onClick={() => onTabChange("map")}
            className="btn-premium px-6 py-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-semibold tracking-wide text-sm rounded-2xl transition flex items-center justify-center"
          >
            View on Public Map
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-6xl mx-auto my-4">
      {/* Introduction Guidance */}
      <div className="lg:col-span-4 space-y-6">
        <div className="glass-panel text-white rounded-3xl p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
          <h3 className="text-xl font-bold tracking-wide mb-4 text-white relative z-10">Civic AI Assistant</h3>
          <p className="text-slate-300 text-sm leading-relaxed mb-6 font-medium relative z-10">
            Welcome to the future of public works. Report street failures, sanitation problems, or utility issues directly to your municipal services department.
          </p>
          
          <div className="space-y-5 text-sm text-slate-300 font-medium relative z-10">
            <div className="flex items-start gap-4">
              <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0 font-bold mt-0.5 text-xs shadow-sm shadow-blue-500/20">1</span>
              <span className="leading-relaxed">Upload photos to automatically verify evidence, speed up processing, and prevent fraudulent reports.</span>
            </div>
            <div className="flex items-start gap-4">
              <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0 font-bold mt-0.5 text-xs shadow-sm shadow-indigo-500/20">2</span>
              <span className="leading-relaxed">Our integrated <strong className="text-indigo-300 font-semibold">Gemini AI model</strong> analyzes descriptions in any major language.</span>
            </div>
            <div className="flex items-start gap-4">
              <span className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center shrink-0 font-bold mt-0.5 text-xs shadow-sm shadow-purple-500/20">3</span>
              <span className="leading-relaxed">The platform automatically sets severity priority, extracts text logs from road signs, and dispatches field crews.</span>
            </div>
          </div>
        </div>

        {/* Civic Tech Pledge */}
        <div className="glass-card rounded-3xl p-7 space-y-4">
          <h4 className="font-semibold text-slate-200 tracking-wide flex items-center gap-2.5 text-sm">
            <UserX className="h-5 w-5 text-blue-400" />
            Privacy Protection Pledge
          </h4>
          <p className="text-sm text-slate-400 leading-relaxed font-medium">
            Citizens can file reports entirely anonymously. We do not track or persist browser identity or device fingerprints for anonymous reports. Your civil rights are built directly into our technical infrastructure.
          </p>
        </div>
      </div>

      {/* Main Submission Form */}
      <form id="civic-report-form" onSubmit={handleSubmit} className="lg:col-span-8 glass-card rounded-3xl p-6 sm:p-10 space-y-8">
        <h2 className="text-2xl font-bold text-white tracking-wide border-b border-white/10 pb-5">Report Local Civic Issue</h2>
        
        {/* Title Input */}
        <div className="space-y-2">
          <label htmlFor="input-title" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            What is the issue? <span className="text-blue-500">*</span>
          </label>
          <input
            id="input-title"
            type="text"
            required
            placeholder="e.g. Broken water valve, Deep potholes blocking traffic, Trash heap in play park"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-3 bg-slate-900/50 border border-white/10 rounded-2xl focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 text-sm text-slate-200 placeholder-slate-500 transition-all shadow-inner"
          />
        </div>

        {/* Description Input */}
        <div className="space-y-2">
          <label htmlFor="input-description" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Describe the problem
          </label>
          <textarea
            id="input-description"
            rows={4}
            placeholder="Provide any additional details or landmarks. Feel free to report in your native language (e.g., Español, Français, Deutsch, etc.) - our Gemini AI agent translates it automatically!"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-3 bg-slate-900/50 border border-white/10 rounded-2xl focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 text-sm text-slate-200 placeholder-slate-500 transition-all shadow-inner resize-y"
          />
        </div>

        {/* Grid for Category, Anonymous Status & Reporter Name */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Category Input */}
          <div className="space-y-2">
            <label htmlFor="select-category" className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Preliminary Category
            </label>
            <select
              id="select-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 bg-slate-900/50 border border-white/10 rounded-2xl text-slate-200 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 text-sm transition-all shadow-inner appearance-none pr-10 cursor-pointer"
              style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px top 50%', backgroundSize: '10px auto' }}
            >
              <option value="Pothole">Pothole / Road Damage</option>
              <option value="Sanitation">Sanitation / Overflow Trash</option>
              <option value="Power Outage">Power Outage / Broken Lamps</option>
              <option value="Water Leak">Water Leak / Drainage Spill</option>
              <option value="Public Safety">Public Safety / Hazard</option>
              <option value="Other">Other / General Request</option>
            </select>
            <p className="text-[10px] text-slate-500 mt-1.5 uppercase tracking-wider font-semibold">Our AI Engine will verify and refine this category.</p>
          </div>

          {/* Reporter Auth Fields */}
          <div className="space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Reporter Identity</span>
            
            <div className="flex items-center gap-4 py-1.5">
              <label className="relative flex items-center gap-3 cursor-pointer text-sm font-medium tracking-wide text-slate-300 hover:text-white transition">
                <input
                  id="chk-anonymous"
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => {
                    setIsAnonymous(e.target.checked);
                    if (e.target.checked) setReporterName("");
                  }}
                  className="w-4.5 h-4.5 rounded bg-slate-900/50 border border-white/20 text-blue-500 focus:ring-blue-500 focus:ring-offset-slate-900 focus:ring-2 cursor-pointer transition-all"
                />
                Report Anonymously
              </label>
            </div>

            {!isAnonymous && (
              <input
                id="input-reporter-name"
                type="text"
                placeholder="Your Name (e.g. Jameson Carter)"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-900/50 border border-white/10 rounded-2xl focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 text-sm text-slate-200 placeholder-slate-500 transition-all shadow-inner"
              />
            )}
          </div>
        </div>

        {/* Location Picker Section */}
        <div className="bg-slate-900/40 rounded-3xl p-6 border border-white/5 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                <MapPin className="h-4 w-4 text-blue-400" />
              </div>
              <span className="text-sm font-semibold tracking-wide text-slate-200">Geotag Location Pin</span>
            </div>
            
            <button
              id="btn-gps-detect"
              type="button"
              onClick={handleAutoDetectLocation}
              disabled={gpsLoading}
              className="btn-premium px-4 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/10 text-xs font-semibold tracking-wide rounded-xl inline-flex items-center gap-2 transition disabled:opacity-50 cursor-pointer"
            >
              {gpsLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" /> : <MapPin className="h-3.5 w-3.5" />}
              Use Device GPS
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Hotspot select to quickly test different locations */}
            <div className="md:col-span-6 space-y-1.5">
              <label htmlFor="select-hotspot" className="block text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Or Quick-Select Hotspot</label>
              <select
                id="select-hotspot"
                onChange={handleHotspotSelect}
                defaultValue="Downtown Seattle (Pine St & 5th Ave)"
                className="w-full px-4 py-2.5 rounded-2xl border border-white/10 bg-slate-900/50 text-slate-300 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all appearance-none cursor-pointer"
                style={{ backgroundImage: "url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2394a3b8%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px top 50%', backgroundSize: '10px auto' }}
              >
                {SEATTLE_HOTSPOTS.map((h) => (
                  <option key={h.name} value={h.name}>{h.name}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="block text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Latitude</label>
              <input
                id="input-lat"
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-2xl border border-white/10 bg-slate-900/50 text-slate-300 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all font-mono"
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="block text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Longitude</label>
              <input
                id="input-lng"
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-2xl border border-white/10 bg-slate-900/50 text-slate-300 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="input-location-name" className="block text-slate-400 text-[10px] font-semibold uppercase tracking-wider">Location Reference Address Name</label>
            <input
              id="input-location-name"
              type="text"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl border border-white/10 bg-slate-900/50 text-slate-200 text-sm focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition-all"
            />
          </div>
        </div>

        {/* Photo Upload with Drag and Drop Support */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Upload Visual Evidence (Photo)
          </label>
          <div
            id="drag-drop-zone"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center min-h-[160px] ${
              isDragging
                ? "border-blue-400 bg-blue-500/5 shadow-[0_0_20px_rgba(59,130,246,0.1)]"
                : "border-white/20 hover:border-blue-400/50 bg-slate-900/30 hover:bg-slate-900/50"
            }`}
          >
            <input
              id="file-photo-input"
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            {imagePreview ? (
              <div className="relative group max-w-sm w-full mx-auto">
                <img
                  src={imagePreview}
                  alt="Civic evidence preview"
                  className="rounded-2xl w-full h-auto max-h-64 object-cover border border-white/10 shadow-lg"
                />
                <button
                  id="btn-remove-photo"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur hover:bg-rose-500 text-white rounded-full p-2 text-xs font-semibold tracking-wide transition-all shadow-lg opacity-0 group-hover:opacity-100 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-3 flex flex-col items-center">
                <div className="flex items-center justify-center h-14 w-14 bg-white/5 rounded-2xl text-blue-400 mb-2 border border-white/5 shadow-sm group-hover:scale-110 transition-transform">
                  <Upload className="h-6 w-6" />
                </div>
                <div className="text-sm tracking-wide font-medium text-slate-300">
                  <span className="text-blue-400 hover:text-blue-300 transition-colors">Click to browse</span> or drag and drop
                </div>
                <p className="text-xs text-slate-500 font-medium">PNG, JPG or JPEG up to 10MB</p>
              </div>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-4">
          <button
            id="btn-submit-report"
            type="submit"
            disabled={isSubmitting}
            className="btn-premium w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:from-slate-700 disabled:to-slate-700 text-white font-semibold tracking-widest uppercase rounded-2xl text-sm transition-all flex items-center justify-center gap-3 cursor-pointer shadow-lg shadow-blue-500/20"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Gemini AI Auditing (Thinking Mode: HIGH)...
              </>
            ) : (
              <>
                <Camera className="h-5 w-5" />
                File Verified Report & Analyze with Gemini
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
