import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const pages = ["index", "docs", "workspace", "login", "register", "admin"];

function openHomePage() {
  function redirect(req, res, next) {
    if (req.url === "/") {
      res.statusCode = 302;
      res.setHeader("Location", "/static/index.html");
      res.end();
      return;
    }
    next();
  }
  return {
    name: "open-home-page",
    configureServer(server) {
      server.middlewares.use(redirect);
    },
    configurePreviewServer(server) {
      server.middlewares.use(redirect);
    },
  };
}

export default defineConfig({
  publicDir: false,
  plugins: [react(), openHomePage()],
  server: {
    proxy: {
      "/api": "http://127.0.0.1:3000",
      "/swagger": "http://127.0.0.1:3000",
    },
  },
  build: {
    rollupOptions: {
      input: pages.map(function (page) {
        return "static/" + page + ".html";
      }),
    },
  },
});
