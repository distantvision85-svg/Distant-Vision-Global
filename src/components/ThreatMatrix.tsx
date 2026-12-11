import React from 'react';
import { Shield, AlertTriangle, Activity, Globe } from 'lucide-react';
import { motion } from 'framer-motion';

const regions = [
  { name: 'North America', status: 'Low', score: 12, trend: 'stable' },
  { name: 'Europe', status: 'Elevated', score: 34, trend: 'up' },
  { name: 'Middle East', status: 'High', score: 78, trend: 'up' },
  { name: 'Asia Pacific', status: 'Elevated', score: 45, trend: 'down' },
  { name: 'South America', status: 'Low', score: 18, trend: 'stable' },
  { name: 'Africa', status: 'Elevated', score: 52, trend: 'up' },
];

export default function ThreatMatrix() {
  return (
    <div className="flex-1 p-6 bg-slate-950 overflow-y-auto font-mono">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="border-b border-slate-800 pb-6">
          <h2 className="text-2xl font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-3">
            <Shield className="w-8 h-8" />
            Global Threat Matrix
          </h2>
          <p className="text-slate-500 mt-2 text-sm">Real-time heuristic analysis of regional stability and risk vectors powered by Distant-Vision Global.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {regions.map((region, idx) => (
            <motion.div
              key={region.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-slate-900 border border-slate-800 p-5 rounded-lg hover:border-slate-700 transition-colors group"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-slate-200 font-bold uppercase tracking-wider">{region.name}</h3>
                <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                  region.status === 'Low' ? 'bg-emerald-500/10 text-emerald-500' :
                  region.status === 'Elevated' ? 'bg-yellow-500/10 text-yellow-500' :
                  'bg-red-500/10 text-red-500'
                }`}>
                  {region.status}
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-end justify-between">
                  <div className="text-4xl font-bold text-slate-100">{region.score}</div>
                  <div className="text-[10px] text-slate-500 uppercase mb-1">Risk Index</div>
                </div>

                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${region.score}%` }}
                    className={`h-full ${
                      region.score < 30 ? 'bg-emerald-500' :
                      region.score < 60 ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                  />
                </div>

                <div className="flex justify-between text-[10px] text-slate-500 uppercase">
                  <span className="flex items-center gap-1">
                    <Activity className="w-3 h-3" />
                    Trend: {region.trend}
                  </span>
                  <span className="flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    Active Nodes: {Math.floor(region.score / 5)}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <section className="bg-slate-900/50 border border-slate-800 p-6 rounded-lg">
          <h3 className="text-cyan-500 font-bold uppercase tracking-widest text-sm mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Active Risk Vectors
          </h3>
          <div className="space-y-3">
            {[
              { label: 'Cyber Warfare Activity', value: 'High', color: 'text-red-400' },
              { label: 'Geopolitical Tension Index', value: 'Elevated', color: 'text-yellow-400' },
              { label: 'Resource Scarcity Pressure', value: 'Moderate', color: 'text-slate-400' },
              { label: 'Civil Unrest Probability', value: 'Low', color: 'text-emerald-400' },
            ].map((vector, idx) => (
              <div key={idx} className="flex justify-between items-center py-2 border-b border-slate-800/50 last:border-0">
                <span className="text-xs text-slate-400">{vector.label}</span>
                <span className={`text-xs font-bold uppercase ${vector.color}`}>{vector.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
