import React from 'react';
import { Users, UserCheck, UserX, Activity, Terminal } from 'lucide-react';
import { motion } from 'framer-motion';

const agents = [
  { id: 'ALPHA-1', name: 'Vision-Node-01', status: 'Active', location: 'London, UK', task: 'Monitoring GDELT feeds', health: 98 },
  { id: 'BETA-2', name: 'Vision-Node-02', status: 'Active', location: 'Tokyo, JP', task: 'Satellite imagery analysis', health: 95 },
  { id: 'GAMMA-3', name: 'Vision-Node-03', status: 'Standby', location: 'New York, US', task: 'Heuristic engine idle', health: 100 },
  { id: 'DELTA-4', name: 'Vision-Node-04', status: 'Active', location: 'Berlin, DE', task: 'Cyber threat monitoring', health: 82 },
  { id: 'EPSILON-5', name: 'Vision-Node-05', status: 'Offline', location: 'Sydney, AU', task: 'Maintenance', health: 0 },
];

export default function AgentStatus() {
  return (
    <div className="flex-1 p-6 bg-slate-950 overflow-y-auto font-mono">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="border-b border-slate-800 pb-6">
          <h2 className="text-2xl font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-3">
            <Users className="w-8 h-8" />
            Active Agent Status
          </h2>
          <p className="text-slate-500 mt-2 text-sm">Real-time status of distributed OSINT processing nodes and field agents.</p>
        </header>

        <div className="grid grid-cols-1 gap-4">
          {agents.map((agent, idx) => (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-slate-900 border border-slate-800 p-4 rounded-lg flex items-center gap-6 hover:border-slate-700 transition-colors"
            >
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                agent.status === 'Active' ? 'bg-emerald-500/10 text-emerald-500' :
                agent.status === 'Standby' ? 'bg-yellow-500/10 text-yellow-500' :
                'bg-red-500/10 text-red-500'
              }`}>
                {agent.status === 'Active' ? <UserCheck className="w-6 h-6" /> : <UserX className="w-6 h-6" />}
              </div>

              <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase mb-1">Agent ID</div>
                  <div className="text-sm font-bold text-slate-200">{agent.id}</div>
                  <div className="text-[10px] text-slate-400">{agent.name}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase mb-1">Status</div>
                  <div className={`text-sm font-bold uppercase ${
                    agent.status === 'Active' ? 'text-emerald-500' :
                    agent.status === 'Standby' ? 'text-yellow-500' :
                    'text-red-500'
                  }`}>{agent.status}</div>
                  <div className="text-[10px] text-slate-400">{agent.location}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase mb-1">Current Task</div>
                  <div className="text-sm text-slate-300 truncate">{agent.task}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase mb-1">System Health</div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${agent.health}%` }} />
                    </div>
                    <span className="text-xs text-slate-400">{agent.health}%</span>
                  </div>
                </div>
              </div>

              <button className="p-2 text-slate-500 hover:text-cyan-400 transition-colors">
                <Terminal className="w-5 h-5" />
              </button>
            </motion.div>
          ))}
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Total Active Nodes', value: '42', icon: Activity },
            { label: 'Network Latency', value: '14ms', icon: Activity },
            { label: 'Uptime (24h)', value: '99.98%', icon: Activity },
          ].map((stat, idx) => (
            <div key={idx} className="bg-slate-900/50 border border-slate-800 p-5 rounded-lg text-center">
              <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">{stat.label}</div>
              <div className="text-2xl font-bold text-slate-200">{stat.value}</div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
