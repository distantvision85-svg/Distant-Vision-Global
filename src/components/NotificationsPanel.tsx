import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, AlertTriangle, Info, X } from 'lucide-react';

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationsPanel({ isOpen, onClose }: NotificationsPanelProps) {
  const notifications = [
    { id: 1, type: 'alert', message: 'Anomalous troop movement detected near border region.', time: '2 mins ago' },
    { id: 2, type: 'info', message: 'Satellite pass completed. New imagery available for analysis.', time: '15 mins ago' },
    { id: 3, type: 'alert', message: 'Elevated cyber activity originating from known threat actors.', time: '1 hour ago' },
    { id: 4, type: 'info', message: 'System update: OSINT collection algorithms optimized.', time: '3 hours ago' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, x: 20, y: -10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 20, y: -10 }}
            className="fixed top-14 right-4 z-50 w-80 bg-slate-900 border border-slate-700 rounded-lg shadow-2xl overflow-hidden font-mono"
          >
            <div className="flex items-center justify-between p-3 border-b border-slate-800 bg-slate-950">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-widest flex items-center gap-2">
                <Bell className="w-4 h-4 text-cyan-500" /> Alerts & Logs
              </h3>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-2 space-y-2">
              {notifications.map(notif => (
                <div key={notif.id} className="p-3 bg-slate-950/50 border border-slate-800 rounded flex gap-3 items-start">
                  {notif.type === 'alert' ? (
                    <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-xs text-slate-300 leading-relaxed">{notif.message}</p>
                    <p className="text-[10px] text-slate-500 mt-1">{notif.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
