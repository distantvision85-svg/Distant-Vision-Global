import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, X, Database, Shield, Radio, MapPin } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  homeCountry: string;
  setHomeCountry: (country: string) => void;
  activeLayers: Record<string, boolean>;
  toggleLayer: (layer: string) => void;
}

export default function SettingsModal({ isOpen, onClose, homeCountry, setHomeCountry, activeLayers, toggleLayer }: SettingsModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-slate-900 border border-slate-700 rounded-lg shadow-2xl w-full max-w-md overflow-hidden font-mono flex flex-col max-h-[90vh]"
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950 shrink-0">
              <h2 className="text-lg font-bold text-slate-200 uppercase tracking-widest flex items-center gap-2">
                <Settings className="w-5 h-5 text-cyan-500" /> System Configuration
              </h2>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6 text-sm text-slate-300 overflow-y-auto">
              <div className="space-y-3">
                <h3 className="text-cyan-500 font-bold uppercase tracking-wider text-xs flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Regional Context
                </h3>
                <div className="space-y-1">
                  <span className="text-xs">Home Country (Contextual Analysis)</span>
                  <select 
                    value={homeCountry}
                    onChange={(e) => setHomeCountry(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-slate-300 outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="United States of America">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="France">France</option>
                    <option value="Germany">Germany</option>
                    <option value="Japan">Japan</option>
                    <option value="Australia">Australia</option>
                    <option value="Canada">Canada</option>
                    <option value="South Korea">South Korea</option>
                    <option value="India">India</option>
                    <option value="Brazil">Brazil</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-cyan-500 font-bold uppercase tracking-wider text-xs flex items-center gap-2">
                  <Database className="w-4 h-4" /> Data Layers
                </h3>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.seismic} onChange={() => toggleLayer('seismic')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Seismic Anomalies (USGS)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.satellites} onChange={() => toggleLayer('satellites')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Active Satellites (CelesTrak)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.flights} onChange={() => toggleLayer('flights')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Real-Time Flights (OpenSky)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.wildfires} onChange={() => toggleLayer('wildfires')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Wildfires (NASA EONET)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.storms} onChange={() => toggleLayer('storms')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Severe Storms (NASA EONET)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.volcanoes} onChange={() => toggleLayer('volcanoes')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Volcanoes (NASA EONET)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.gravity} onChange={() => toggleLayer('gravity')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Gravity Anomalies (EGM96 Approx)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.magnetic} onChange={() => toggleLayer('magnetic')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Magnetic Field (Dipole Model)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.weather} onChange={() => toggleLayer('weather')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Live Weather Radar (RainViewer)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.marine} onChange={() => toggleLayer('marine')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Marine Traffic (Global Shipping)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.aqi} onChange={() => toggleLayer('aqi')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Global Air Quality (OpenAQ)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.gdelt} onChange={() => toggleLayer('gdelt')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Global Events (GDELT Project)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.aiIntelligence} onChange={() => toggleLayer('aiIntelligence')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span className="text-cyan-400 font-bold">AI Intelligence (Multi-Agent Scan)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.cameras} onChange={() => toggleLayer('cameras')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span className="text-pink-400 font-bold">Live Visuals (Public Webcams)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.traffic} onChange={() => toggleLayer('traffic')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span className="text-emerald-400 font-bold">Real-Time Traffic (Global)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.dayNight} onChange={() => toggleLayer('dayNight')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Day/Night Terminator</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.backRoads} onChange={() => toggleLayer('backRoads')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Back-roads Map Data (OSM)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.railways} onChange={() => toggleLayer('railways')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Global Railway Network (ORM)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.seamarks} onChange={() => toggleLayer('seamarks')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Sea Navigation Marks (OSM)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.humanitarian} onChange={() => toggleLayer('humanitarian')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Humanitarian Map (HOT)</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={activeLayers.nuclear} onChange={() => toggleLayer('nuclear')} className="accent-cyan-500 w-4 h-4 bg-slate-800 border-slate-700 rounded" />
                  <span>Nuclear Facilities (Strategic)</span>
                </label>
              </div>

              <div className="space-y-3">
                <h3 className="text-cyan-500 font-bold uppercase tracking-wider text-xs flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Threat Detection Thresholds
                </h3>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Sensitivity</span>
                    <span className="text-cyan-500">High</span>
                  </div>
                  <input type="range" min="1" max="100" defaultValue="80" className="w-full accent-cyan-500 cursor-pointer" />
                </div>
              </div>
              
              <div className="space-y-3">
                <h3 className="text-cyan-500 font-bold uppercase tracking-wider text-xs flex items-center gap-2">
                  <Radio className="w-4 h-4" /> Agent Configuration
                </h3>
                <select className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-slate-300 outline-none focus:border-cyan-500 cursor-pointer">
                  <option>Gemini 3.1 Pro (Strategic Analysis)</option>
                  <option>Gemini 3.0 Flash (Rapid Triage)</option>
                </select>
              </div>
            </div>
            <div className="p-4 border-t border-slate-800 bg-slate-950 flex justify-end shrink-0">
              <button onClick={onClose} className="px-4 py-2 bg-cyan-900/50 hover:bg-cyan-800/50 text-cyan-400 border border-cyan-700/50 rounded transition-colors uppercase tracking-wider text-xs font-bold">
                Apply Changes
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
