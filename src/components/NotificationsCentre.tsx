import React from "react";
import { SystemNotification } from "../types";
import { Bell, Clock, Info, ShieldCheck, Mail, Check } from "lucide-react";

interface NotificationsCentreProps {
  notifications: SystemNotification[];
  onClearNotifications: () => void;
}

export default function NotificationsCentre({ notifications, onClearNotifications }: NotificationsCentreProps) {
  const unreadCount = notifications.filter(n => !n.read).length;

  const getIcon = (type: string) => {
    switch (type) {
      case "status_update":
        return <ShieldCheck className="h-4 w-4 text-emerald-600" />;
      case "ai_analysis":
        return <Bell className="h-4 w-4 text-purple-600" />;
      default:
        return <Info className="h-4 w-4 text-blue-600" />;
    }
  };

  const getBg = (type: string, read: boolean) => {
    if (read) return "bg-slate-900/30 border border-white/5";
    switch (type) {
      case "status_update":
        return "bg-emerald-500/10 border border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.1)]";
      case "ai_analysis":
        return "bg-purple-500/10 border border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.1)]";
      default:
        return "bg-blue-500/10 border border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]";
    }
  };

  return (
    <div className="glass-card rounded-3xl p-6 sm:p-8 max-w-xl mx-auto my-4 space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-5">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center border border-blue-500/30">
              <Bell className="h-5 w-5 text-blue-400" />
            </div>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 bg-rose-500 text-[10px] font-bold text-white rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(244,63,94,0.5)]">
                {unreadCount}
              </span>
            )}
          </div>
          <h3 className="font-semibold text-white text-lg tracking-wide">Alert Center</h3>
        </div>

        {unreadCount > 0 && (
          <button
            id="btn-clear-notifications"
            onClick={onClearNotifications}
            className="text-xs text-slate-400 hover:text-white font-medium uppercase tracking-wider flex items-center gap-1.5 transition-colors px-3 py-1.5 rounded-full hover:bg-white/5"
          >
            <Check className="h-4 w-4" />
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-[350px] overflow-y-auto space-y-3 pr-2 scrollbar-thin">
        {notifications.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm font-medium bg-slate-900/30 rounded-2xl border border-white/5">
            You're all caught up. No new notifications.
          </div>
        ) : (
          notifications.map((not) => (
            <div
              key={not.id}
              className={`p-4 rounded-2xl transition-all duration-300 hover:bg-slate-800/60 ${getBg(not.type, not.read)}`}
            >
              <div className="flex items-start gap-4">
                <div className="mt-0.5 shrink-0 bg-white/10 p-2 rounded-full border border-white/10 shadow-sm">
                  {getIcon(not.type)}
                </div>
                
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-200 tracking-wide truncate">{not.reportTitle}</span>
                    <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1.5 shrink-0 uppercase tracking-wider">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(not.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  
                  <p className="text-sm text-slate-400 leading-relaxed">{not.message}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="bg-slate-900/40 p-5 rounded-2xl text-[13px] text-slate-400 leading-relaxed border border-white/5 shadow-inner">
        <span className="font-semibold text-slate-300 uppercase tracking-wider block mb-1">Real-time Synchronization</span>
        Our Express layer automatically compiles real-time change-feeds. As officials alter a case state, clients receive instant push notifications without requiring manual browser reloads.
      </div>
    </div>
  );
}
