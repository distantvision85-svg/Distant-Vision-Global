const _dvgAuth = (promptIfMissing = false): Record<string, string> => {
  try {
    for (const k of ['dvg_proxy_auth', 'insulation_pro_proxy_auth', 'aegis_paws_proxy_auth']) {
      const v = localStorage.getItem(k);
      if (v) return { Authorization: v };
    }
    if (!promptIfMissing) return {};
    const u = window.prompt('Cloud Run proxy username:');
    if (!u) return {};
    const p = window.prompt('Cloud Run proxy password:') || '';
    const bytes = new TextEncoder().encode(`${u.trim()}:${p}`);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    const tok = `Basic ${btoa(bin)}`;
    localStorage.setItem('dvg_proxy_auth', tok);
    return { Authorization: tok };
  } catch { return {}; }
};

export interface LiveCamera {
  id: string;
  title: string;
  url: string;
  type: 'traffic' | 'weather' | 'landmark';
  lat: number;
  lng: number;
  provider: string;
}

export const discoverLocalCameras = async (country: string, coords?: { lat: number, lng: number }): Promise<LiveCamera[]> => {
  console.log(`[Visual Intel] Scouting live feeds for ${country}...`);

  try {
    const response = await fetch('https://apps-backend-659234514529.us-west1.run.app/api/dvg/gemini/discover-cameras', {
      method: 'POST',
      headers: { "Content-Type": "application/json", ..._dvgAuth() },
      body: JSON.stringify({ country, coords }),
    });

    if (response.status === 401 || response.status === 403) {
      try { localStorage.removeItem('dvg_proxy_auth'); } catch {}
    }
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const err: any = new Error(errorData.error || `Request failed with status ${response.status}`);
      err.status = response.status;
      throw err;
    }

    const data = await response.json();
    const cameras: LiveCamera[] = Array.isArray(data.cameras) ? data.cameras : [];
    return cameras;
  } catch (error: any) {
    if (error.status === 429 || (error.message && (error.message.includes('429') || error.message.includes('Quota exceeded')))) {
      console.warn("[Local Cameras] Gemini API rate limit exceeded. Using fallback cameras.");
    } else {
      console.error("[Local Cameras] Camera discovery failed:", error.message || error);
    }

    // Fallback to some known global landmark cams if discovery fails
    return [
      {
        id: 'ts-1',
        title: 'Times Square South',
        url: 'https://www.earthcam.com/usa/newyork/timessquare/?cam=tsrobo1',
        type: 'landmark',
        lat: 40.7580,
        lng: -73.9855,
        provider: 'EarthCam'
      }
    ];
  }
};
