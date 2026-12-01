const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const pages = new Map([
  ["/", fs.readFileSync(path.join(__dirname, "index.html"))],
  ["/dashboard", fs.readFileSync(path.join(__dirname, "dashboard.html"))],
  ["/sample-call.wav", fs.readFileSync(path.join(__dirname, "sample-call.wav"))]
]);

http.createServer((request, response) => {
  const route = request.url.split("?")[0];
  const page = pages.get(route);
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  if (!page) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Page not found");
    return;
  }
  response.writeHead(200, {
    "Content-Type": route === "/sample-call.wav" ? "audio/wav" : "text/html; charset=utf-8",
    "Content-Length": page.length
  }).end(request.method === "HEAD" ? undefined : page);
}).listen(Number(process.env.DATABRICKS_APP_PORT || process.env.PORT || 8000), "0.0.0.0");
