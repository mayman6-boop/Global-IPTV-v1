import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Proxy endpoint to handle Referer header
  app.get('/api/proxy', async (req, res) => {
    const { url, referrer } = req.query;
    if (!url) return res.status(400).send('URL is required');

    // Add CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }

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
  });
}

startServer();
