import type { Express } from "express";
import { createServer, type Server } from "http";
import { createProxyMiddleware } from "http-proxy-middleware";

const PYTHON_BACKEND_PORT = 5001;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(
    "/api",
    createProxyMiddleware({
      target: `http://127.0.0.1:${PYTHON_BACKEND_PORT}/api`,
      changeOrigin: true,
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
      },
    })
  );

  return httpServer;
}
