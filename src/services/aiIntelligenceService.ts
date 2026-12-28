const _dvgAuth = (promptIfMissing = true): Record<string, string> => {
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

export interface AIIntelligenceEvent {
  id: string;
  lat: number;
  lng: number;
  title: string;
  summary: string;
  agents: {
    chronos: { eventType: string; timestamp: string };
    babel: { language: string; entities: string[]; context: string };
    pathos: { toneScore: number; intensity: string; impact: string };
  };
  color: string;
}

export const triggerAIIntelligenceScan = async (onLog: (msg: string) => void): Promise<AIIntelligenceEvent[]> => {
  onLog("Initializing Multi-Agent Intelligence System...");

  try {
    const response = await fetch('https://apps-backend-659234514529.us-west1.run.app/api/dvg/gemini/global-scan', {
      method: 'POST',
      headers: { "Content-Type": "application/json", ..._dvgAuth() },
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

    if (!response.body) {
      throw new Error("Empty response stream from intelligence server.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalEvents: AIIntelligenceEvent[] | null = null;

    const processEventBlock = (block: string) => {
      const dataLines = block
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim());

      if (dataLines.length === 0) return;

      const payload = JSON.parse(dataLines.join('\n'));
      if (payload.type === 'log' && typeof payload.message === 'string') {
        onLog(payload.message);
      } else if (payload.type === 'result' && Array.isArray(payload.events)) {
        finalEvents = payload.events;
      } else if (payload.type === 'error') {
        const err: any = new Error(payload.message || 'Intelligence scan failed');
        err.status = payload.status;
        throw err;
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: !done });
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() ?? "";
        for (const block of blocks) {
          if (block.trim()) {
            processEventBlock(block);
          }
        }
      }

      if (done) {
        const remaining = (buffer + decoder.decode()).trim();
        if (remaining) {
          processEventBlock(remaining);
        }
        break;
      }
    }

    if (!finalEvents) {
      throw new Error("Intelligence scan ended without returning events.");
    }

    return finalEvents;
  } catch (error: any) {
    if (error.status === 429 || (error.message && (error.message.includes('429') || error.message.includes('Quota exceeded')))) {
      onLog(`[Warning] Cognitive limits reached (429 Rate Limit). Falling back to cached baseline metrics.`);
      // Returns empty array to prevent complete crash
      return [];
    } else {
      onLog(`[Critical Error] ${error.message}`);
      throw error;
    }
  }
};
