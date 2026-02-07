import type { Express, Request, Response } from "express";
import { type Server } from "http";
import { createProxyMiddleware, fixRequestBody } from "http-proxy-middleware";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";

const PYTHON_BACKEND_PORT = 5001;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  const apiProxy = createProxyMiddleware({
    target: `http://127.0.0.1:${PYTHON_BACKEND_PORT}`,
    changeOrigin: true,
    timeout: 120000,
    proxyTimeout: 120000,
    on: {
      proxyReq: fixRequestBody,
      error: (err, req, res) => {
        console.error("Proxy error:", err.message);
        if (res && "writeHead" in res) {
          (res as any).writeHead(502, { "Content-Type": "application/json" });
          (res as any).end(
            JSON.stringify({
              success: false,
              error: "Backend unavailable",
              details: "The Python backend is not responding. Please try again.",
            })
          );
        }
      },
      proxyRes: (proxyRes, req) => {
        console.log(
          `Proxy response: ${req.method} ${req.url} -> ${proxyRes.statusCode}`
        );
      },
    },
  });

  app.post("/api/analyze-video", apiProxy);
  app.get("/api/health", apiProxy);
  app.post("/api/generate-pdf", apiProxy);
  app.post("/api/chat", apiProxy);

  return httpServer;
}
