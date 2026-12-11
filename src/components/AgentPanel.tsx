import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Activity, Shield, Radio, Crosshair, Database, Eye, X, Cloud, Thermometer, Wind, Droplets, Camera, ExternalLink } from 'lucide-react';
import { ThreatAnalysis } from '../services/intelligence';
import { LiveCamera } from '../services/cameraService';
import { cn } from '../lib/utils';
import { fetchWithCache } from '../utils/storage';

interface AgentPanelProps {
  country: string | null;
  coords?: { lat: number, lng: number } | null;
  threat?: any | null;
  analysis: ThreatAnalysis | null;
  isLoading: boolean;
  onClose?: () => void;
  onDeepScan?: () => void;
  discoveredCameras?: LiveCamera[];
}

export default function AgentPanel({ country, coords, threat, analysis, isLoading, onClose, onDeepScan, discoveredCameras = [] }: AgentPanelProps) {
  const [weather, setWeather] = useState<any>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  useEffect(() => {
    if (coords) {
      setWeatherLoading(true);
      fetchWithCache(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m`, `weather_${coords.lat}_${coords.lng}`, 900000)
        .then(data => {
          if (data && data.current) {
            setWeather(data.current);
          }
        })
        .catch(err => console.error("Failed to fetch weather:", err))
        .finally(() => setWeatherLoading(false));
    } else {
      setWeather(null);
    }
  }, [coords]);

  if (!country && !threat) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-500 p-6 text-center border-l border-slate-800 bg-slate-950/50">
        <GlobeIcon className="w-16 h-16 mb-4 opacity-20" />
        <h3 className="text-lg font-mono uppercase tracking-widest mb-2">Awaiting Target</h3>
        <p className="text-sm font-mono opacity-60">Select a region on the globe to initiate a strategic intelligence scan and predictive analysis.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col border-l border-slate-800 bg-slate-950 overflow-hidden font-mono text-sm">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Crosshair className="w-5 h-5 text-cyan-500" />
          <h2 className="text-lg font-bold uppercase tracking-wider text-slate-100 truncate max-w-[180px]">
            {threat ? (threat.layer === 'gdelt' ? 'Global Event' : 'Threat Event') : country}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {isLoading ? (
            <div className="flex items-center gap-2 text-cyan-500">
              <div className="w-2 h-2 bg-cyan-500 rounded-full animate-ping" />
              <span className="text-xs uppercase hidden sm:inline">Scanning</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-500">
              <Database className="w-4 h-4" />
              <span className="text-xs uppercase hidden sm:inline">Data Acquired</span>
            </div>
          )}
          {onClose && (
            <button 
              onClick={onClose}
              className="p-1.5 hover:bg-slate-800 rounded-md text-slate-400 hover:text-slate-200 transition-colors md:hidden border border-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {isLoading ? (
          <ScanningAnimation />
        ) : threat ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Threat Level */}
            <div className="space-y-2">
              <div className="text-xs text-slate-500 uppercase tracking-widest">Detected Threat Level</div>
              <div className={cn(
                "p-3 border rounded flex items-center gap-3",
                threat.level === 'critical' ? "bg-red-950/30 border-red-500/50 text-red-400" :
                threat.level === 'high' ? "bg-orange-950/30 border-orange-500/50 text-orange-400" :
                threat.level === 'elevated' ? "bg-yellow-950/30 border-yellow-500/50 text-yellow-400" :
                "bg-cyan-950/30 border-cyan-500/50 text-cyan-400"
              )}>
                <AlertTriangle className="w-5 h-5" />
                <span className="text-lg font-bold uppercase tracking-widest">{threat.level}</span>
              </div>
            </div>

            {/* Summary */}
            <div className="space-y-2">
              <div className="text-xs text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <Activity className="w-3 h-3" /> Event Details
              </div>
              <div className="bg-slate-900/50 p-3 rounded border border-slate-800 space-y-2">
                <p className="text-slate-300 leading-relaxed font-bold text-lg">{threat.type}</p>
                {threat.details && (
                  <div className="space-y-2">
                    {threat.layer === 'gdelt' ? (
                      <a 
                        href={threat.details} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-cyan-400 text-sm hover:underline break-all block bg-cyan-950/20 p-2 rounded border border-cyan-800/30"
                      >
                        Source: {threat.details}
                      </a>
                    ) : (
                      <p className="text-slate-400 text-sm italic">{threat.details}</p>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 mt-2">
                  <div>LAT: {threat.lat.toFixed(4)}</div>
                  <div>LNG: {threat.lng.toFixed(4)}</div>
                  <div>RADIUS: {(threat.maxR * 100).toFixed(0)}km</div>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="text-xs text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <Shield className="w-3 h-3" /> Automated Response
              </div>
              <div className="p-3 rounded border border-slate-700 bg-slate-800/50 text-slate-300 leading-relaxed text-xs">
                Local assets have been notified. Satellite constellation re-tasked for continuous coverage of the affected coordinates. Awaiting human-in-the-loop verification.
              </div>
            </div>
          </motion.div>
        ) : analysis ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Threat Level */}
            <div className="space-y-2">
              <div className="text-xs text-slate-500 uppercase tracking-widest">Current Threat Level</div>
              <div className={cn(
                "p-3 border rounded flex items-center gap-3",
                analysis.threatLevel === 'Critical' ? "bg-red-950/30 border-red-500/50 text-red-400" :
                analysis.threatLevel === 'High' ? "bg-orange-950/30 border-orange-500/50 text-orange-400" :
                analysis.threatLevel === 'Elevated' ? "bg-yellow-950/30 border-yellow-500/50 text-yellow-400" :
                "bg-green-950/30 border-green-500/50 text-green-400"
              )}>
                <AlertTriangle className="w-5 h-5" />
                <span className="text-lg font-bold uppercase tracking-widest">{analysis.threatLevel}</span>
              </div>
            </div>

            {/* Summary */}
            <div className="space-y-2">
              <div className="text-xs text-slate-500 uppercase tracking-widest flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-3 h-3" /> Situation Summary
                </div>
                {analysis.isHeuristic && (
                  <span className="text-[10px] text-amber-500 border border-amber-900/50 px-1.5 py-0.5 rounded bg-amber-950/20">Heuristic Baseline</span>
                )}
              </div>
              <div className="space-y-4">
                <p className="text-slate-300 leading-relaxed bg-slate-900/50 p-3 rounded border border-slate-800">
                  {analysis.summary}
                </p>
                
                {analysis.isHeuristic && onDeepScan && (
                  <button 
                    onClick={onDeepScan}
                    className="w-full py-3 bg-cyan-950/30 hover:bg-cyan-900/40 text-cyan-400 border border-cyan-800/50 rounded-md transition-all flex items-center justify-center gap-3 group overflow-hidden relative"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-500/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                    <Radio className="w-4 h-4 animate-pulse" />
                    <span className="text-xs font-bold uppercase tracking-widest">Request Deep Intelligence Scan</span>
                  </button>
                )}
              </div>
            </div>

            {/* Weather Data */}
            {weather && (
              <div className="space-y-2">
                <div className="text-xs text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <Cloud className="w-3 h-3" /> Local Atmospheric Conditions
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex items-center gap-3">
                    <Thermometer className="w-4 h-4 text-orange-500" />
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Temp</div>
                      <div className="text-sm font-bold">{weather.temperature_2m}°C</div>
                    </div>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex items-center gap-3">
                    <Wind className="w-4 h-4 text-cyan-500" />
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Wind</div>
                      <div className="text-sm font-bold">{weather.wind_speed_10m} km/h</div>
                    </div>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex items-center gap-3">
                    <Droplets className="w-4 h-4 text-blue-500" />
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Humidity</div>
                      <div className="text-sm font-bold">{weather.relative_humidity_2m}%</div>
                    </div>
                  </div>
                  <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex items-center gap-3">
                    <Droplets className="w-4 h-4 text-slate-400" />
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">Precipitation</div>
                      <div className="text-sm font-bold">{weather.precipitation} mm</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Activity */}
            <div className="space-y-2">
              <div className="text-xs text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <Radio className="w-3 h-3" /> Detected Activity
              </div>
              <ul className="space-y-2">
                {analysis.recentActivity.map((activity, i) => (
                  <li key={i} className="flex gap-3 text-slate-300 bg-slate-900/30 p-2 rounded border border-slate-800/50">
                    <span className="text-cyan-500 mt-0.5">›</span>
                    <span>{activity}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Predictive Analysis */}
            <div className="space-y-2">
              <div className="text-xs text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <Shield className="w-3 h-3" /> Strategic Prediction
              </div>
              <div className="p-3 rounded border border-indigo-500/30 bg-indigo-950/20 text-indigo-200 leading-relaxed">
                {analysis.predictiveAnalysis}
              </div>
            </div>

            {/* Data Sources */}
            <div className="space-y-2 pt-4 border-t border-slate-800">
              <div className="text-xs text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <Eye className="w-3 h-3" /> OSINT Sources Utilized
              </div>
              <div className="flex flex-wrap gap-2">
                {analysis.dataSources.map((source, i) => (
                  <span key={i} className="text-xs px-2 py-1 bg-slate-800 text-slate-400 rounded border border-slate-700">
                    {source}
                  </span>
                ))}
              </div>
            </div>

            {/* Live Visual Intelligence */}
            {discoveredCameras.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <div className="text-xs text-slate-500 uppercase tracking-widest flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Camera className="w-3 h-3 text-pink-500" /> Live Visual Intelligence
                  </div>
                  <span className="text-[10px] text-pink-500/80 animate-pulse">LIVE FEED DISCOVERED</span>
                </div>
                <div className="grid gap-3">
                  {discoveredCameras.map((cam) => (
                    <div key={cam.id} className="bg-slate-900 border border-slate-800 rounded overflow-hidden group">
                      <div className="aspect-video bg-black relative flex items-center justify-center overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
                        <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                          <span className="text-[9px] font-bold text-white uppercase tracking-tighter bg-black/40 px-1 rounded">Live</span>
                        </div>
                        <div className="absolute bottom-2 left-2 z-20">
                          <div className="text-[10px] font-bold text-white truncate max-w-[140px]">{cam.title}</div>
                          <div className="text-[8px] text-slate-400 uppercase tracking-widest">{cam.provider}</div>
                        </div>
                        <a 
                          href={cam.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="absolute inset-0 z-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-[2px]"
                        >
                          <div className="bg-white/10 p-2 rounded-full border border-white/20">
                            <ExternalLink className="w-5 h-5 text-white" />
                          </div>
                        </a>
                        {/* Placeholder for camera feed - in a real app this would be an iframe or video tag */}
                        <img 
                          src={`https://picsum.photos/seed/${cam.id}/400/225?blur=2`} 
                          alt={cam.title}
                          className="w-full h-full object-cover opacity-60"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ) : null}
      </div>
    </div>
  );
}

function ScanningAnimation() {
  return (
    <div className="space-y-6 py-8">
      {[
        "Establishing secure connection...",
        "Deploying OSINT collection agents...",
        "Analyzing public satellite imagery...",
        "Parsing global news feeds...",
        "Running predictive strategic models..."
      ].map((text, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.8 }}
          className="flex items-center gap-3 text-slate-400"
        >
          <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full" />
          <span className="typing-effect">{text}</span>
        </motion.div>
      ))}
    </div>
  );
}

function GlobeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  );
}
