import { describe, expect, it, beforeEach } from "vitest";
import { logService, MAX_LOGS, MAX_PROBLEM_LOGS } from "../features/logging/logService";

describe("logService", () => {
  beforeEach(() => {
    logService.clearLogs();
    logService.setPrivateMode(false);
  });

  it("sanitizes sensitive fields like passwords and auth tokens", () => {
    const rawString = "User password is secret123 and token is Bearer abc123def";
    const sanitized = logService.sanitizeString(rawString);
    expect(sanitized).not.toContain("secret123");
    expect(sanitized).not.toContain("abc123def");

    const rawObj = {
      username: "john",
      appPassword: "supersecretpassword",
      authorization: "Basic dXNlcm5hbWU6cGFzc3dvcmQ="
    };
    const sanitizedObj = logService.sanitizeObject(rawObj) as Record<string, unknown>;
    expect(sanitizedObj.username).toBe("john");
    expect(sanitizedObj.appPassword).toBe("***");
    expect(sanitizedObj.authorization).toBe("***");
  });

  it("adds log entries and retrieves them", () => {
    logService.info("test", "Hello world");
    logService.error("network", "Failed connection", { status: 500 });

    const logs = logService.getLogs();
    expect(logs.length).toBeGreaterThanOrEqual(2);
    expect(logs[logs.length - 2].message).toBe("Hello world");
    expect(logs[logs.length - 1].level).toBe("ERROR");
  });

  it("redacts API keys in nested objects and text exports", () => {
    const secrets = { llm: { apiKey: "key-one", "x-api-key": "key-two", api_key: "key-three" } };
    logService.info("test", "Settings", secrets);
    const exported = JSON.stringify(logService.getLogs());
    for (const secret of ["key-one", "key-two", "key-three"]) {
      expect(exported).not.toContain(secret);
    }
    expect(logService.sanitizeString('apiKey="key-four" x-api-key=key-five'))
      .not.toMatch(/key-four|key-five/);
  });

  it("correctly identifies SSL self-signed certificate errors", () => {
    expect(logService.isLikelySelfSignedSslError("SSLHandshakeException: Trust anchor for certification path not found")).toBe(true);
    expect(logService.isLikelySelfSignedSslError("TypeError: Network request failed")).toBe(false);
    expect(logService.isLikelySelfSignedSslError("HTTP 401 Unauthorized")).toBe(false);
  });

  it("generates a formatted markdown report including platform info", () => {
    logService.info("auth", "Attempting login to https://cloud.example.com");
    logService.error("auth", "Network request failed", "javax.net.ssl.SSLHandshakeException");

    const report = logService.generateReport("https://cloud.example.com");
    expect(report).toContain("AvoCook Debug & Connection Log Report");
    expect(report).toContain("Target Server: https://cloud.example.com");
    expect(report).toContain("SSL / TLS Certificate Issue Detected");
    expect(report).toContain("Network request failed");
  });

  it("intercepts fetch requests automatically", async () => {
    const initialLogsCount = logService.getLogs().length;

    await fetch("https://example.invalid").catch(() => undefined);

    const logs = logService.getLogs();
    expect(logs.length).toBeGreaterThan(initialLogsCount);
    const networkLog = logs.find(
      (l) => l.tag === "network" && l.message.includes("example.invalid")
    );
    expect(networkLog).toBeDefined();
  });
});


it("bounds history and field lengths and handles circular console details", () => {
  logService.clearLogs();
  const cyclic: Record<string, unknown> = { password: "never-export" };
  cyclic.self = cyclic;
  logService.info("test", "cyclic", cyclic);
  expect(logService.getLogs()[0].details).toContain("[circular]");
  expect(logService.getLogs()[0].details).not.toContain("never-export");
  for (let i = 0; i < 510; i++) logService.info("test", `${i}:` + "a".repeat(8000));
  expect(logService.getLogs()).toHaveLength(500);
  expect(logService.getLogs()[0].message).toMatch(/^10:/);
  expect(logService.getLogs().every((log) => log.message.length <= 4000)).toBe(true);
});

it("always strips URL credentials, query secrets and fragments, even without privacy", () => {
  logService.clearLogs();
  logService.setPrivateMode(false);
  logService.info("test", "https://alice:secret-password@cloud.example/login?custom_key=secret-value#private-fragment");
  const report = logService.generateReport();
  for (const secret of ["alice", "secret-password", "secret-value", "private-fragment"]) expect(report).not.toContain(secret);
  expect(report).toContain("cloud.example");
});

it("masks private URLs and addresses in preview and report by default mode", () => {
  logService.clearLogs();
  logService.setPrivateMode(true);
  logService.info("test", "https://private.example/remote.php/dav/files/alice alice@example.com 192.168.1.1");
  const report = logService.generateReport("https://private.example");
  expect(report).not.toMatch(/private.example|alice|192.168.1.1/);
  expect(JSON.stringify(logService.getLogs())).not.toMatch(/private.example|alice|192.168.1.1/);
  const copy = logService.getLogs();
  copy[0].message = "mutated";
  expect(logService.getLogs()[0].message).not.toBe("mutated");
});


it("retains nested error messages and stacks in connection diagnostics", () => {
  logService.clearLogs();
  logService.error("login", "Login failed", { error: new Error("HTTP 503 unavailable") });
  const details = logService.getLogs()[0].details;
  expect(details).toContain("HTTP 503 unavailable");
  expect(details).toContain("stack");
});


it("redacts quoted secrets with spaces and bearer tokens containing base64 characters", () => {
  expect(logService.sanitizeString("password='secret with spaces' cookie=\"private session\" Bearer abc+def/ghi=="))
    .not.toMatch(/secret|with spaces|private session|abc|def|ghi/);
});


it("retains redacted failures after successful requests fill the history", () => {
  logService.clearLogs();
  logService.setPrivateMode(true);
  logService.error("sync", "Original failure at https://private.example", { password: "never-export", error: new Error("Network request failed") });
  for (let i = 0; i < MAX_LOGS; i++) logService.network(`HTTP 200 ${i}`);
  expect(logService.getLogs()).toHaveLength(MAX_LOGS);
  expect(logService.getLogs().some((entry) => entry.level === "ERROR")).toBe(false);
  const report = logService.generateReport();
  expect(report).toContain("Original failure");
  expect(report).toContain("Network request failed");
  expect(report).not.toMatch(/private.example|never-export/);
  logService.clearLogs();
  expect(logService.generateReport()).not.toContain("Original failure");
});

it("bounds the retained problems and avoids duplicate report entries", () => {
  logService.clearLogs();
  for (let i = 0; i < MAX_PROBLEM_LOGS + 2; i++) logService.warn("test", `problem-${i}-end`);
  expect(logService.generateReport().match(/problem-51-end/g)).toHaveLength(1);
  for (let i = 0; i < MAX_LOGS; i++) logService.network(`HTTP 200 ${i}`);
  const report = logService.generateReport();
  expect(report).not.toContain("problem-0-end");
  expect(report).not.toContain("problem-1-end");
  expect(report.match(/problem-\d+-end/g)).toHaveLength(MAX_PROBLEM_LOGS);
});
