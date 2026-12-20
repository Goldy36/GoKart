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
    throw new Error("Missing frontend/dist/index.html. Run npm run build first.");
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
    res.destroy();
  });
  stream.pipe(res);
};

const resolveRequestPath = (pathname) => {
  const safePath = decodeURIComponent(pathname).replace(/^\/+/, "");
  const resolved = path.resolve(distDir, safePath);
  if (!resolved.startsWith(distDir + path.sep)) return null;
  return resolved;
};

const requestHandler = (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("Content-Security-Policy", "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; connect-src 'self' https: wss: http://localhost:5000 ws://localhost:5000 http://127.0.0.1:5000 ws://127.0.0.1:5000");
  let resolvedPath;
  try {
    resolvedPath = resolveRequestPath(new URL(req.url, "http://localhost").pathname);
    if (resolvedPath?.includes("\0")) throw new Error();
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  const method = req.method || "GET";

  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    res.end("Method Not Allowed");
    return;
  }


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
