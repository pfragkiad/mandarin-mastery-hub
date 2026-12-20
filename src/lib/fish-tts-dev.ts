import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";
import { loadEnv } from "vite";
import { handleAdminAccess } from "./admin-access-server";
import { fishPronunciationText } from "./fish-pronunciation";

const endpoint = "/__local/fish-tts";
// Fish Audio's native Standard Mandarin voice "普通话" (educational, clear narration).
// The English demo voice "Sarah" spoke cross-lingual Chinese with a foreign accent.
const voice = "9cfa30b01e1a49108846e9db850052cf";

// This personal-use proxy is available only to a browser on the local machine.
function isLocalRequest(req: IncomingMessage): boolean {
  const remote = req.socket.remoteAddress;
  if (remote !== "127.0.0.1" && remote !== "::1" && remote !== "::ffff:127.0.0.1") return false;
  try {
    const url = new URL(`http://${req.headers.host}`);
    return (
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
      (!req.headers.origin || req.headers.origin === url.origin)
    );
  } catch {
    return false;
  }
}

function reply(res: ServerResponse, status: number, message: string) {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(message);
}

export function fishTtsDevPlugin(): Plugin {
  return {
    name: "local-fish-tts",
    apply: "serve",
    configureServer(server) {
      const envDir = server.config.envDir ?? server.config.root;
      const key = loadEnv(server.config.mode, envDir, "FISH_AUDIO_API_KEY")[
        "FISH_AUDIO_API_KEY"
      ]?.trim();
      const adminCode = loadEnv(server.config.mode, envDir, "ADMIN_ACCESS_CODE")[
        "ADMIN_ACCESS_CODE"
      ];
      server.middlewares.use("/api/admin-access", (req, res) => {
        void (async () => {
          if (!isLocalRequest(req))
            return reply(res, 403, "Admin access is only available locally.");
          const requestHeaders = new Headers();
          if (req.headers.origin) requestHeaders.set("origin", req.headers.origin);
          const code = req.headers["x-admin-access-code"];
          if (typeof code === "string") requestHeaders.set("x-admin-access-code", code);
          const request = new Request(`http://${req.headers.host}/api/admin-access`, {
            method: req.method ?? "GET",
            headers: requestHeaders,
          });
          const response = await handleAdminAccess(request, {
            ADMIN_ACCESS_CODE: adminCode,
            FISH_AUDIO_API_KEY: key,
          });
          res.writeHead(response.status, {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          });
          res.end(await response.text());
        })().catch(() => {
          if (!res.headersSent) reply(res, 500, "Admin access is unavailable.");
          else res.destroy();
        });
      });
      server.middlewares.use(endpoint, (req, res) => {
        void (async () => {
          if (!isLocalRequest(req)) return reply(res, 403, "Fish audio is only available locally.");
          if (req.method === "GET")
            return reply(
              res,
              key ? 200 : 503,
              key ? "configured" : "Fish API key is not configured.",
            );
          if (req.method !== "POST") return reply(res, 405, "Method not allowed.");
          if (!req.headers.origin)
            return reply(res, 403, "A same-origin browser request is required.");
          if (!key) return reply(res, 503, "Fish API key is not configured.");
          if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] ?? ""))
            return reply(res, 415, "JSON is required.");

          let body = "";
          req.setEncoding("utf8");
          for await (const chunk of req) {
            body += String(chunk);
            if (body.length > 4096) return reply(res, 413, "Text is too long.");
          }
          let text: unknown;
          let reading: unknown;
          try {
            const payload: unknown = JSON.parse(body);
            text =
              typeof payload === "object" && payload !== null && "text" in payload
                ? payload.text
                : undefined;
            reading =
              typeof payload === "object" && payload !== null && "reading" in payload
                ? payload.reading
                : undefined;
          } catch {
            return reply(res, 400, "Invalid JSON.");
          }
          if (
            typeof text !== "string" ||
            text.length > 300 ||
            !/\p{Script=Han}/u.test(text) ||
            !/^[\p{Script=Han}\p{P}\p{N}\p{Z}\s]+$/u.test(text)
          ) {
            return reply(res, 400, "Enter Mandarin text of up to 300 characters.");
          }
          if (reading !== undefined && (typeof reading !== "string" || reading.length > 4000))
            return reply(res, 400, "The recorded reading is invalid.");
          // Pin each Han syllable only when its existing pinyin aligns one-to-one;
          // otherwise retain ordinary text rather than guessing an unknown reading.
          const spokenText = fishPronunciationText(text, typeof reading === "string" ? reading : null) ?? text;

          const response = await fetch("https://api.fish.audio/v1/tts", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
              model: "s3-pro-free",
            },
            body: JSON.stringify({ text: spokenText, reference_id: voice, format: "mp3", language: "zh-CN" }),
          });
          if (!response.ok)
            return reply(res, 502, `Fish Audio request failed (${response.status}).`);
          const audio = Buffer.from(await response.arrayBuffer());
          res.writeHead(200, { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" });
          res.end(audio);
        })().catch(() => {
          if (!res.headersSent) reply(res, 502, "Fish Audio could not be reached.");
          else res.destroy();
        });
      });
    },
  };
}
