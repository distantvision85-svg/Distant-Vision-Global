import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured on the server.");
    }
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { "User-Agent": "aistudio-build" },
      },
    });
  }
  return geminiClient;
}

function extractGeminiError(error: any): { status: number; message: string } {
  const message = error?.message || "Unknown Gemini API error";
  const rawStatus = Number(error?.status ?? error?.code);
  if (Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 600) {
    return { status: rawStatus, message };
  }
  if (
    message.includes("429") ||
    message.includes("Quota exceeded") ||
    message.includes("RESOURCE_EXHAUSTED")
  ) {
    return { status: 429, message };
  }
  return { status: 500, message };
}

// Robust Proxy Cache System
class ProxyCache {
  private cache: any = null;
  private lastFetch = 0;
  private isFetching = false;
  private penaltyUntil = 0;
  private name: string;
  private ttl: number;
  private minInterval: number;
  private fallback: any;

  constructor(name: string, ttl: number, minInterval: number, fallback: any = null) {
    this.name = name;
    this.ttl = ttl;
    this.minInterval = minInterval;
    this.fallback = fallback;
  }

  async fetchData(fetchFn: () => Promise<any>) {
    const now = Date.now();

    // 1. Return cached data if valid
    if (this.cache && (now - this.lastFetch < this.ttl)) {
      return this.cache;
    }

    // 2. Check for active penalty (Circuit Breaker)
    if (now < this.penaltyUntil) {
      console.warn(`[${this.name}] Circuit breaker active for ${Math.round((this.penaltyUntil - now) / 1000)}s. Returning fallback/cache.`);
      return this.cache || this.fallback;
    }

    // 3. If already fetching, return cache/fallback
    if (this.isFetching) {
      return this.cache || this.fallback;
    }

    // 4. Respect minimum fetch interval
    if (now - this.lastFetch < this.minInterval) {
      return this.cache || this.fallback;
    }

    this.isFetching = true;
    let lastError: any = null;
    const maxRetries = 2;

    try {
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          if (attempt > 0) {
            console.log(`[${this.name}] Retry attempt ${attempt}/${maxRetries}...`);
            await new Promise(resolve => setTimeout(resolve, 2000 * attempt)); // Backoff
          }
          
          console.log(`[${this.name}] Fetching fresh data (attempt ${attempt + 1})...`);
          const data = await fetchFn();
          this.cache = data;
          this.lastFetch = Date.now();
          this.penaltyUntil = 0; // Reset penalty on success
          return data;
        } catch (error: any) {
          lastError = error;
          // Don't retry on 429
          if (error.status === 429 || error.message?.includes("429")) break;
          // Don't retry on certain errors
          if (error.message?.includes("Invalid JSON")) break;
        }
      }
      
      // If we reach here, all retries failed
      throw lastError;
    } catch (error: any) {
      const isTimeout = error.name === 'AbortError';
      const errorMessage = isTimeout ? 'Request timed out' : (error.message || 'Unknown error');
      
      const isRateLimit = error.status === 429 || errorMessage.includes("429") || errorMessage.includes("Quota exceeded");
      
      if (isRateLimit) {
        console.warn(`[${this.name}] Rate limited (429). Applying 1-hour penalty and using fallback data.`);
      } else {
        console.error(`[${this.name}] All fetch attempts failed:`, errorMessage);
      }
      
      // Apply penalty on 429, timeout, or other errors
      if (isRateLimit) {
        this.penaltyUntil = Date.now() + 3600000; // 1 hour penalty
      } else if (isTimeout) {
        this.penaltyUntil = Date.now() + 60000; // 1 minute penalty for timeout
      } else {
        this.penaltyUntil = Date.now() + 120000; // 2 minute penalty for general errors
      }

      return this.cache || this.fallback;
    } finally {
      this.isFetching = false;
    }
  }
}

// Static fallback data in case API is down or rate-limited
const GDELT_FALLBACK = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [-74.006, 40.7128] },
      properties: { title: "Global Intelligence Feed Active", url: "https://www.gdeltproject.org/" }
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [0.1278, 51.5074] },
      properties: { title: "Distant-Vision Global Monitoring Online", url: "https://www.gdeltproject.org/" }
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [139.6503, 35.6762] },
      properties: { title: "Data Stream Synchronized", url: "https://www.gdeltproject.org/" }
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [31.2357, 30.0444] },
      properties: { title: "Regional Node Connected", url: "https://www.gdeltproject.org/" }
    }
  ]
};

