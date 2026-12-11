import { defineConfig } from "vitest/config";
import { loadEnv, type Connect, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

declare const process: {
  cwd(): string;
  env: Record<string, string | undefined>;
};

interface RawRequest {
  url?: string;
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  on(event: string, listener: (...args: unknown[]) => void): void;
}

const SERVER_ENV_KEYS = [
  "GROQ_API_KEY",
  "GROQ_MODEL",
  "BRIEFREADY_AI_ACCESS_CODE",
] as const;

function readBody(req: RawRequest): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    req.on("data", (chunk: unknown) => {
      const bytes = chunk as Uint8Array;
      total += bytes.byteLength;
      if (total > 65536) {
        reject(new Error("Payload too large"));
        return;
      }
      chunks.push(bytes);
    });
    req.on("end", () => {
      const size = chunks.reduce((n, c) => n + c.byteLength, 0);
      const merged = new Uint8Array(size);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      resolve(new TextDecoder().decode(merged));
    });
    req.on("error", reject);
  });
}

function attachReviewMiddleware(
  middlewares: Connect.Server,
  env: Record<string, string>,
) {
  for (const key of SERVER_ENV_KEYS) {
    if (env[key] && !(key in process.env)) {
      process.env[key] = env[key];
    }
  }
  middlewares.use("/api/review", async (req, res, next) => {
    const rawReq = req as unknown as RawRequest;
    const urlPath = (rawReq.url ?? "").split("?")[0];
    if (urlPath && urlPath !== "/") {
      next();
      return;
    }
    try {
      // @ts-expect-error api/review.mjs is plain JS
      const { default: review } = await import("./api/review.mjs");
      let body: unknown = undefined;
      if (rawReq.method === "POST") {
        const raw = await readBody(rawReq);
        try {
          body = raw ? JSON.parse(raw) : {};
        } catch {
          body = raw;
        }
      }
      const wrappedRes = {
        statusCode: 200,
        setHeader(name: string, value: string) {
          res.setHeader(name, value);
        },
        status(code: number) {
          this.statusCode = code;
          res.statusCode = code;
          return this;
        },
        json(data: unknown) {
          res.statusCode = this.statusCode;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(data));
          return this;
        },
      };
      await review(
        { method: rawReq.method, headers: rawReq.headers, body },
        wrappedRes,
      );
    } catch {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Unable to process review request." }));
    }
  });
}

function apiReviewPlugin(): Plugin {
  let env: Record<string, string> = {};
  return {
    name: "briefready-api-review",
    configResolved(config) {
      env = loadEnv(config.mode, config.root, "");
    },
    configureServer(server) {
      attachReviewMiddleware(server.middlewares, env);
    },
    configurePreviewServer(server) {
      attachReviewMiddleware(server.middlewares, env);
    },
  };
}

export default defineConfig({
  plugins: [react(), apiReviewPlugin()],
  test: { environment: "node" },
});
