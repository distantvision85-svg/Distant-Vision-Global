import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BrainCircuit, Terminal, CheckCircle2, Loader2, Globe2, Activity, MessageSquare } from 'lucide-react';
import { AIIntelligenceEvent } from '../services/aiIntelligenceService';

interface AIIntelligencePanelProps {
  isOpen: boolean;
  onClose: () => void;
  logs: string[];
  isScanning: boolean;
  events: AIIntelligenceEvent[];
}

export default function AIIntelligencePanel({ isOpen, onClose, logs, isScanning, events }: AIIntelligencePanelProps) {
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-[500px] z-50 bg-slate-950/95 border border-slate-800 rounded-lg shadow-2xl backdrop-blur-xl overflow-hidden flex flex-col max-h-[70vh]"
        >
          {/* Header */}
          <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-cyan-950/50 rounded border border-cyan-500/30">
                <BrainCircuit className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100 uppercase tracking-widest">AI Global Intelligence Scan</h3>
                <div className="text-[10px] font-mono text-cyan-500 uppercase tracking-widest flex items-center gap-2">
                  {isScanning ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Agents Deploying...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3 h-3" />
                      Scan Complete
                    </>
                  )}
                </div>
              </div>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-100 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* Terminal View */}
            <div className="bg-black/60 border border-slate-800 rounded p-3 font-mono text-[11px] text-emerald-500/90 h-48 overflow-y-auto scrollbar-hide">
              <div className="flex items-center gap-2 mb-2 text-slate-500 border-b border-slate-800 pb-1">
                <Terminal className="w-3 h-3" />
                <span>AGENT_LOGS_STREAM</span>
              </div>
              {logs.map((log, i) => (
                <div key={i} className="mb-1">
                  <span className="text-slate-600 mr-2">[{new Date().toLocaleTimeString()}]</span>
                  {log}
                </div>
              ))}
              <div ref={logEndRef} />
            </div>

            {/* Results */}
            {!isScanning && events.length > 0 && (
              <div className="space-y-4">
                <h4 className="text-[10px] font-mono text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-1">Indexed Intelligence Nodes</h4>
                <div className="grid gap-3">
                  {events.map((event) => (
                    <div key={event.id} className="bg-slate-900/50 border border-slate-800 rounded p-3 hover:border-cyan-900/50 transition-colors group">
                      <div className="flex items-start justify-between mb-2">
                        <h5 className="text-xs font-bold text-slate-200 group-hover:text-cyan-400 transition-colors">{event.title}</h5>
                        <div className="flex gap-1">
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-950/30 text-red-400 border border-red-900/30">
                            Tone: {event.agents.pathos.toneScore}
                          </span>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 mb-3 leading-relaxed">{event.summary}</p>
                      
                      {/* Agent Breakdown */}
                      <div className="grid grid-cols-3 gap-2 border-t border-slate-800 pt-3 mt-1">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-[9px] text-cyan-500 uppercase font-bold">
                            <Globe2 className="w-2.5 h-2.5" /> Chronos
                          </div>
                          <div className="text-[8px] text-slate-500 leading-tight">{event.agents.chronos.eventType}</div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-[9px] text-purple-500 uppercase font-bold">
                            <MessageSquare className="w-2.5 h-2.5" /> Babel
                          </div>
                          <div className="text-[8px] text-slate-500 leading-tight">{event.agents.babel.language}</div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 text-[9px] text-orange-500 uppercase font-bold">
                            <Activity className="w-2.5 h-2.5" /> Pathos
                          </div>
                          <div className="text-[8px] text-slate-500 leading-tight">{event.agents.pathos.impact}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isScanning && (
              <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                <div className="relative">
                  <div className="absolute inset-0 bg-cyan-500/20 blur-2xl rounded-full animate-pulse" />
                  <Loader2 className="w-12 h-12 text-cyan-500 animate-spin relative z-10" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-mono text-slate-300 uppercase tracking-widest">Synthesizing Global Data</p>
                  <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Cross-referencing 100+ language streams...</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
