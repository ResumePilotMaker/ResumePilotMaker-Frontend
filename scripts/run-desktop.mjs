import { spawn } from "node:child_process";
import electronPath from "electron";

/**
 * Launches Electron with `ELECTRON_RUN_AS_NODE` removed from the environment
 * so IDE terminals (which inherit `ELECTRON_RUN_AS_NODE=1`) still start the
 * Electron runtime instead of plain Node.js.
 */
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, [".", ...process.argv.slice(2)], {
  stdio: "inherit",
  env,
});

child.on("close", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

child.on("error", (error) => {
  console.error("Failed to launch Electron:", error);
  process.exit(1);
});
