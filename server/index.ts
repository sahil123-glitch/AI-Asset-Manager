import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { spawn, type ChildProcess } from "child_process";
import nodeHttp from "http";
import { setPythonReady } from "./python-state";

const app = express();
const httpServer = createServer(app);

let pythonProcess: ChildProcess | null = null;

function waitForPythonReady(maxRetries = 30, interval = 2000): Promise<boolean> {
  return new Promise((resolve) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      const req = nodeHttp.get("http://127.0.0.1:5002/api/health", (res) => {
        if (res.statusCode === 200) {
          setPythonReady(true);
          console.log(`[python] Backend is ready (attempt ${attempts})`);
          resolve(true);
        } else {
          retry();
        }
      });
      req.on("error", () => retry());
      req.setTimeout(2000, () => { req.destroy(); retry(); });

      function retry() {
        if (attempts >= maxRetries) {
          console.error(`[python] Backend failed to start after ${maxRetries} attempts`);
          resolve(false);
        } else {
          setTimeout(check, interval);
        }
      }
    };
    check();
  });
}

function startPythonBackend() {
  console.log("Starting Python FastAPI backend on port 5002...");
  setPythonReady(false);

  const proc = spawn("python", [
    "-m", "uvicorn", "backend.main:app",
    "--host", "127.0.0.1",
    "--port", "5002"
  ], {
    stdio: "pipe",
    env: { ...process.env }
  });

  proc.stdout.on("data", (data) => {
    console.log(`[python] ${data.toString().trim()}`);
  });

  proc.stderr.on("data", (data) => {
    const msg = data.toString().trim();
    if (!msg.includes("FutureWarning")) {
      console.log(`[python] ${msg}`);
    }
  });

  proc.on("error", (err) => {
    console.error("Failed to start Python backend:", err.message);
  });

  proc.on("exit", (code) => {
    console.error(`Python backend exited with code ${code}`);
    setPythonReady(false);
    pythonProcess = null;
    if (code !== 0) {
      console.log("[python] Restarting backend in 3 seconds...");
      setTimeout(() => {
        pythonProcess = startPythonBackend();
        waitForPythonReady();
      }, 3000);
    }
  });

  pythonProcess = proc;
  return proc;
}

startPythonBackend();
waitForPythonReady().then((ready) => {
  if (!ready) {
    console.error("[python] WARNING: Backend may not be available");
  }
});

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  await registerRoutes(httpServer, app);

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
