// Weekly check that the parameter lists are still current, against the AdGuard URL Tracking
// filter. It reports parameters nobody has reviewed yet:
// - parameters AdGuard removes on every site
// - parameters AdGuard removes on a site untrack has rules for
//
//   npm run check-sources                       print the report; exit code 1 if anything needs review
//   npm run check-sources -- --report out.md    also write the report to a file (used by the GitHub Action)
//   npm run check-sources -- --mark-reviewed    after reviewing: remember every current name as reviewed
//
// Only parameter names are compared, to find gaps. Rules are added by hand, after checking that
// removing a parameter doesn't change what the page shows.
import { readFileSync, writeFileSync } from "node:fs";
import { siteRules, trackingParams, trackingPrefixes } from "../dist/index.js";

const SOURCE = "https://raw.githubusercontent.com/AdguardTeam/FiltersRegistry/master/filters/filter_17_TrackParam/filter.txt";
const REVIEWED = new URL("./reviewed.json", import.meta.url);
const args = process.argv.slice(2);
const reportFile = args.includes("--report") ? args[args.indexOf("--report") + 1] : undefined;

const reviewed = new Set(JSON.parse(readFileSync(REVIEWED, "utf8")));
const global = new Set(trackingParams);
const isGlobal = (name) => global.has(name) || trackingPrefixes.some((p) => name.startsWith(p));

/** The site rule covering a hostname, if untrack has one. */
const ruleFor = (host) => siteRules.find((r) => r.host.test(host.replace(/^www\./, "")));
const removedOn = (rule, name) =>
  [...rule.params, ...(rule.affiliate ?? [])].includes(name) ||
  [...(rule.prefixes ?? []), ...(rule.affiliatePrefixes ?? [])].some((p) => name.startsWith(p));

const res = await fetch(SOURCE, { signal: AbortSignal.timeout(30_000) });
if (!res.ok) throw new Error(`${SOURCE} returned ${res.status}`);
const lines = (await res.text()).split("\n").map((l) => l.trim());

// Plain names only: regex rules (/…/) are skipped.
const plain = (name) => (/^[\w.%-]+$/.test(name) ? decodeURIComponent(name).toLowerCase() : undefined);

const unseen = new Map(); // key -> description
for (const line of lines) {
  if (!line || line.startsWith("!")) continue;
  let m = /^\$removeparam=([^,$]+)$/.exec(line);
  if (m) {
    const name = plain(m[1]);
    if (name && !isGlobal(name) && !reviewed.has(name)) unseen.set(name, "every site");
    continue;
  }
  const hosts = [];
  let name;
  if ((m = /^\|\|([a-z0-9.-]+)[\^/].*?\$removeparam=([^,$]+)$/i.exec(line))) {
    hosts.push(m[1].toLowerCase());
    name = plain(m[2]);
  } else if ((m = /^\$removeparam=([^,]+),domain=([^,]+)$/i.exec(line))) {
    hosts.push(...m[2].split("|").filter((d) => !d.startsWith("~")).map((d) => d.toLowerCase()));
    name = plain(m[1]);
  }
  if (!name) continue;
  for (const host of hosts) {
    const rule = ruleFor(host);
    const key = `${host.replace(/^www\./, "")}:${name}`;
    if (rule && !isGlobal(name) && !removedOn(rule, name) && !reviewed.has(key)) unseen.set(key, host);
  }
}

if (args.includes("--mark-reviewed")) {
  const all = new Set([...reviewed, ...unseen.keys()]);
  writeFileSync(REVIEWED, `${JSON.stringify([...all].sort(), null, 2)}\n`);
  console.log(`Marked ${unseen.size} new names as reviewed (${all.size} in all).`);
  process.exit(0);
}

const out = [];
if (unseen.size) {
  out.push(`## New in the AdGuard URL Tracking filter (${unseen.size})`, "");
  out.push(
    "For each one: add it to `src/params.ts` (to `trackingParams` if it is only ever tracking, or to a site rule), or leave it out if it can change what the page shows. Then run `npm run check-sources -- --mark-reviewed` and update `listUpdated`.",
    "",
    "| Parameter | Where |",
    "|---|---|",
  );
  for (const [key, where] of unseen) out.push(`| \`${key.includes(":") ? key.split(":").pop() : key}\` | ${where} |`);
  out.push("", `Source: ${SOURCE}`, "");
}

const report = out.length ? out.join("\n") : "The parameter lists are up to date.\n";
console.log(report);
if (reportFile) writeFileSync(reportFile, report);
process.exitCode = out.length ? 1 : 0;
