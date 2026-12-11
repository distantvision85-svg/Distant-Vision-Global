import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, Activity, Map, Users, FileText, X } from 'lucide-react';

interface NavigationMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeLayers: Record<string, boolean>;
  toggleLayer: (layer: string) => void;
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export default function NavigationMenu({ isOpen, onClose, activeLayers, toggleLayer, currentTab, onTabChange }: NavigationMenuProps) {
  const navItems = [
    { icon: Map, label: 'Global Overview' },
    { icon: Activity, label: 'Threat Matrix' },
    { icon: Users, label: 'Agent Status' },
    { icon: FileText, label: 'Intelligence Reports' },
  ];

  const layerItems = [
    { id: 'seismic', label: 'Seismic Activity', color: 'text-cyan-500' },
    { id: 'satellites', label: 'Satellite Tracking', color: 'text-cyan-500' },
    { id: 'gdelt', label: 'Global Events (GDELT)', color: 'text-purple-500' },
    { id: 'aiIntelligence', label: 'AI Intelligence', color: 'text-cyan-400' },
    { id: 'cameras', label: 'Live Visuals', color: 'text-pink-400' },
    { id: 'traffic', label: 'Real-Time Traffic', color: 'text-emerald-400' },
    { id: 'weather', label: 'Weather Radar', color: 'text-blue-400' },
    { id: 'wildfires', label: 'Wildfire Alerts', color: 'text-orange-500' },
    { id: 'railways', label: 'Railway Network', color: 'text-slate-400' },
    { id: 'seamarks', label: 'Sea Navigation', color: 'text-blue-500' },
    { id: 'humanitarian', label: 'Humanitarian Map', color: 'text-red-400' },
    { id: 'nuclear', label: 'Nuclear Facilities', color: 'text-yellow-400' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="fixed top-0 left-0 bottom-0 z-50 w-64 bg-slate-900 border-r border-slate-700 shadow-2xl font-mono flex flex-col"
          >
            <div className="h-14 flex items-center justify-between px-4 border-b border-slate-800 bg-slate-950">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-widest flex items-center gap-2">
                <Menu className="w-4 h-4 text-cyan-500" /> Navigation
              </h3>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              <div className="p-4 space-y-2 border-b border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-3 px-2">Main Menu</div>
                {navItems.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => onTabChange(item.label)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded text-sm uppercase tracking-wider transition-colors ${
                      currentTab === item.label 
                        ? 'bg-cyan-950/30 text-cyan-400 border border-cyan-900/50' 
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="p-4 space-y-1">
                <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-3 px-2">Data Layers</div>
                {layerItems.map((layer) => (
                  <button
                    key={layer.id}
                    onClick={() => toggleLayer(layer.id)}
                    className={`w-full flex items-center justify-between px-4 py-2 rounded text-[11px] uppercase tracking-wider transition-colors ${
                      activeLayers[layer.id]
                        ? 'bg-slate-800/50 text-slate-100'
                        : 'text-slate-500 hover:bg-slate-800/30 hover:text-slate-300'
                    }`}
                  >
                    <span className={activeLayers[layer.id] ? layer.color : ''}>{layer.label}</span>
                    <div className={`w-3 h-3 rounded-sm border ${
                      activeLayers[layer.id] 
                        ? `bg-current border-transparent ${layer.color}` 
                        : 'border-slate-700'
                    }`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center">
              Distant-Vision Global v1.0.0
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
