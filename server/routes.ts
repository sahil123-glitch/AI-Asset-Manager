import type { Express } from "express";
import { type Server } from "http";
import { createProxyMiddleware } from "http-proxy-middleware";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";

const PYTHON_BACKEND_PORT = 5001;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication first
  await setupAuth(app);
  registerAuthRoutes(app);

  // Proxy API requests to Python backend (excluding auth routes)
  const apiProxy = createProxyMiddleware({
    target: `http://127.0.0.1:${PYTHON_BACKEND_PORT}`,
    changeOrigin: true,
    timeout: 120000,
    proxyTimeout: 120000,
    on: {
      error: (err, req, res) => {
        console.error("Proxy error:", err.message);
        if (res && "writeHead" in res) {
          (res as any).writeHead(502, { "Content-Type": "application/json" });
          (res as any).end(
            JSON.stringify({
              error: "Backend unavailable",
              details:
                "The Python backend is not running. Please start it with: python -m uvicorn backend.main:app --host 0.0.0.0 --port 5001",
            })
          );
        }
      },
      proxyRes: (proxyRes, req, res) => {
        console.log(`Proxy response: ${req.method} ${req.url} -> ${proxyRes.statusCode}`);
      },
    },
  });

  // Handle specific API routes - proxy to Python backend
  app.post("/api/analyze-video", apiProxy);
  app.get("/api/health", apiProxy);
  app.post("/api/generate-pdf", apiProxy);
  app.post("/api/chat", apiProxy);

  return httpServer;
}
