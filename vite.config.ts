import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Dev/preview server gate for /admin.
 *
 * Express already gates /admin in production (when the built dist is served),
 * but the hosted preview proxies Vite on :3000. This middleware asks the
 * backend for the admin session before Vite serves the SPA shell, so an
 * anonymous visitor never receives the admin app — only the login page.
 */
function adminTokenGate(): Plugin {
  const middleware = (req: any, res: any, next: () => void) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();

    const pathname = new URL(req.url || "/", "http://localhost").pathname;
    if (pathname !== "/admin" && !pathname.startsWith("/admin/")) return next();

    const headers: Record<string, string> = {};
    if (req.headers.cookie) headers.cookie = String(req.headers.cookie);
    if (req.headers.authorization) headers.authorization = String(req.headers.authorization);
    if (req.headers["x-admin-token"]) {
      headers["x-admin-token"] = String(req.headers["x-admin-token"]);
    }

    const respond = (authenticated: boolean, html = "") => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
      res.setHeader("Vary", "Cookie, Authorization");

      if (authenticated) {
        if (pathname === "/admin/login" || pathname === "/admin/login/") {
          res.statusCode = 302;
          res.setHeader("Location", "/admin");
          return res.end();
        }
        return next();
      }

      res.statusCode = 200;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(
        html ||
          "<!doctype html><meta name='robots' content='noindex'><title>Admin Login</title><p>Login required.</p>"
      );
    };

    fetch("http://localhost:5001/api/admin/session", { headers })
      .then((r) => r.json())
      .then((j) => {
        if (j.authenticated) return respond(true);
        // The standalone login page lives in public/ and is served by Vite.
        return fetch(`http://${req.headers.host || "localhost:3000"}/admin-login.html`)
          .then((r) => r.text())
          .then((html) => respond(false, html))
          .catch(() => respond(false));
      })
      .catch(() => respond(false));
  };

  return {
    name: "admin-token-gate",
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "");
  return {
    plugins: [react(), tailwindcss(), adminTokenGate()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    server: {
      port: 3000,
      host: true,
      strictPort: true,
      // preview gateway (preview-*.space-z.ai) ke Host header ko allow karo
      allowedHosts: true,
      proxy: {
        // sab /api calls configured backend pe jati hain
        "/api": {
          target: env.VITE_BACKEND_URL || "http://localhost:5001",
          changeOrigin: true,
        },
      },
    },
  };
});
