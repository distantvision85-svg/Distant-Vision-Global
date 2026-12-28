import React, { useEffect, useRef, useState, useMemo } from 'react';
import Map, { Source, Layer, NavigationControl, FullscreenControl } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
// @ts-ignore
import * as satellite from 'satellite.js';
import SunCalc from 'suncalc';
import { X } from 'lucide-react';
import { getGravityAnomalyData, getMagneticFieldLines } from '../services/geophysics';
import { fetchWithCache } from '../utils/storage';

interface GlobeViewProps {
  onSelectCountry: (country: string) => void;
  selectedCountry: string | null;
  homeCountry: string;
  activeLayers: Record<string, boolean>;
  onSelectThreat?: (threat: any) => void;
  aiEvents?: any[];
  discoveredCameras?: any[];
  userLocation?: { lat: number, lng: number } | null;
}

const MAP_STYLE = {
  version: 8,
  sources: {
    satellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      ],
      tileSize: 256,
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    },
    backRoads: {
      type: 'raster',
      tiles: [
        'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png'
      ],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors'
    },
    railways: {
      type: 'raster',
      tiles: [
        'https://a.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png'
      ],
      tileSize: 256,
      attribution: '&copy; OpenRailwayMap'
    },
    seamarks: {
      type: 'raster',
      tiles: [
        'https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'
      ],
      tileSize: 256,
      attribution: '&copy; OpenSeaMap'
    },
    humanitarian: {
      type: 'raster',
      tiles: [
        'https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png'
      ],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors, Humanitarian OpenStreetMap Team'
    },
    traffic: {
      type: 'raster',
      tiles: [
        'https://mt1.google.com/vt?lyrs=h@159000000,traffic|seconds_into_week:-1&style=3&x={x}&y={y}&z={z}'
      ],
      tileSize: 256,
      attribution: '&copy; Google Maps Traffic'
    }
  },
  layers: [
    {
      id: 'satellite',
      type: 'raster',
      source: 'satellite',
      minzoom: 0,
      maxzoom: 19
    },
    {
      id: 'seamarks-layer',
      type: 'raster',
      source: 'seamarks',
      minzoom: 0,
      maxzoom: 19,
      layout: { 'visibility': 'none' },
      paint: { 'raster-opacity': 0.8 }
    },
    {
      id: 'railways-layer',
      type: 'raster',
      source: 'railways',
      minzoom: 4,
      maxzoom: 19,
      layout: { 'visibility': 'none' },
      paint: { 'raster-opacity': 0.8 }
    },
    {
      id: 'humanitarian-layer',
      type: 'raster',
      source: 'humanitarian',
      minzoom: 0,
      maxzoom: 19,
      layout: { 'visibility': 'none' },
      paint: { 'raster-opacity': 0.4 }
    }
  ],
  fog: {
    "color": "rgb(255, 255, 255)",
    "high-color": "rgb(200, 200, 225)",
    "space-color": "rgb(10, 10, 25)",
    "star-intensity": 0.5
  }
};

