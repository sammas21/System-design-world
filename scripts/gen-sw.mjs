// Writes public/sw.js with a unique version so each deploy triggers the
// "update available" flow in open clients.
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

let rev = "";
try {
  rev = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
} catch {}
const version = `${rev || "local"}-${Date.now().toString(36)}`;
writeFileSync("public/sw.js", readFileSync("scripts/sw.template.js", "utf8").replace("__SW_VERSION__", version));
console.log(`Service worker version ${version}`);
