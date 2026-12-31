// Test runner. `npm test`, or `node tests/run.mjs [name ...]` to run a subset.

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SUITES = path.join(HERE, "suites");

// --isolate runs each suite in its own node process (with --heap=<MiB>, default
// 4096, as the child's --max-old-space-size) and reports its wall time and peak
// memory. Loading a large published snapshot (FE_PUBLISHED=…) into every page
// of 26 suites does not fit one default heap; one suite per process does.
import { spawnSync } from "child_process";
const args = process.argv.slice(2);
const isolate = args.includes("--isolate");
const heapArg = args.find(a => a.startsWith("--heap="));
const heap = heapArg ? Number(heapArg.slice(7)) : 4096;
const only = args.filter(a => !a.startsWith("--"));
const files = fs.readdirSync(SUITES)
  .filter(f => f.endsWith(".test.mjs"))
  .filter(f => !only.length || only.some(n => f.includes(n)))
  .sort();

if (!files.length) {
  console.error(only.length ? `No suite matches: ${only.join(", ")}` : "No suites found.");
  process.exit(1);
}

let totalChecks = 0;
const failed = [];
const started = Date.now();

function finish() {
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  console.log("");
  if (process.env.FE_REPORT_RSS) console.log(`peak RSS ${Math.round(process.resourceUsage().maxRSS / 1024)} MiB`);
  if (failed.length) {
    console.log(`${failed.length} suite(s) failed: ${failed.join(", ")}  (${totalChecks} checks, ${secs}s)`);
    process.exit(1);
  }
  console.log(`All ${files.length} suites passed — ${totalChecks} checks in ${secs}s`);
  process.exit(0);
}

if (isolate) {
  const rows = [];
  for (const file of files) {
    const name = file.replace(".test.mjs", "");
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [`--max-old-space-size=${heap}`, fileURLToPath(import.meta.url), name],
      { encoding: "utf8", env: { ...process.env, FE_REPORT_RSS: "1" } });
    const out = (r.stdout || "") + (r.stderr || "");
    const m = out.match(/\u2026 (ok|FAIL|ERROR)(?: \((\d+)(?:\/(\d+))?\))?/);
    const rss = (out.match(/peak RSS (\d+) MiB/) || [])[1];
    const status = m ? m[1] : "ERROR";
    const checks = m ? Number(m[3] || m[2] || 0) : 0;
    const fails = m && m[1] === "FAIL" ? Number(m[2]) : 0;
    totalChecks += checks;
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    const count = status === "FAIL" ? ` (${fails}/${checks})` : status === "ok" ? ` (${checks})` : "";
    console.log(`  ${name} … ${status}${count}  ${secs}s  ${rss || "?"} MiB`);
    out.split("\n").filter(l => /^\s+(\u2717|at |[A-Z][a-zA-Z]*Error)/.test(l)).slice(0, 12).forEach(l => console.log(l));
    if (status !== "ok") failed.push(name);
    rows.push({ suite: name, status, checks, failures: fails, seconds: Number(secs), peakRssMiB: rss ? Number(rss) : null });
  }
  if (process.env.FE_ISOLATE_JSON) fs.writeFileSync(process.env.FE_ISOLATE_JSON, JSON.stringify(rows, null, 2));
  finish();
}

for (const file of files) {
  const name = file.replace(".test.mjs", "");
  process.stdout.write(`  ${name} … `);
  try {
    const mod = await import(path.join(SUITES, file));
    const check = await mod.run();
    totalChecks += check.count;
    if (check.failures.length) {
      console.log(`FAIL (${check.failures.length}/${check.count})`);
      check.failures.forEach(f => console.log(`      ✗ ${f}`));
      failed.push(name);
    } else {
      console.log(`ok (${check.count})`);
    }
  } catch (err) {
    console.log("ERROR");
    console.log(`      ${err.stack.split("\n").slice(0, 4).join("\n      ")}`);
    failed.push(name);
  }
}

finish();
