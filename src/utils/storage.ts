import localforage from 'localforage';

export async function fetchWithCache(url: string, key: string, maxAgeMs: number = 3600000) {
  // 1. Try to load from cache first
  try {
    const cached: any = await localforage.getItem(key);
    if (cached && cached.data) {
      const age = Date.now() - cached.timestamp;
      if (age < maxAgeMs) {
        console.log(`Loaded ${key} from cache (age: ${Math.round(age/1000)}s)`);
        let data = cached.data;
        // Ensure strings that look like JSON are parsed if needed
        if (typeof data === 'string' && !url.includes('celestrak.org') && (data.trim().startsWith('{') || data.trim().startsWith('['))) {
          try {
            data = JSON.parse(data);
          } catch (e) {}
        }
        return data;
      }
    }
  } catch (e) {
    console.warn('Failed to read from cache', e);
  }

  // 2. Fetch with retry logic
  let lastError: any = null;
  const retries = 2;
  
  for (let i = 0; i <= retries; i++) {
    try {
      if (i > 0) {
        console.log(`Retrying fetch for ${url} (attempt ${i + 1}/${retries + 1})...`);
        await new Promise(resolve => setTimeout(resolve, 1000 * i)); // Exponential-ish backoff
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Network response was not ok: ${response.status}`);
        
        let data;
        // Special case for Celestrak TLE data which is plain text
        if (url.includes('celestrak.org') || url.includes('FORMAT=tle')) {
          data = await response.text();
        } else {
          const text = await response.text();
          // Robust JSON detection
          const trimmed = text.trim();
          if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
            try {
              data = JSON.parse(trimmed);
            } catch (e) {
              console.warn(`Failed to parse JSON for ${url}, falling back to text`, e);
              data = text;
            }
          } else {
            data = text;
          }
        }

        // Store in cache
        await localforage.setItem(key, {
          timestamp: Date.now(),
          data
        });
        
        return data;
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (error) {
      lastError = error;
      // Don't retry on 429
      if (error instanceof Error && error.message.includes('429')) break;
    }
  }

  // 3. Final fallback: try to load ANY cached data even if stale
  console.warn(`Fetch failed for ${url} after ${retries + 1} attempts. Falling back to stale cache...`, lastError);
  try {
    const cached: any = await localforage.getItem(key);
    if (cached && cached.data) {
      let data = cached.data;
      if (typeof data === 'string' && !url.includes('celestrak.org') && (data.trim().startsWith('{') || data.trim().startsWith('['))) {
        try {
          data = JSON.parse(data);
        } catch (e) {}
      }
      return data;
    }
  } catch (e) {}
  
  return null;
}
