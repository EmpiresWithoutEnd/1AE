import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "fs";
import { resolve, extname } from "path";

const MIME = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp",
};

export default defineConfig({
  plugins: [
    react(),
    {
      name: "serve-assets",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/Assets/")) {
            const filePath = resolve(process.cwd(), req.url.slice(1));
            try {
              const data = readFileSync(filePath);
              res.setHeader("Content-Type", MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream");
              res.end(data);
              return;
            } catch (_) { /* fall through */ }
          }
          next();
        });
      },
    },
  ],
});
