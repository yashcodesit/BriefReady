import { afterEach, beforeEach, it, expect, vi } from "vitest";
import review from "../api/review.mjs";

const text = "Print only after the signed proof arrives.";

function invoke(
  method = "POST",
  body = { text },
  authorization = "Bearer private-test-code",
) {
  const res = {
    statusCode: 0,
    setHeader: vi.fn(),
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      return { status: this.statusCode, data };
    },
  };
  return review({ method, body, headers: { authorization } }, res);
}

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "mock-provider-key");
  vi.stubEnv("BRIEFREADY_AI_ACCESS_CODE", "private-test-code");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("checks availability without sending data or revealing credentials", async () => {
  expect(await invoke("GET")).toEqual({ status: 200, data: { enabled: false } });
  vi.stubEnv("BRIEFREADY_AI_ACCESS_CODE", "");
  expect(await invoke("GET")).toEqual({ status: 200, data: { enabled: true } });
  vi.stubEnv("GROQ_API_KEY", "");
  expect(await invoke("GET")).toEqual({ status: 200, data: { enabled: false } });
  expect((await invoke()).status).toBe(503);
  expect(fetch).not.toHaveBeenCalled();
});

it("works seamlessly without an access code when only the API key is set", async () => {
  vi.stubEnv("BRIEFREADY_AI_ACCESS_CODE", "");
  const output = JSON.stringify({
    findings: [
      {
        category: "done",
        status: "Confirmed",
        quote: text,
        value: "signed proof",
        reason: "",
        question: "",
      },
    ],
  });
  fetch.mockResolvedValue(
    Response.json({
      choices: [{ finish_reason: "stop", message: { content: output } }],
    }),
  );
  expect(await invoke("POST", { text }, "")).toEqual({
    status: 200,
    data: {
      findings: [
        { category: "done", status: "Confirmed", quote: text, value: "signed proof" },
      ],
    },
  });
});

it("rejects unauthorized, oversized and unsupported requests before provider calls", async () => {
  expect((await invoke("POST", { text }, "Bearer incorrect")).status).toBe(401);
  expect((await invoke("POST", { text: "a".repeat(10001) })).status).toBe(400);
  expect((await invoke("PUT")).status).toBe(405);
  expect(fetch).not.toHaveBeenCalled();
});

it("accepts only literal quotes, verifies extracted values, and strips AI references", async () => {
  const output = JSON.stringify({
    findings: [
      {
        category: "done",
        status: "Confirmed",
        quote: text,
        value: "signed proof",
        reason: "",
        question: "",
      },
      {
        category: "budget",
        status: "Confirmed",
        quote: "$500",
        value: "$500",
        reason: "",
        question: "",
      },
      {
        category: "approval",
        status: "Unclear",
        quote: "Print only",
        value: "",
        reason: "AI model is unsure who prints.",
        question: "Who prints it?",
      },
    ],
  });
  fetch.mockResolvedValue(
    Response.json({
      choices: [{ finish_reason: "stop", message: { content: output } }],
    }),
  );
  expect(await invoke()).toEqual({
    status: 200,
    data: {
      findings: [
        { category: "done", status: "Confirmed", quote: text, value: "signed proof" },
        { category: "approval", status: "Unclear", quote: "Print only", question: "Who prints it?" },
      ],
    },
  });
  const req = JSON.parse(fetch.mock.calls[0][1].body);
  expect(fetch.mock.calls[0][0]).toBe(
    "https://api.groq.com/openai/v1/chat/completions",
  );
  expect(req.response_format.json_schema.strict).toBe(true);
  expect(req.messages[1]).toEqual({ role: "user", content: text });
});

it.each([
  { choices: [{ finish_reason: "length" }] },
  { choices: [{ finish_reason: "stop", message: { refusal: "refused" } }] },
])("handles unusable provider output", async (data) => {
  fetch.mockResolvedValue(Response.json(data));
  expect((await invoke()).status).toBe(502);
});
