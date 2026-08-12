import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON parsing middleware
  app.use(express.json());

  // Request logging middleware
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  // CORS middleware for all API routes
  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type,Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Proxy endpoint to handle Referer header
  app.get('/api/proxy', async (req, res) => {
    const { url, referrer } = req.query;
    if (!url) return res.status(400).send('URL is required');

    try {
      const targetUrl = decodeURIComponent(url as string);
      const response = await fetch(targetUrl, {
        headers: {
          'Referer': referrer as string || '',
          'Origin': referrer as string || '',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
      });

      if (!response.ok) {
        console.error(`Proxy fetch failed: ${response.status} ${response.statusText} for ${targetUrl}`);
        return res.status(response.status).send(`Target returned ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (contentType) res.setHeader('content-type', contentType);
      
      // Forward some other useful headers
      const cacheControl = response.headers.get('cache-control');
      if (cacheControl) res.setHeader('cache-control', cacheControl);

      const body = await response.arrayBuffer();
      res.send(Buffer.from(body));
    } catch (err) {
      console.error('Proxy error:', err);
      res.status(500).send('Proxy error');
    }
  });

  // Admin Status API
  app.get('/api/admin/status', (req, res) => {
    res.json({
      status: 'online',
      version: '2.1.0',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      serverTime: new Date().toISOString(),
      adminServer: 'Active'
    });
  });

  // Admin Logs API (Mocked for now)
  app.get('/api/admin/logs', (req, res) => {
    res.json([
      { id: 1, action: 'Admin Server Started', timestamp: new Date().toISOString(), user: 'SYSTEM' },
      { id: 2, action: 'Security Rules Deployed', timestamp: new Date().toISOString(), user: 'SYSTEM' }
    ]);
  });

  // Channel Description API using server-side Gemini
  app.post('/api/channel/description', async (req, res) => {
    const { channelName } = req.body;
    if (!channelName) {
      return res.status(400).json({ error: 'channelName is required' });
    }

    const generateFallbackDescription = (name: string) => {
      const lower = name.toLowerCase();
      if (lower.includes('sport') || lower.includes('espn') || lower.includes('fox') || lower.includes('bein')) {
        return `${name} is a premier sports broadcasting network delivering live matches, expert analysis, and sporting events from around the globe.`;
      } else if (lower.includes('news') || lower.includes('cnn') || lower.includes('bbc') || lower.includes('msnbc')) {
        return `${name} delivers 24/7 breaking news coverage, global reporting, and in-depth political and economic analysis.`;
      } else if (lower.includes('movie') || lower.includes('hbo') || lower.includes('cinema') || lower.includes('film')) {
        return `${name} features blockbuster movies, acclaimed cinema releases, and round-the-clock entertainment programming.`;
      } else if (lower.includes('doc') || lower.includes('history') || lower.includes('natgeo') || lower.includes('discovery')) {
        return `${name} offers engaging documentary programming, science exploration, and educational wildlife series.`;
      } else {
        return `${name} provides quality television programming, entertainment, and live viewing experiences for audiences worldwide.`;
      }
    };

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        console.warn("GEMINI_API_KEY environment variable is not defined");
        return res.json({ description: generateFallbackDescription(channelName) });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const modelsToTry = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash"];
      let text = "";

      for (const model of modelsToTry) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: [{ role: "user", parts: [{ text: `Provide a brief, professional description (max 2 sentences) for the TV channel: ${channelName}. If it's a well-known channel, mention its main content type (e.g., news, sports, entertainment).` }] }],
          });
          if (response.text) {
            text = response.text;
            break;
          }
        } catch (modelErr: any) {
          // If quota exceeded or rate limited, don't spam warnings and can fallback immediately if needed
          const msg = modelErr?.message || String(modelErr);
          if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Quota exceeded')) {
            console.warn(`Rate limit / quota exceeded for ${model}, switching to fallback.`);
            break;
          }
          console.warn(`Model ${model} failed:`, msg);
        }
      }

      if (!text) {
        text = generateFallbackDescription(channelName);
      }

      res.json({ description: text });
    } catch (err: any) {
      console.error('Failed to generate channel description:', err);
      // Return graceful fallback instead of 500 error
      res.json({ description: generateFallbackDescription(channelName) });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false, // Explicitly disable HMR to suppress WebSocket errors in AI Studio
        watch: {
          usePolling: true,
          interval: 1000
        }
      },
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
  });
}

startServer();