const CELESTRAK_FALLBACK = `ISS (ZARYA)             
1 25544U 98067A   24084.52654321  .00016717  00000-0  30123-3 0  9999
2 25544  51.6416  12.3456 0001234  45.6789  89.0123 15.49876543123456`;

const OPENSKY_FALLBACK = {
  time: Math.floor(Date.now() / 1000),
  states: [
    ["a808c5", "UAL123  ", "United States", 1711318342, 1711318342, -122.375, 37.619, 10000, false, 250, 180, 0, null, 10000, "1234", false, 0]
  ]
};

// Initialize Caches
const gdeltProxy = new ProxyCache("GDELT", 43200000, 3600000, GDELT_FALLBACK); // 12h TTL, 1h min interval
const celestrakProxy = new ProxyCache("Celestrak", 86400000, 3600000, CELESTRAK_FALLBACK); // 24h TTL, 1h min interval
const openskyProxy = new ProxyCache("OpenSky", 600000, 60000, OPENSKY_FALLBACK); // 10m TTL, 1m min interval
const rainviewerProxy = new ProxyCache("RainViewer", 600000, 60000); // 10m TTL, 1m min interval

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "1mb" }));

  // API Proxy for Celestrak (CORS workaround)
  app.get("/api/proxy/celestrak", async (req, res) => {
    const group = req.query.GROUP || 'visual';
    const format = req.query.FORMAT || 'tle';
    const url = `https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=${format}`;
    
    const data = await celestrakProxy.fetchData(async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Status ${response.status}`);
        return await response.text();
      } finally {
        clearTimeout(timeoutId);
      }
    });

    if (data) {
      res.setHeader('Content-Type', 'text/plain');
      res.send(data);
    } else {
      res.status(503).send("Service Unavailable");
    }
  });

  // API Proxy for OpenSky (CORS workaround)
  app.get("/api/proxy/opensky", async (req, res) => {
    const url = `https://opensky-network.org/api/states/all`;
    
    const data = await openskyProxy.fetchData(async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Status ${response.status}`);
        return await response.json();
      } finally {
        clearTimeout(timeoutId);
      }
    });

    if (data) {
      res.json(data);
    } else {
      res.status(503).json({ error: "Service Unavailable" });
    }
  });

  // API Proxy for RainViewer (CORS workaround)
  app.get("/api/proxy/rainviewer", async (req, res) => {
    const url = `https://api.rainviewer.com/public/weather-maps.json`;
    
    const data = await rainviewerProxy.fetchData(async () => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000); 
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Status ${response.status}`);
        return await response.json();
      } finally {
        clearTimeout(timeoutId);
      }
    });

    if (data) {
      res.json(data);
    } else {
      res.status(503).json({ error: "Service Unavailable" });
    }
  });

  // GDELT Fetch Logic
  const fetchGdeltData = async () => {
    const queries = [
      "(tone>5 OR tone<-5)",
      "tone<-5",
      "worldnews"
    ];
    
    let lastFetchError: any = null;
    
    for (const query of queries) {
      const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(query)}&mode=geoloc&format=geojson&maxrecords=75`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000); 
      
      try {
        console.log(`[GDELT] Attempting query: ${query}`);
        const response = await fetch(url, { 
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/plain, */*'
          }
        });
        
        if (!response.ok) {
          const err: any = new Error(`Status ${response.status}`);
          err.status = response.status;
          throw err;
        }

        const text = await response.text();
        if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) {
          throw new Error("Invalid JSON format from GDELT");
        }

        const parsed = JSON.parse(text);
        console.log(`[GDELT] Successfully fetched ${parsed.features?.length || 0} features with query: ${query}`);
        return parsed;
      } catch (error: any) {
        lastFetchError = error;
        if (error.status === 429) {
          console.warn(`[GDELT] Rate limited (429) on query "${query}". Skipping remaining queries.`);
          throw error;
        }
        console.warn(`[GDELT] Query "${query}" failed:`, error.message);
      } finally {
        clearTimeout(timeoutId);
      }
    }
    
    // Check if error was 429 before throwing generic error
    if (lastFetchError?.status === 429) {
      throw lastFetchError;
    }
    throw lastFetchError || new Error("All GDELT queries failed");
  };

  // API Proxy for GDELT (CORS workaround)
  app.get("/api/proxy/gdelt", async (req, res) => {
    const data = await gdeltProxy.fetchData(fetchGdeltData);

    if (data) {
      res.json(data);
    } else {
      res.status(503).json({ error: "Service Unavailable" });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Server-side Gemini: Deep Regional Threat Analysis
  app.post("/api/gemini/analyze-region", async (req, res) => {
    const rawCountry = req.body?.countryName;
    if (typeof rawCountry !== "string" || !rawCountry.trim() || rawCountry.trim().length > 200) {
      res.status(400).json({ error: "A valid countryName is required." });
      return;
    }

    const countryName = rawCountry.trim();
    const prompt = `You are an advanced OSINT (Open Source Intelligence) and strategic analysis AI.
  The user has requested a real-time early warning analysis for: ${countryName}.
  
  Using Google Search, find the most recent news, public satellite imagery reports, military movements, and geopolitical events regarding ${countryName}.
  
  Provide a highly analytical, objective, and strategic assessment.`;

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              threatLevel: {
                type: Type.STRING,
                description: "The current threat level based on recent activity.",
                enum: ["Low", "Elevated", "High", "Critical"],
              },
              summary: {
                type: Type.STRING,
                description: "A 2-3 sentence summary of the current situation.",
              },
              recentActivity: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Key recent military or geopolitical events.",
              },
              predictiveAnalysis: {
                type: Type.STRING,
                description: "Strategic prediction of what might happen next based on current data.",
              },
              dataSources: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Types of OSINT sources or specific news outlets found.",
              },
            },
            required: ["threatLevel", "summary", "recentActivity", "predictiveAnalysis", "dataSources"],
          },
          tools: [{ googleSearch: {} }],
        },
      });

      if (!response.text) {
        res.status(502).json({ error: "No response from AI" });
        return;
      }

      const result = JSON.parse(response.text);
      res.json(result);
    } catch (error: any) {
      const { status, message } = extractGeminiError(error);
      if (status === 429) {
        console.warn(`[Gemini] Rate limited on region scan for ${countryName}.`);
      } else {
        console.error("[Gemini] Error analyzing region:", message);
      }
      res.status(status).json({ error: message });
    }
  });

  // Server-side Gemini: Live Local Camera Discovery
  app.post("/api/gemini/discover-cameras", async (req, res) => {
    const rawCountry = req.body?.country;
    const rawCoords = req.body?.coords;

    if (typeof rawCountry !== "string" || !rawCountry.trim() || rawCountry.trim().length > 200) {
      res.status(400).json({ error: "A valid country is required." });
      return;
    }

    let coords: { lat: number; lng: number } | undefined;
    if (rawCoords !== undefined && rawCoords !== null) {
      if (
        typeof rawCoords !== "object" ||
        typeof rawCoords.lat !== "number" ||
        !Number.isFinite(rawCoords.lat) ||
        typeof rawCoords.lng !== "number" ||
        !Number.isFinite(rawCoords.lng)
      ) {
        res.status(400).json({ error: "Invalid coordinates format." });
        return;
      }
      coords = { lat: rawCoords.lat, lng: rawCoords.lng };
    }

    const country = rawCountry.trim();

    try {
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Find 3-5 active, public live webcam or traffic camera URLs for ${country}${coords ? ` near coordinates ${coords.lat}, ${coords.lng}` : ""}. 
      Prioritize official DOT traffic cams, weather stations, or major landmark streams. 
      Ensure the URLs are direct stream links or official embed pages if possible.`,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                url: { type: Type.STRING },
                type: { type: Type.STRING, enum: ["traffic", "weather", "landmark"] },
                lat: { type: Type.NUMBER },
                lng: { type: Type.NUMBER },
                provider: { type: Type.STRING },
              },
              required: ["title", "url", "type", "lat", "lng", "provider"],
            },
          },
        },
      });

      if (!response.text) {
        res.status(502).json({ error: "No response from AI" });
        return;
      }

      const cameras = JSON.parse(response.text).map((cam: any) => ({
        ...cam,
        id: Math.random().toString(36).slice(2, 11),
      }));

      res.json({ cameras });
    } catch (error: any) {
      const { status, message } = extractGeminiError(error);
      if (status === 429) {
        console.warn("[Gemini] Rate limited on local camera discovery.");
      } else {
        console.error("[Gemini] Camera discovery failed:", message);
      }
      res.status(status).json({ error: message });
    }
  });

  // Server-side Gemini: Multi-Agent Global Intelligence Scan (SSE stream)
  app.post("/api/gemini/global-scan", async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let closed = false;
    req.on("close", () => {
      closed = true;
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!closed) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const ai = getGeminiClient();

      sendEvent({
        type: "log",
        message: "[System] Deploying Chronos Agent for global news search...",
      });

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents:
          "Search for the top 8 most significant global news events happening in the last 24 hours across different continents. Provide a detailed list including locations.",
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              events: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    location: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ["title", "location", "description"],
                },
              },
            },
            required: ["events"],
          },
        },
      });

      if (!response.text) {
        throw new Error("No response from AI during global news search.");
      }

      const searchData = JSON.parse(response.text);
      const discoveredEvents = Array.isArray(searchData?.events) ? searchData.events : [];

      sendEvent({
        type: "log",
        message: `[Chronos] Found ${discoveredEvents.length} significant global events.`,
      });
      sendEvent({
        type: "log",
        message: "[System] Handing off data to Babel and Pathos for deep indexing...",
      });

      const analysisResponse = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Act as a Multi-Agent Intelligence System. For each of the following news events, provide a deep index analysis from three perspectives:
      
      1. Chronos (Event Indexer): Categorize the event type and confirm precise coordinates.
      2. Babel (Linguistic Analyst): Identify the primary language of reporting, key entities involved, and cultural context.
      3. Pathos (Tone Analyst): Calculate a tone score (-10 to +10), emotional intensity, and global impact.

      Events to analyze: ${JSON.stringify(discoveredEvents)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                lat: { type: Type.NUMBER },
                lng: { type: Type.NUMBER },
                agents: {
                  type: Type.OBJECT,
                  properties: {
                    chronos: {
                      type: Type.OBJECT,
                      properties: {
                        eventType: { type: Type.STRING },
                        timestamp: { type: Type.STRING },
                      },
                      required: ["eventType", "timestamp"],
                    },
                    babel: {
                      type: Type.OBJECT,
                      properties: {
                        language: { type: Type.STRING },
                        entities: { type: Type.ARRAY, items: { type: Type.STRING } },
                        context: { type: Type.STRING },
                      },
                      required: ["language", "entities", "context"],
                    },
                    pathos: {
                      type: Type.OBJECT,
                      properties: {
                        toneScore: { type: Type.NUMBER },
                        intensity: { type: Type.STRING },
                        impact: { type: Type.STRING },
                      },
                      required: ["toneScore", "intensity", "impact"],
                    },
                  },
                  required: ["chronos", "babel", "pathos"],
                },
              },
              required: ["title", "summary", "lat", "lng", "agents"],
            },
          },
        },
      });

      if (!analysisResponse.text) {
        throw new Error("No response from AI during deep indexing.");
      }

      const finalEvents = JSON.parse(analysisResponse.text).map((ev: any) => ({
        ...ev,
        id: Math.random().toString(36).slice(2, 11),
        color: ev.agents.pathos.toneScore < 0 ? "#ef4444" : "#22c55e",
      }));

      sendEvent({ type: "log", message: "[Babel] Linguistic patterns mapped." });
      sendEvent({
        type: "log",
        message: "[Pathos] Emotional resonance and impact scores finalized.",
      });
      sendEvent({
        type: "log",
        message: `[System] AI Intelligence Scan Complete. Mapping ${finalEvents.length} high-fidelity nodes.`,
      });
      sendEvent({ type: "result", events: finalEvents });
    } catch (error: any) {
      const { status, message } = extractGeminiError(error);
      if (status === 429) {
        console.warn("[Gemini] Rate limited during global intelligence scan.");
      } else {
        console.error("[Gemini] Global intelligence scan failed:", message);
      }
      sendEvent({ type: "error", status, message });
    } finally {
      if (!closed) {
        res.end();
      }
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    // Removed initial fetch to avoid hitting rate limits on frequent server restarts
  });
}

startServer();
