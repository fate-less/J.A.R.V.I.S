JARVIS v1 — Android-friendly personal AI chat

Files:
- index.html: mobile chat interface
- server.js: Node backend that calls an OpenAI-compatible chat API
- package.json: start command

Security:
Never put your API key in index.html or any browser JavaScript.
Set OPENAI_API_KEY in the backend's environment.
You can optionally set OPENAI_MODEL and OPENAI_BASE_URL.

Run:
1. Install Node.js 18+ on a computer or hosting environment.
2. In this folder, set OPENAI_API_KEY as an environment variable.
3. Run: npm start
4. Open http://localhost:3000

This initial version keeps conversation history in the page's memory only; reloading clears it.
It does not yet have persistent memory, voice, or Android app-control permissions.
