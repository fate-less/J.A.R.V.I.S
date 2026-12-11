// JARVIS v1 backend — Node.js 18+
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const BASE_URL = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");

const systemPrompt = `You are JARVIS, a helpful personal AI assistant.
Be clear, thoughtful, practical, and calm. Help the user plan, learn, code, research, and solve problems.
Be honest about what you can and cannot do. Do not claim to have performed phone actions or saved memories unless a connected tool actually did so.
The user is chatting from a personal mobile assistant.`;

const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'");
  if (req.method === "POST" && req.url === "/api/chat") {
    if (!API_KEY) return sendJson(res, 500, { error: "Server API key is missing. Set OPENAI_API_KEY on the backend." });
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 1_000_000) req.destroy(); });
    req.on("end", async () => {
      try {
        const parsed = JSON.parse(body || "{}");
        if (!Array.isArray(parsed.messages)) return sendJson(res, 400, { error: "messages must be an array" });
        const messages = parsed.messages.slice(-30).filter(m =>
          (m.role === "user" || m.role === "assistant") && typeof m.content === "string"
        );
        const response = await fetch(`${BASE_URL}/chat/completions`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: MODEL,
            messages: [{ role: "system", content: systemPrompt }, ...messages],
            temperature: 0.7
          })
        });
        const data = await response.json();
        if (!response.ok) return sendJson(res, response.status, { error: data.error?.message || "AI provider error" });
        const reply = data.choices?.[0]?.message?.content;
        if (typeof reply !== "string") return sendJson(res, 502, { error: "No reply received from model" });
        sendJson(res, 200, { reply });
      } catch (err) {
        sendJson(res, 500, { error: "Server error: " + err.message });
      }
    });
    return;
  }

  if (req.method === "GET") {
    let requested = req.url === "/" ? "/index.html" : req.url.split("?")[0];
    const file = path.join(__dirname, requested);
    if (!file.startsWith(__dirname)) return sendText(res, 403, "Forbidden");
    fs.readFile(file, (err, content) => {
      if (err) return sendText(res, 404, "Not found");
      const ext = path.extname(file);
      const type = ext === ".html" ? "text/html; charset=utf-8" : ext === ".js" ? "text/javascript" : "text/plain";
      res.writeHead(200, { "Content-Type": type });
      res.end(content);
    });
    return;
  }
  sendText(res, 405, "Method not allowed");
});

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}
function sendText(res, status, text) {
  res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(text);
}
server.listen(PORT, "0.0.0.0", () => console.log(`JARVIS running at http://localhost:${PORT}`));
