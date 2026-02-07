import type { Express, Request, Response } from "express";
import { type Server } from "http";
import { createProxyMiddleware, fixRequestBody } from "http-proxy-middleware";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { isPythonReady } from "./python-state";

const PYTHON_BACKEND_PORT = 5001;

function checkBackendReady(req: Request, res: Response, next: Function) {
  if (!isPythonReady()) {
    return res.status(503).json({
      success: false,
      error: "Backend starting up",
      details: "The AI backend is still initializing. Please wait a moment and try again.",
    });
  }
  next();
}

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
              details:
                "The AI backend is not responding. It may be restarting. Please try again in a few seconds.",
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

  app.post("/api/analyze-video", checkBackendReady, apiProxy);
  app.get("/api/health", apiProxy);
  app.post("/api/generate-pdf", checkBackendReady, apiProxy);
  app.post("/api/chat", checkBackendReady, apiProxy);

  app.all("/api/{*path}", (req: Request, res: Response) => {
    res.status(404).json({
      error: "Not found",
      details: `${req.method} ${req.path} is not a valid API endpoint. Use POST for analyze-video, chat, and generate-pdf.`,
    });
  });

  return httpServer;
}