export default function GlobeView({ 
  onSelectCountry, 
  selectedCountry, 
  homeCountry, 
  activeLayers, 
  onSelectThreat, 
  aiEvents = [], 
  discoveredCameras = [],
  userLocation = null
}: GlobeViewProps) {
  const mapRef = useRef<any>(null);
  const [hoverInfo, setHoverInfo] = useState<any>(null);
  const [countries, setCountries] = useState<any>({ type: 'FeatureCollection', features: [] });

  const [seismicEvents, setSeismicEvents] = useState<any[]>([]);
  const [eonetEvents, setEonetEvents] = useState<any[]>([]);
  const [satellitesData, setSatellitesData] = useState<any[]>([]);
  const [flightsData, setFlightsData] = useState<any[]>([]);
  const [gravityData, setGravityData] = useState<any[]>([]);
  const [magneticData, setMagneticData] = useState<any[]>([]);
  const [satelliteOrbitsData, setSatelliteOrbitsData] = useState<any[]>([]);
  const [selectedSatellite, setSelectedSatellite] = useState<any | null>(null);
  
  const [weatherTime, setWeatherTime] = useState<number | null>(null);
  const [marineData, setMarineData] = useState<any[]>([]);
  const [aqiData, setAqiData] = useState<any[]>([]);
  const [gdeltEvents, setGdeltEvents] = useState<any[]>([]);
  const [nuclearFacilities, setNuclearFacilities] = useState<any[]>([]);
  const [dayNightPolygon, setDayNightPolygon] = useState<any>(null);
  
  const satellitesRef = useRef<any[]>([]);
  const simulatedFlightsRef = useRef<any[]>([]);
  const isSimulatingFlightsRef = useRef<boolean>(false);

  // Fetch Data (USGS, EONET, Celestrak, GDELT) with staggered delays
  useEffect(() => {
    const fetchInitialData = async () => {
      // 1. Countries GeoJSON - High priority, no delay
      fetchWithCache('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson', 'countries_geojson', 86400000)
        .then(setCountries)
        .catch(err => console.error("Failed to fetch countries data:", err));

      // 2. Earthquakes (USGS) - 1s delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      fetchWithCache('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson', 'usgs_earthquakes', 300000)
        .then(data => {
          if (!data || !data.features || !Array.isArray(data.features)) return;
          const events = data.features.map((feat: any) => {
            const mag = feat.properties.mag;
            let level = 'low';
            let color = '#06b6d4'; // cyan
            if (mag >= 6.5) { level = 'critical'; color = '#ef4444'; } // red
            else if (mag >= 5.5) { level = 'high'; color = '#f97316'; } // orange
            else if (mag >= 5.0) { level = 'elevated'; color = '#eab308'; } // yellow

            return {
              id: feat.id,
              lat: feat.geometry.coordinates[1],
              lng: feat.geometry.coordinates[0],
              type: `Seismic Anomaly (Mag ${mag})`,
              level, color,
              details: feat.properties.place,
              layer: 'seismic'
            };
          });
          setSeismicEvents(events);
        })
        .catch(err => console.error("Failed to fetch USGS data:", err));

      // 3. Natural Events (EONET) - 3s delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      fetchWithCache('https://eonet.gsfc.nasa.gov/api/v3/events?status=open', 'nasa_eonet', 3600000)
        .then(data => {
          if (!data || !data.events || !Array.isArray(data.events)) return;
          const events = data.events.map((event: any) => {
            if (!event.categories || event.categories.length === 0) return null;
            const category = event.categories[0].id;
            if (!event.geometry || event.geometry.length === 0) return null;
            const geom = event.geometry[0];
            if (geom.type !== 'Point') return null;
            
            let color, level, layer;
            if (category === 'wildfires') { color = '#f97316'; level = 'high'; layer = 'wildfires'; }
            else if (category === 'severeStorms') { color = '#3b82f6'; level = 'elevated'; layer = 'storms'; }
            else if (category === 'volcanoes') { color = '#ef4444'; level = 'critical'; layer = 'volcanoes'; }
            else return null;

            return {
              id: event.id,
              lat: geom.coordinates[1],
              lng: geom.coordinates[0],
              type: event.title,
              level, color,
              details: event.description || 'Active natural event detected by NASA EONET.',
              layer
            };
          }).filter(Boolean);
          setEonetEvents(events);
        })
        .catch(err => console.error("Failed to fetch NASA EONET data:", err));

      // 4. Celestrak (Satellites) - 6s delay
      await new Promise(resolve => setTimeout(resolve, 3000));
      fetchWithCache('https://apps-backend-659234514529.us-west1.run.app/api/dvg/proxy/celestrak?GROUP=visual&FORMAT=tle', 'celestrak_tle', 86400000)
        .then(text => {
          if (typeof text !== 'string') {
            console.error("Celestrak data is not a string:", text);
            return;
          }
          const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
          const sats: Array<{ name: string; satrec: satellite.SatRec; country: string }> = [];
          for (let i = 0; i < lines.length; i += 3) {
            if (i + 2 < lines.length) {
              const name = lines[i];
              const tle1 = lines[i+1];
              const tle2 = lines[i+2];
              
              // Simple country detection based on name
              let country = 'Global';
              if (name.includes('USA') || name.includes('STARLINK') || name.includes('IRIDIUM') || name.includes('LANDSAT') || name.includes('GLOBALSTAR')) country = 'United States';
              else if (name.includes('COSMOS') || name.includes('GLONASS')) country = 'Russia';
              else if (name.includes('GALILEO') || name.includes('SENTINEL') || name.includes('ENVISAT')) country = 'European Union';
              else if (name.includes('BEIDOU') || name.includes('YAOGAN')) country = 'China';
              else if (name.includes('ISS')) country = 'International';
              else if (name.includes('RADARSAT')) country = 'Canada';
              else if (name.includes('HIMAWARI')) country = 'Japan';
              else if (name.includes('IRS')) country = 'India';

              try {
                const satrec = satellite.twoline2satrec(tle1, tle2);
                sats.push({ name, satrec, country });
              } catch (e) {}
            }
          }
          satellitesRef.current = sats;
          
          const now = new Date();
          const orbits: any[] = [];
          sats.forEach(sat => {
            let currentPath: number[][] = [];
            // Calculate 90 minutes of orbit
            for (let i = 0; i <= 90; i += 2) {
              const t = new Date(now.getTime() + i * 60000);
              try {
                const positionAndVelocity = satellite.propagate(sat.satrec, t);
                const positionEci = positionAndVelocity.position;
                if (typeof positionEci === 'object' && positionEci !== null && 'x' in positionEci) {
                  const gmst = satellite.gstime(t);
                  const positionGd = satellite.eciToGeodetic(positionEci, gmst);
                  const longitude = satellite.degreesLong(positionGd.longitude);
                  const latitude = satellite.degreesLat(positionGd.latitude);
                  
                  if (currentPath.length > 0) {
                    const prevLng = currentPath[currentPath.length - 1][0];
                    if (Math.abs(longitude - prevLng) > 180) {
                      orbits.push({ type: 'satellite', path: currentPath, name: sat.name, country: sat.country });
                      currentPath = [];
                    }
                  }
                  currentPath.push([longitude, latitude]);
                }
              } catch (e) {}
            }
            if (currentPath.length > 0) {
              orbits.push({ type: 'satellite', path: currentPath, name: sat.name, country: sat.country });
            }
          });
          setSatelliteOrbitsData(orbits);
        })
        .catch(err => console.error("Failed to fetch Celestrak data:", err));

      // 5. GDELT (News) - 15s delay
      await new Promise(resolve => setTimeout(resolve, 6000));
      fetchWithCache('https://apps-backend-659234514529.us-west1.run.app/api/dvg/proxy/gdelt', 'gdelt_events', 14400000)
        .then(data => {
          if (data && data.features) {
            const events = data.features.map((f: any) => {
              const props = f.properties || {};
              const title = props.title || props.name || props.headline || 'Global Event';
              const url = props.url || props.link || props.source || '';
              
              return {
                id: url || Math.random().toString(),
                lat: f.geometry.coordinates[1],
                lng: f.geometry.coordinates[0],
                type: title,
                details: url || 'News report detected by GDELT Project.',
                color: '#a855f7', // purple
                level: 'info',
                layer: 'gdelt'
              };
            });
            setGdeltEvents(events);
          }
        })
        .catch(err => console.error("Failed to fetch GDELT data:", err));
    };

    fetchInitialData();

    // 6. Nuclear Facilities (Simulated major ones)
    const facilities = [
      { lat: 48.5099, lng: 7.2715, name: "Fessenheim (FR)", type: "Nuclear Facility" },
      { lat: 37.4214, lng: -78.6569, name: "North Anna (US)", type: "Nuclear Facility" },
      { lat: 35.2103, lng: 135.7638, name: "Ohi (JP)", type: "Nuclear Facility" },
      { lat: 51.2722, lng: 30.2241, name: "Chernobyl (UA)", type: "Nuclear Facility" },
      { lat: 47.5122, lng: 34.5858, name: "Zaporizhzhia (UA)", type: "Nuclear Facility" },
      { lat: 34.7847, lng: 126.4106, name: "Hanbit (KR)", type: "Nuclear Facility" },
      { lat: 24.0056, lng: 120.8975, name: "Maanshan (TW)", type: "Nuclear Facility" },
      { lat: 54.4333, lng: -3.4833, name: "Sellafield (UK)", type: "Nuclear Facility" },
      { lat: 43.3642, lng: -81.4322, name: "Bruce (CA)", type: "Nuclear Facility" },
      { lat: 22.6039, lng: 114.5486, name: "Daya Bay (CN)", type: "Nuclear Facility" }
    ];
    setNuclearFacilities(facilities);
  }, []);

  // Animate Satellites
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (satellitesRef.current.length > 0) {
        const now = new Date();
        const gmst = satellite.gstime(now);
        
        const pointsData = satellitesRef.current.map(sat => {
          try {
            const positionAndVelocity = satellite.propagate(sat.satrec, now);
            const positionEci = positionAndVelocity.position;
            
            if (typeof positionEci === 'object' && positionEci !== null && 'x' in positionEci) {
              const positionGd = satellite.eciToGeodetic(positionEci, gmst);
              const longitude = satellite.degreesLong(positionGd.longitude);
              const latitude = satellite.degreesLat(positionGd.latitude);
              const altitude = positionGd.height;
              
              return { 
                lat: latitude, 
                lng: longitude, 
                name: sat.name, 
                country: sat.country,
                altitude: Math.round(altitude),
                details: `Orbiting at ${Math.round(altitude)}km altitude. Origin: ${sat.country}`
              };
            }
          } catch (e) {}
          return null;
        }).filter(Boolean);
        setSatellitesData(pointsData);
      }
    }, 1000);
    return () => clearInterval(intervalId);
  }, []);

  // Fetch/Simulate Flights
  useEffect(() => {
    let fetchIntervalId: any;
    let simIntervalId: any;
    
    if (activeLayers.flights) {
      const fetchFlights = async () => {
        try {
          const res = await fetch('https://apps-backend-659234514529.us-west1.run.app/api/dvg/proxy/opensky');
          if (!res.ok) throw new Error('Network response was not ok');
          const data = await res.json();
          if (data && data.states) {
            isSimulatingFlightsRef.current = false;
            const flights = data.states.slice(0, 3000).map((state: any) => {
              const lng = state[5];
              const lat = state[6];
              const callsign = state[1] ? state[1].trim() : 'UNKNOWN';
              const country = state[2];
              if (lng === null || lat === null) return null;
              return { lat, lng, name: `Flight ${callsign} (${country})` };
            }).filter(Boolean);
            setFlightsData(flights);
          }
        } catch (err) {
          isSimulatingFlightsRef.current = true;
          if (simulatedFlightsRef.current.length === 0) {
            const newSimFlights: Array<{ id: string; lat: number; lng: number; heading: number; speed: number; country: string }> = [];
            const countries = ['USA', 'UK', 'France', 'Germany', 'Japan', 'China', 'UAE', 'Canada', 'Australia', 'Brazil'];
            for (let i = 0; i < 1500; i++) {
              newSimFlights.push({
                id: `SIM${Math.floor(Math.random() * 9000) + 1000}`,
                lat: (Math.random() - 0.5) * 160,
                lng: (Math.random() - 0.5) * 360,
                heading: Math.random() * 360,
                speed: 700 + Math.random() * 300,
                country: countries[Math.floor(Math.random() * countries.length)]
              });
            }
            simulatedFlightsRef.current = newSimFlights;
          }
        }
      };

      fetchFlights();
      fetchIntervalId = setInterval(fetchFlights, 15000);

      simIntervalId = setInterval(() => {
        if (isSimulatingFlightsRef.current && simulatedFlightsRef.current.length > 0) {
          const dt = 2 / 3600;
          const updatedFlights = simulatedFlightsRef.current.map(flight => {
            const dist = flight.speed * dt;
            const headingRad = flight.heading * Math.PI / 180;
            const latRad = flight.lat * Math.PI / 180;
            let newLat = flight.lat + (dist * Math.cos(headingRad) / 111);
            let newLng = flight.lng + (dist * Math.sin(headingRad) / (111 * Math.max(Math.abs(Math.cos(latRad)), 1e-4)));
            let newHeading = flight.heading;
            
            if (newLat > 80) { newLat = 80; newHeading = 180 - newHeading; }
            if (newLat < -80) { newLat = -80; newHeading = 180 - newHeading; }
            if (newLng > 180) newLng -= 360;
            if (newLng < -180) newLng += 360;
            
            flight.lat = newLat; flight.lng = newLng; flight.heading = newHeading;
            return { lat: newLat, lng: newLng, name: `Flight ${flight.id} (${flight.country}) [SIM]` };
          });
          setFlightsData(updatedFlights);
        }
      }, 2000);
    } else {
      setFlightsData([]);
    }

    return () => {
      if (fetchIntervalId) clearInterval(fetchIntervalId);
      if (simIntervalId) clearInterval(simIntervalId);
    };
  }, [activeLayers.flights]);

  // Geophysics Data
  useEffect(() => {
    if (activeLayers.gravity && gravityData.length === 0) setGravityData(getGravityAnomalyData());
  }, [activeLayers.gravity]);

  useEffect(() => {
    if (activeLayers.magnetic && magneticData.length === 0) setMagneticData(getMagneticFieldLines());
  }, [activeLayers.magnetic]);

  // Weather Radar (RainViewer)
  useEffect(() => {
    let interval: any;
    
    const fetchWeather = () => {
      if (activeLayers.weather) {
        fetchWithCache('https://apps-backend-659234514529.us-west1.run.app/api/dvg/proxy/rainviewer', 'rainviewer_meta', 60000)
          .then(data => {
            if (data && data.radar && data.radar.past && data.radar.past.length > 0) {
              const latest = data.radar.past[data.radar.past.length - 1];
              setWeatherTime(latest.time);
            }
          })
          .catch(err => console.error("Failed to fetch RainViewer data:", err));
      }
    };

    fetchWeather();

    if (activeLayers.weather) {
      interval = setInterval(fetchWeather, 300000); // Refresh every 5 mins
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeLayers.weather]);

  // Global Air Quality (OpenAQ)
  useEffect(() => {
    if (activeLayers.aqi && aqiData.length === 0) {
      fetchWithCache('https://apps-backend-659234514529.us-west1.run.app/api/dvg/proxy/openaq', 'openaq_data_v3', 1800000)
        .then(data => {
          if (data && data.results) {
            const aqiPoints = data.results.map((res: any) => {
              if (!res.coordinates) return null;
              const pm25 = res.measurements.find((m: any) => m.parameter === 'pm25');
              if (!pm25) return null;
              
              let color = '#22c55e'; // green
              if (pm25.value > 150) color = '#ef4444'; // red
              else if (pm25.value > 50) color = '#eab308'; // yellow
              
              return {
                lat: res.coordinates.latitude,
                lng: res.coordinates.longitude,
                name: `AQI Station: ${res.location}`,
                details: `PM2.5: ${pm25.value} ${pm25.unit}`,
                color
              };
            }).filter(Boolean);
            setAqiData(aqiPoints);
          }
        })
        .catch(err => console.error("Failed to fetch OpenAQ data:", err));
    }
  }, [activeLayers.aqi]);

  // Marine Traffic (Simulated global shipping)
  useEffect(() => {
    if (activeLayers.marine && marineData.length === 0) {
      // Simulate shipping lanes since free global live AIS is not available
      const ships: Array<{ id: string; lat: number; lng: number; name: string; type: string }> = [];
      const lanes = [
        { start: [-74, 40], end: [-0.1, 51] }, // NY to London
        { start: [121, 31], end: [-118, 34] }, // Shanghai to LA
        { start: [103, 1], end: [32, 29] }, // Singapore to Suez
        { start: [32, 29], end: [12, 41] }, // Suez to Rome
      ];
      
      for (let i = 0; i < 500; i++) {
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        const t = Math.random();
        const lng = lane.start[0] + t * (lane.end[0] - lane.start[0]) + (Math.random() - 0.5) * 5;
        const lat = lane.start[1] + t * (lane.end[1] - lane.start[1]) + (Math.random() - 0.5) * 5;
        ships.push({
          id: `VESSEL-${Math.floor(Math.random() * 90000)}`,
          lat, lng,
          name: `Cargo Vessel ${Math.floor(Math.random() * 90000)}`,
          type: 'marine'
        });
      }
      setMarineData(ships);
    }
  }, [activeLayers.marine]);

  // Day/Night Terminator
  useEffect(() => {
    if (activeLayers.dayNight) {
      const updateTerminator = () => {
        const now = new Date();
        const points: [number, number][] = [];
        for (let lng = -180; lng <= 180; lng += 2) {
          const times = SunCalc.getTimes(now, 0, lng);
          // Very simplified terminator approximation
          const sunPos = SunCalc.getPosition(now, 0, lng);
          const lat = -sunPos.altitude * 180 / Math.PI;
          points.push([lng, lat]);
        }
        // Close the polygon at the bottom of the world
        points.push([180, -90]);
        points.push([-180, -90]);
        points.push([points[0][0], points[0][1]]);
        
        setDayNightPolygon({
          type: 'Feature',
          geometry: {
            type: 'Polygon',
            coordinates: [points]
          },
          properties: {}
        });
      };
      
      updateTerminator();
      const interval = setInterval(updateTerminator, 60000); // Update every minute
      return () => clearInterval(interval);
    } else {
      setDayNightPolygon(null);
    }
  }, [activeLayers.dayNight]);

  // GeoJSON Conversions
  const visibleThreats = [
    ...(activeLayers.seismic ? seismicEvents : []),
    ...(activeLayers.wildfires ? eonetEvents.filter(e => e.layer === 'wildfires') : []),
    ...(activeLayers.storms ? eonetEvents.filter(e => e.layer === 'storms') : []),
    ...(activeLayers.volcanoes ? eonetEvents.filter(e => e.layer === 'volcanoes') : [])
  ];

  const threatsGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: visibleThreats.map(t => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [t.lng, t.lat] },
      properties: { ...t }
    }))
  }), [visibleThreats]);

  const flightsGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: flightsData.map(f => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [f.lng, f.lat] },
      properties: { name: f.name, type: 'flight' }
    }))
  }), [flightsData]);

  const satellitesGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.satellites ? satellitesData : []).map(s => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [s.lng, s.lat] },
      properties: { ...s }
    }))
  }), [satellitesData, activeLayers.satellites]);

  const satelliteLabelsGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.satellites ? satellitesData : []).map(s => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [s.lng, s.lat] },
      properties: { 
        name: s.name,
        country: s.country,
        label: `${s.name} [${s.country}]`
      }
    }))
  }), [satellitesData, activeLayers.satellites]);

  const orbitsGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.satellites ? satelliteOrbitsData : []).map((o, i) => ({
      type: 'Feature' as const,
      geometry: { type: 'LineString' as const, coordinates: o.path },
      properties: { name: o.name, id: i }
    }))
  }), [satelliteOrbitsData, activeLayers.satellites]);

  const magneticGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.magnetic ? magneticData : []).map((path, i) => ({
      type: 'Feature' as const,
      geometry: { type: 'LineString' as const, coordinates: path.map((p: any) => [p[1], p[0]]) },
      properties: { id: i }
    }))
  }), [magneticData, activeLayers.magnetic]);

  const gravityGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.gravity ? gravityData : []).map((g, i) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [g.lng, g.lat] },
      properties: { weight: g.weight }
    }))
  }), [gravityData, activeLayers.gravity]);

  const aqiGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.aqi ? aqiData : []).map(a => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [a.lng, a.lat] },
      properties: { name: a.name, details: a.details, color: a.color, type: 'aqi' }
    }))
  }), [aqiData, activeLayers.aqi]);

  const marineGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.marine ? marineData : []).map(m => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [m.lng, m.lat] },
      properties: { name: m.name, type: 'marine' }
    }))
  }), [marineData, activeLayers.marine]);

  const gdeltGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.gdelt ? gdeltEvents : []).map(g => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [g.lng, g.lat] },
      properties: { ...g }
    }))
  }), [gdeltEvents, activeLayers.gdelt]);

  const nuclearGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.nuclear ? nuclearFacilities : []).map(n => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [n.lng, n.lat] },
      properties: { ...n, details: `${n.name} - Strategic Infrastructure` }
    }))
  }), [nuclearFacilities, activeLayers.nuclear]);

  const aiIntelligenceGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.aiIntelligence ? aiEvents : []).map(e => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [e.lng, e.lat] },
      properties: { ...e, details: e.summary }
    }))
  }), [aiEvents, activeLayers.aiIntelligence]);

  const camerasGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: (activeLayers.cameras ? discoveredCameras : []).map(c => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [c.lng, c.lat] },
      properties: { ...c, details: `Live ${c.type} feed from ${c.provider}` }
    }))
  }), [discoveredCameras, activeLayers.cameras]);

  const userLocationGeoJSON = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: userLocation ? [{
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [userLocation.lng, userLocation.lat] },
      properties: { name: 'Your Location' }
    }] : []
  }), [userLocation]);

  const onHover = (event: any) => {
    const { features, point } = event;
    const hoverableFeature = features?.find((f: any) => f.layer.id !== 'countries-fill');
    
    if (hoverableFeature) {
      setHoverInfo({
        x: point.x,
        y: point.y,
        name: hoverableFeature.properties.name || hoverableFeature.properties.type,
        details: hoverableFeature.properties.details
      });
    } else {
      setHoverInfo(null);
    }
  };

  const onClick = (event: any) => {
    const { features, lngLat } = event;
    if (features && features.length > 0) {
      const threatFeature = features.find((f: any) => f.layer.id === 'threats-layer');
      const gdeltFeature = features.find((f: any) => f.layer.id === 'gdelt-layer');
      const satelliteFeature = features.find((f: any) => f.layer.id === 'satellites-layer');
      const countryFeature = features.find((f: any) => f.layer.id === 'countries-fill');
      
      if (satelliteFeature) {
        setSelectedSatellite(satelliteFeature.properties);
        return;
      }

      setSelectedSatellite(null);

      if (threatFeature && onSelectThreat) {
        onSelectThreat(threatFeature.properties);
      } else if (gdeltFeature && onSelectThreat) {
        onSelectThreat(gdeltFeature.properties);
      } else if (countryFeature && onSelectCountry) {
        // Pass both name and coordinates
        (onSelectCountry as any)(countryFeature.properties.NAME, { lat: lngLat.lat, lng: lngLat.lng });
      }
    }
  };

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setLayoutProperty('seamarks-layer', 'visibility', activeLayers.seamarks ? 'visible' : 'none');
      mapRef.current.setLayoutProperty('railways-layer', 'visibility', activeLayers.railways ? 'visible' : 'none');
      mapRef.current.setLayoutProperty('humanitarian-layer', 'visibility', activeLayers.humanitarian ? 'visible' : 'none');
    }
  }, [activeLayers.seamarks, activeLayers.railways, activeLayers.humanitarian]);

  return (
    <div className="absolute inset-0 bg-black">
      <Map
        ref={mapRef}
        style={{ width: '100%', height: '100%' }}
        initialViewState={{
          longitude: 0,
          latitude: 20,
          zoom: 1.5
        }}
        mapStyle={MAP_STYLE as any}
        projection="globe"
        interactiveLayerIds={['threats-layer', 'flights-layer', 'satellites-layer', 'orbits-layer', 'countries-fill', 'marine-layer', 'aqi-layer', 'ai-intelligence-layer', 'cameras-layer', 'nuclear-layer']}
        onMouseMove={onHover}
        onClick={onClick}
        cursor={hoverInfo ? 'pointer' : 'crosshair'}
      >
        <NavigationControl position="bottom-right" />
        <FullscreenControl position="bottom-right" />

        {/* Countries (Invisible for clicking, visible outline) */}
        <Source id="countries" type="geojson" data={countries}>
          <Layer
            id="countries-fill"
            type="fill"
            paint={{
              'fill-color': [
                'case',
                ['==', ['get', 'NAME'], selectedCountry || ''], 'rgba(255, 0, 0, 0.2)',
                ['==', ['get', 'NAME'], homeCountry || ''], 'rgba(6, 182, 212, 0.2)',
                'rgba(0, 0, 0, 0)'
              ],
              'fill-outline-color': 'rgba(255, 255, 255, 0.1)'
            }}
          />
        </Source>

        {/* Gravity Heatmap */}
        {activeLayers.gravity && (
          <Source id="gravity" type="geojson" data={gravityGeoJSON}>
            <Layer
              id="gravity-layer"
              type="heatmap"
              paint={{
                'heatmap-weight': ['get', 'weight'],
                'heatmap-intensity': 1,
                'heatmap-color': [
                  'interpolate', ['linear'], ['heatmap-density'],
                  0, 'rgba(33,102,172,0)',
                  0.2, 'rgb(103,169,207)',
                  0.4, 'rgb(209,229,240)',
                  0.6, 'rgb(253,219,199)',
                  0.8, 'rgb(239,138,98)',
                  1, 'rgb(178,24,43)'
                ],
                'heatmap-radius': 30,
                'heatmap-opacity': 0.6
              }}
            />
          </Source>
        )}

        {/* Magnetic Field Lines */}
        {activeLayers.magnetic && (
          <Source id="magnetic" type="geojson" data={magneticGeoJSON}>
            <Layer
              id="magnetic-layer"
              type="line"
              paint={{
                'line-color': '#a78bfa',
                'line-width': 1,
                'line-opacity': 0.4,
                'line-dasharray': [2, 4]
              }}
            />
          </Source>
        )}

        {/* Satellite Orbits */}
        {activeLayers.satellites && (
          <Source id="orbits" type="geojson" data={orbitsGeoJSON}>
            <Layer
              id="orbits-layer"
              type="line"
              paint={{
                'line-color': 'rgba(255, 255, 255, 0.2)',
                'line-width': 1,
                'line-dasharray': [2, 4]
              }}
            />
            {/* Highlighted orbit for selected satellite */}
            {selectedSatellite && (
              <Layer
                id="selected-orbit-layer"
                type="line"
                filter={['==', ['get', 'name'], selectedSatellite.name]}
                paint={{
                  'line-color': '#06b6d4',
                  'line-width': 2,
                  'line-opacity': 0.8
                }}
              />
            )}
          </Source>
        )}

        {/* Flights */}
        {activeLayers.flights && (
          <Source id="flights" type="geojson" data={flightsGeoJSON}>
            <Layer
              id="flights-layer"
              type="circle"
              paint={{
                'circle-radius': 3,
                'circle-color': '#fbbf24',
                'circle-opacity': 0.8
              }}
            />
          </Source>
        )}

        {/* Satellites (Current Position) */}
        {activeLayers.satellites && (
          <Source id="satellites" type="geojson" data={satellitesGeoJSON}>
            <Layer
              id="satellites-layer"
              type="circle"
              paint={{
                'circle-radius': 4,
                'circle-color': '#ffffff',
                'circle-opacity': 1,
                'circle-stroke-width': 1,
                'circle-stroke-color': '#000000'
              }}
            />
          </Source>
        )}

        {/* Satellite Labels (Visible when zoomed in) */}
        {activeLayers.satellites && (
          <Source id="satellite-labels" type="geojson" data={satelliteLabelsGeoJSON}>
            <Layer
              id="satellite-labels-layer"
              type="symbol"
              minzoom={4}
              layout={{
                'text-field': ['get', 'label'],
                'text-font': ['Open Sans Bold'],
                'text-size': 10,
                'text-offset': [0, 1.5],
                'text-anchor': 'top',
                'text-allow-overlap': false
              }}
              paint={{
                'text-color': '#ffffff',
                'text-halo-color': '#000000',
                'text-halo-width': 1
              }}
            />
          </Source>
        )}

        {/* Threats (Earthquakes, Wildfires, etc.) */}
        <Source id="threats" type="geojson" data={threatsGeoJSON}>
          <Layer
            id="threats-layer"
            type="circle"
            paint={{
              'circle-radius': [
                'match',
                ['get', 'level'],
                'critical', 12,
                'high', 8,
                'elevated', 6,
                4
              ],
              'circle-color': ['get', 'color'],
              'circle-opacity': 0.7,
              'circle-stroke-width': 2,
              'circle-stroke-color': 'rgba(255,255,255,0.5)'
            }}
          />
        </Source>

        {/* Marine Traffic */}
        {activeLayers.marine && (
          <Source id="marine" type="geojson" data={marineGeoJSON}>
            <Layer
              id="marine-layer"
              type="circle"
              paint={{
                'circle-radius': 2,
                'circle-color': '#38bdf8',
                'circle-opacity': 0.8
              }}
            />
          </Source>
        )}

        {/* Air Quality (AQI) */}
        {activeLayers.aqi && (
          <Source id="aqi" type="geojson" data={aqiGeoJSON}>
            <Layer
              id="aqi-layer"
              type="circle"
              paint={{
                'circle-radius': 6,
                'circle-color': ['get', 'color'],
                'circle-opacity': 0.6,
                'circle-blur': 0.5
              }}
            />
          </Source>
        )}

        {/* Global Events (GDELT) */}
        {activeLayers.gdelt && (
          <Source id="gdelt" type="geojson" data={gdeltGeoJSON}>
            <Layer
              id="gdelt-layer"
              type="circle"
              paint={{
                'circle-radius': 5,
                'circle-color': '#a855f7',
                'circle-opacity': 0.8,
                'circle-stroke-width': 1,
                'circle-stroke-color': '#ffffff'
              }}
            />
          </Source>
        )}

        {/* Nuclear Facilities */}
        {activeLayers.nuclear && (
          <Source id="nuclear" type="geojson" data={nuclearGeoJSON}>
            <Layer
              id="nuclear-layer"
              type="circle"
              paint={{
                'circle-radius': 6,
                'circle-color': '#facc15', // yellow-400
                'circle-opacity': 0.9,
                'circle-stroke-width': 2,
                'circle-stroke-color': '#000000'
              }}
            />
            <Layer
              id="nuclear-symbol"
              type="symbol"
              layout={{
                'icon-image': 'rocket-15', // Using a built-in icon if available, or just a circle
                'text-field': '☢',
                'text-size': 10,
                'text-offset': [0, 0],
                'text-anchor': 'center'
              }}
              paint={{
                'text-color': '#000000'
              }}
            />
          </Source>
        )}

        {/* Traffic Overlay */}
        {activeLayers.traffic && (
          <Layer
            id="traffic-layer"
            type="raster"
            source="traffic"
            paint={{
              'raster-opacity': 0.8
            }}
          />
        )}

        {/* AI Intelligence Events */}
        {activeLayers.aiIntelligence && (
          <Source id="ai-intelligence" type="geojson" data={aiIntelligenceGeoJSON}>
            <Layer
              id="ai-intelligence-layer"
              type="circle"
              paint={{
                'circle-radius': 8,
                'circle-color': ['get', 'color'],
                'circle-opacity': 0.9,
                'circle-stroke-width': 2,
                'circle-stroke-color': '#00ffff'
              }}
            />
            <Layer
              id="ai-intelligence-glow"
              type="circle"
              paint={{
                'circle-radius': 16,
                'circle-color': ['get', 'color'],
                'circle-opacity': 0.3,
                'circle-blur': 1
              }}
            />
          </Source>
        )}

        {/* Live Cameras */}
        {activeLayers.cameras && (
          <Source id="cameras" type="geojson" data={camerasGeoJSON}>
            <Layer
              id="cameras-layer"
              type="circle"
              paint={{
                'circle-radius': 6,
                'circle-color': '#f472b6', // pink-400
                'circle-opacity': 0.9,
                'circle-stroke-width': 1,
                'circle-stroke-color': '#ffffff'
              }}
            />
          </Source>
        )}

        {/* User Location */}
        {userLocation && (
          <Source id="user-location" type="geojson" data={userLocationGeoJSON}>
            <Layer
              id="user-location-layer"
              type="circle"
              paint={{
                'circle-radius': 6,
                'circle-color': '#3b82f6',
                'circle-stroke-width': 2,
                'circle-stroke-color': '#ffffff'
              }}
            />
            <Layer
              id="user-location-glow"
              type="circle"
              paint={{
                'circle-radius': 12,
                'circle-color': '#3b82f6',
                'circle-opacity': 0.4,
                'circle-blur': 1
              }}
            />
          </Source>
        )}

        {/* Weather Radar (RainViewer) */}
        {activeLayers.weather && weatherTime && (
          <Source 
            id="weather" 
            type="raster" 
            tiles={[`https://tilecache.rainviewer.com/v2/radar/${weatherTime}/256/{z}/{x}/{y}/2/1_1.png`]}
            tileSize={256}
          >
            <Layer
              id="weather-layer"
              type="raster"
              paint={{
                'raster-opacity': 0.6
              }}
            />
          </Source>
        )}

        {/* Day/Night Terminator */}
        {activeLayers.dayNight && dayNightPolygon && (
          <Source id="daynight" type="geojson" data={dayNightPolygon}>
            <Layer
              id="daynight-layer"
              type="fill"
              paint={{
                'fill-color': '#000000',
                'fill-opacity': 0.5
              }}
            />
          </Source>
        )}

        {/* Back Roads (OSM) */}
        {activeLayers.backRoads && (
          <Layer
            id="backroads-layer"
            type="raster"
            source="backRoads"
            minzoom={6}
            paint={{
              'raster-opacity': 0.5
            }}
          />
        )}

        {/* Railways (OpenRailwayMap) */}
        {activeLayers.railways && (
          <Layer
            id="railways-layer"
            type="raster"
            source="railways"
            minzoom={4}
            paint={{
              'raster-opacity': 0.8
            }}
          />
        )}

        {/* Sea Marks (OpenSeaMap) */}
        {activeLayers.seamarks && (
          <Layer
            id="seamarks-layer"
            type="raster"
            source="seamarks"
            minzoom={0}
            paint={{
              'raster-opacity': 0.8
            }}
          />
        )}

        {/* Humanitarian (HOT OSM) */}
        {activeLayers.humanitarian && (
          <Layer
            id="humanitarian-layer"
            type="raster"
            source="humanitarian"
            minzoom={0}
            paint={{
              'raster-opacity': 0.4
            }}
          />
        )}

        {/* Satellite Data Card */}
        {selectedSatellite && (
          <div className="absolute top-20 left-4 z-20 w-64 bg-slate-950/90 border border-slate-800 p-4 rounded-lg backdrop-blur-md shadow-2xl font-mono">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h4 className="text-cyan-400 font-bold text-sm uppercase tracking-widest">{selectedSatellite.name}</h4>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest">Satellite Intelligence</p>
              </div>
              <button 
                onClick={() => setSelectedSatellite(null)}
                className="text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between text-[10px] border-b border-slate-800/50 pb-1">
                <span className="text-slate-500 uppercase">Origin</span>
                <span className="text-slate-200 font-bold">{selectedSatellite.country}</span>
              </div>
              <div className="flex justify-between text-[10px] border-b border-slate-800/50 pb-1">
                <span className="text-slate-500 uppercase">Altitude</span>
                <span className="text-slate-200 font-bold">{selectedSatellite.altitude} km</span>
              </div>
              <div className="flex justify-between text-[10px] border-b border-slate-800/50 pb-1">
                <span className="text-slate-500 uppercase">Status</span>
                <span className="text-emerald-500 font-bold">ACTIVE</span>
              </div>
              <div className="flex justify-between text-[10px] border-b border-slate-800/50 pb-1">
                <span className="text-slate-500 uppercase">Position</span>
                <span className="text-slate-200 font-bold">{selectedSatellite.lat.toFixed(2)}°, {selectedSatellite.lng.toFixed(2)}°</span>
              </div>
            </div>
            
            <div className="mt-4 p-2 bg-slate-900/50 rounded border border-slate-800 text-[9px] text-slate-400 italic">
              Orbital parameters derived from real-time Celestrak TLE data.
            </div>
          </div>
        )}

        {/* Tooltip */}
        {hoverInfo && (
          <div
            className="absolute z-50 bg-slate-900/90 border border-slate-700 text-slate-200 px-3 py-2 rounded text-xs font-mono pointer-events-none shadow-xl backdrop-blur-sm"
            style={{ left: hoverInfo.x + 15, top: hoverInfo.y + 15 }}
          >
            <div className="font-bold mb-1">{hoverInfo.name}</div>
            {hoverInfo.details && <div className="text-slate-400 max-w-[200px] truncate">{hoverInfo.details}</div>}
          </div>
        )}
      </Map>
    </div>
  );
}
