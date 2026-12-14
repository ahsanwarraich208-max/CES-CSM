import { spawn } from "node:child_process";
import { resolve } from "node:path";

const nextCli = resolve("node_modules/next/dist/bin/next");
const next = spawn(process.execPath, [nextCli, "dev", "--hostname", "127.0.0.1", "--port", "3000"], {
  env: { ...process.env, LOCAL_DEMO_MODE: "true" },
  stdio: "inherit",
});

next.on("error", (error) => {
  console.error("Could not start the local demo:", error);
  process.exitCode = 1;
});

next.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal === "SIGINT" ? 0 : 1);
});

process.on("SIGINT", () => {
  if (next.exitCode === null) next.kill("SIGINT");
});

process.on("SIGTERM", () => {
  if (next.exitCode === null) next.kill("SIGTERM");
});
