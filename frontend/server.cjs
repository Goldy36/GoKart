const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { URL } = require("node:url");

const distDir = path.resolve(__dirname, "dist");
const indexHtmlPath = path.join(distDir, "index.html");
const port = Number(process.env.PORT || 5173);
const host = process.env.HOST || "127.0.0.1";
const isCheckMode = process.argv.includes("--check");

const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".ico", "image/x-icon"],
  [".map", "application/json; charset=utf-8"]
]);

const ensureDistReady = () => {
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error("Missing frontend/dist/index.html. The checked-in production bundle is required to start the app.");
  }
};

const getContentType = (filePath) => contentTypes.get(path.extname(filePath).toLowerCase()) || "application/octet-stream";

const sendFile = (res, filePath, statusCode = 200) => {
  const stream = fs.createReadStream(filePath);
  res.writeHead(statusCode, {
    "Content-Type": getContentType(filePath),
    "Cache-Control": filePath.endsWith(".html") ? "no-cache" : "public, max-age=31536000, immutable"
  });
  stream.on("error", (error) => {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Failed to read file: ${error.message}`);
  });
  stream.pipe(res);
};

const resolveRequestPath = (pathname) => {
  const safePath = decodeURIComponent(pathname).replace(/^\/+/, "");
  const resolved = path.resolve(distDir, safePath);
  if (!resolved.startsWith(distDir)) return null;
  return resolved;
};

const requestHandler = (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || `${host}:${port}`}`);
  const method = req.method || "GET";

  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    res.end("Method Not Allowed");
    return;
  }

  const pathname = url.pathname;
  const resolvedPath = resolveRequestPath(pathname);

  if (resolvedPath && fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
    if (method === "HEAD") {
      res.writeHead(200, {
        "Content-Type": getContentType(resolvedPath),
        "Cache-Control": resolvedPath.endsWith(".html") ? "no-cache" : "public, max-age=31536000, immutable"
      });
      res.end();
      return;
    }
    sendFile(res, resolvedPath);
    return;
  }

  if (method === "HEAD") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
    res.end();
    return;
  }

  sendFile(res, indexHtmlPath);
};

try {
  ensureDistReady();
  if (isCheckMode) {
    console.log("Frontend production bundle is present.");
    process.exit(0);
  }

  http.createServer(requestHandler).listen(port, host, () => {
    console.log(`GoKart frontend serving dist at http://${host}:${port}`);
  });
} catch (error) {
  console.error(error.message || error);
  process.exit(1);
}
