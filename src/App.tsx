import React, { useState } from 'react';
import GlobeView from './components/GlobeView';
import AgentPanel from './components/AgentPanel';
import SettingsModal from './components/SettingsModal';
import NotificationsPanel from './components/NotificationsPanel';
import NavigationMenu from './components/NavigationMenu';
import { analyzeRegion, ThreatAnalysis } from './services/intelligence';
import { triggerAIIntelligenceScan, AIIntelligenceEvent } from './services/aiIntelligenceService';
import { discoverLocalCameras, LiveCamera } from './services/cameraService';
import { ShieldAlert, Menu, Settings, Bell, BrainCircuit, LocateFixed, Info, X } from 'lucide-react';
import { cn } from './lib/utils';
import AIIntelligencePanel from './components/AIIntelligencePanel';
import ThreatMatrix from './components/ThreatMatrix';
import AgentStatus from './components/AgentStatus';
import IntelligenceReports from './components/IntelligenceReports';

export default function App() {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number, lng: number } | null>(null);
  const [selectedThreat, setSelectedThreat] = useState<any | null>(null);
  const [homeCountry, setHomeCountry] = useState<string>('Canada');
  const [activeLayers, setActiveLayers] = useState<Record<string, boolean>>({
    seismic: true,
    satellites: true,
    wildfires: false,
    storms: false,
    volcanoes: false,
    flights: false,
    gravity: false,
    magnetic: false,
    weather: false,
    marine: false,
    aqi: false,
    gdelt: true,
    aiIntelligence: true,
    cameras: true,
    traffic: false,
    dayNight: false,
    backRoads: false,
    railways: false,
    seamarks: false,
    humanitarian: false,
    nuclear: false
  });
  const [analysis, setAnalysis] = useState<ThreatAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isAIScanOpen, setIsAIScanOpen] = useState(false);
  const [isLegendOpen, setIsLegendOpen] = useState(false);
  const [currentTab, setCurrentTab] = useState('Global Overview');
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [aiEvents, setAiEvents] = useState<AIIntelligenceEvent[]>([]);
  const [aiLogs, setAiLogs] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [discoveredCameras, setDiscoveredCameras] = useState<LiveCamera[]>([]);
  const [isCameraLoading, setIsCameraLoading] = useState(false);

  const detectLocation = async () => {
    if (!navigator.geolocation) return;
    
    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      const { latitude, longitude } = position.coords;
      setUserLocation({ lat: latitude, lng: longitude });
      try {
        // Use a free reverse geocoding API to get the country
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
        const data = await response.json();
        if (data.countryName) {
          setHomeCountry(data.countryName);
          handleSelectCountry(data.countryName, { lat: latitude, lng: longitude });
        }
      } catch (error) {
        console.error("Reverse geocoding failed:", error);
      } finally {
        setIsLoading(false);
      }
    }, (error) => {
      console.error("Geolocation failed:", error);
      setIsLoading(false);
    });
  };

  // Initialize with home country on load
  React.useEffect(() => {
    if (homeCountry) {
      handleSelectCountry(homeCountry);
    }
    // Attempt automatic location detection
    detectLocation();
  }, []);

  const handleAIScan = async () => {
    setIsAIScanOpen(true);
    setIsScanning(true);
    setAiLogs([]);
    try {
      const events = await triggerAIIntelligenceScan((msg) => {
        setAiLogs(prev => [...prev, msg]);
      });
      setAiEvents(events);
    } catch (error) {
      console.error("AI Scan failed:", error);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSelectCountry = async (country: string, coords?: { lat: number, lng: number }) => {
    setSelectedCountry(country);
    setSelectedCoords(coords || null);
    setSelectedThreat(null);
    setIsLoading(true);
    setAnalysis(null);
    setDiscoveredCameras([]);
    
    // Trigger parallel analysis and camera discovery
    try {
      const [analysisResult, cameras] = await Promise.all([
        analyzeRegion(country, false),
        discoverLocalCameras(country, coords)
      ]);
      setAnalysis(analysisResult);
      setDiscoveredCameras(cameras);
    } catch (error) {
      console.error("Failed to analyze region or find cameras:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeepScan = async () => {
    if (!selectedCountry) return;
    setIsLoading(true);
    try {
      const result = await analyzeRegion(selectedCountry, true); // Force AI
      setAnalysis(result);
    } catch (error) {
      console.error("Deep scan failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const threatTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => {
    return () => {
      if (threatTimerRef.current) clearTimeout(threatTimerRef.current);
    };
  }, []);

  const handleSelectThreat = (threat: any) => {
    setSelectedCountry(null);
    setSelectedCoords(null);
    setSelectedThreat(threat);
    setIsLoading(true);
    if (threatTimerRef.current) clearTimeout(threatTimerRef.current);
    threatTimerRef.current = setTimeout(() => {
      setIsLoading(false);
    }, 1500);
  };

  const toggleLayer = (layer: string) => {
    setActiveLayers(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  return (
    <div className="flex flex-col h-screen bg-[#050505] text-slate-200 overflow-hidden selection:bg-cyan-900 selection:text-cyan-100">
      {/* Top Navigation Bar */}
      <header className="h-14 border-b border-slate-800 bg-slate-950/80 backdrop-blur flex items-center justify-between px-4 z-20 relative">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsNavOpen(true)}
            className="mr-2 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="w-7 h-7 sm:w-8 sm:h-8 bg-red-950 border border-red-500/50 rounded flex items-center justify-center text-red-500 shrink-0">
            <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <h1 className="font-mono font-bold tracking-widest text-xs sm:text-sm text-slate-100 uppercase">Distant-Vision Global</h1>
            <div className="text-[10px] font-mono text-cyan-500 tracking-widest uppercase hidden md:block">Strategic Intelligence & Event Tracking</div>
          </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-4 text-slate-400">
          <button 
            onClick={handleAIScan}
            className={`transition-colors flex items-center gap-2 p-2 sm:px-3 sm:py-1 rounded border border-slate-800 bg-slate-900/50 hover:bg-cyan-950/30 hover:text-cyan-400 hover:border-cyan-900/50 ${isAIScanOpen ? 'text-cyan-400 border-cyan-900/50 bg-cyan-950/30' : ''}`}
            title="AI Global Scan"
          >
            <BrainCircuit className="w-4 h-4" />
            <span className="text-[10px] font-mono uppercase tracking-widest hidden lg:inline">AI Global Scan</span>
          </button>
          <button 
            onClick={detectLocation}
            className="transition-colors hover:text-slate-100 flex items-center gap-2 p-2 sm:px-3 sm:py-1 rounded border border-slate-800 bg-slate-900/50 hover:bg-slate-800"
            title="Locate Me"
          >
            <LocateFixed className="w-4 h-4" />
            <span className="text-[10px] font-mono uppercase tracking-widest hidden lg:inline">Locate</span>
          </button>
          <button 
            onClick={() => setIsLegendOpen(!isLegendOpen)}
            className={`transition-colors flex items-center gap-2 p-2 sm:px-3 sm:py-1 rounded border border-slate-800 bg-slate-900/50 hover:bg-slate-800 ${isLegendOpen ? 'text-cyan-400 border-cyan-900/50 bg-cyan-950/30' : ''}`}
            title="Map Legend"
          >
            <Info className="w-4 h-4" />
            <span className="text-[10px] font-mono uppercase tracking-widest hidden lg:inline">Legend</span>
          </button>
          <button 
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className={`transition-colors relative ${isNotificationsOpen ? 'text-cyan-400' : 'hover:text-slate-100'}`}
          >
            <Bell className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
          </button>
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className={`transition-colors ${isSettingsOpen ? 'text-cyan-400' : 'hover:text-slate-100'}`}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative z-0 overflow-hidden flex">
        {currentTab === 'Global Overview' ? (
          <>
            {/* Globe Container */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#050505] to-[#000000]">
              <GlobeView 
                selectedCountry={selectedCountry} 
                homeCountry={homeCountry}
                activeLayers={activeLayers}
                onSelectCountry={handleSelectCountry} 
                onSelectThreat={handleSelectThreat}
                aiEvents={aiEvents}
                discoveredCameras={discoveredCameras}
                userLocation={userLocation}
              />
              
              {/* Overlay UI Elements */}
              <div className="absolute top-4 left-4 pointer-events-none hidden md:block">
                <div className="bg-slate-950/80 border border-slate-800 p-3 rounded backdrop-blur font-mono text-xs text-slate-400 max-w-xs">
                  <p className="text-cyan-500 font-bold mb-1 uppercase tracking-wider">System Status</p>
                  <p>Global monitoring active. Awaiting manual override or threat detection triggers.</p>
                  <p className="mt-2 text-[10px] opacity-60">Select any region to deploy targeted OSINT agents.</p>
                </div>
              </div>
            </div>

            {/* Right Sidebar - Agent Panel */}
            <div className={cn(
              "absolute md:right-0 bottom-0 w-full md:w-96 md:h-full z-10 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] md:shadow-2xl bg-slate-950 transition-transform duration-300 ease-in-out flex flex-col",
              (selectedCountry || selectedThreat) ? "translate-y-0 h-[65vh]" : "translate-y-full md:translate-y-0"
            )}>
              <AgentPanel 
                country={selectedCountry}
                coords={selectedCoords}
                threat={selectedThreat}
                analysis={analysis}
                isLoading={isLoading}
                onDeepScan={handleDeepScan}
                discoveredCameras={discoveredCameras}
                onClose={() => {
                  setSelectedCountry(null);
                  setSelectedCoords(null);
                  setSelectedThreat(null);
                  setDiscoveredCameras([]);
                }}
              />
            </div>
          </>
        ) : currentTab === 'Threat Matrix' ? (
          <ThreatMatrix />
        ) : currentTab === 'Agent Status' ? (
          <AgentStatus />
        ) : currentTab === 'Intelligence Reports' ? (
          <IntelligenceReports />
        ) : null}
      </main>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        homeCountry={homeCountry}
        setHomeCountry={setHomeCountry}
        activeLayers={activeLayers}
        toggleLayer={toggleLayer}
      />
      <NotificationsPanel isOpen={isNotificationsOpen} onClose={() => setIsNotificationsOpen(false)} />
      <NavigationMenu 
        isOpen={isNavOpen} 
        onClose={() => setIsNavOpen(false)} 
        activeLayers={activeLayers}
        toggleLayer={toggleLayer}
        currentTab={currentTab}
        onTabChange={(tab) => {
          setCurrentTab(tab);
          setIsNavOpen(false);
        }}
      />
      <AIIntelligencePanel 
        isOpen={isAIScanOpen} 
        onClose={() => setIsAIScanOpen(false)} 
        logs={aiLogs}
        isScanning={isScanning}
        events={aiEvents}
      />

      {/* Legend Overlay */}
      {isLegendOpen && (
        <div className="absolute top-16 right-4 z-30 w-72 bg-slate-950/95 border border-slate-800 p-5 rounded-lg backdrop-blur-xl shadow-2xl font-mono animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-2">
            <h3 className="text-cyan-400 font-bold text-xs uppercase tracking-widest flex items-center gap-2">
              <Info className="w-4 h-4" />
              Intelligence Legend
            </h3>
            <button onClick={() => setIsLegendOpen(false)} className="text-slate-500 hover:text-slate-300">
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-[9px] text-slate-500 uppercase tracking-widest mb-1">Threat Vectors</p>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></div>
                <span className="text-[10px] text-slate-300">Critical Threat (Major Fire/EQ)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                <span className="text-[10px] text-slate-300">High Risk Event</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <span className="text-[10px] text-slate-300">Elevated Alert</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[9px] text-slate-500 uppercase tracking-widest mb-1">OSINT & Signals</p>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                <span className="text-[10px] text-slate-300">GDELT Global News Signal</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]"></div>
                <span className="text-[10px] text-slate-300">AI Intelligence Hotspot</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-pink-400"></div>
                <span className="text-[10px] text-slate-300">Live OSINT Camera Feed</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[9px] text-slate-500 uppercase tracking-widest mb-1">Orbital & Transit</p>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-white border border-black"></div>
                <span className="text-[10px] text-slate-300">Active Satellite Position</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                <span className="text-[10px] text-slate-300">Commercial Flight (ADS-B)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)] animate-pulse"></div>
                <span className="text-[10px] text-slate-300 font-bold">Your Current Location</span>
              </div>
            </div>
          </div>
          
          <div className="mt-5 pt-3 border-t border-slate-800 text-[8px] text-slate-500 italic leading-relaxed">
            All data points are derived from real-time open-source intelligence feeds and predictive modeling.
          </div>
        </div>
      )}
    </div>
  );
}
