#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { findTracking, untrack, untrackText, version, type UntrackOptions } from "./index.js";

const HELP = `untrack ${version}: remove tracking parameters from URLs

Usage
  untrack <url>...            Print each URL without tracking parameters
  <text> | untrack            Clean every URL in text from standard input
  untrack --clipboard         Clean the links on your clipboard, in place

Options
  --affiliates                Also remove affiliate parameters (Amazon tag, eBay campid…)
  --keep <names>              Parameters to keep, e.g. utm_source,ref
  --remove <names>            More parameters to remove; "name*" removes a prefix
  --no-sites                  Skip site rules (YouTube si, Amazon ref…)
  --explain                   Also list what was removed (to standard error)
  -h, --help                  Show this help
  -v, --version               Show the version

Examples
  npx untrack "https://example.com/?id=7&utm_source=news&fbclid=abc"
  npx untrack --clipboard
`;

function fail(message: string): never {
  process.stderr.write(`untrack: ${message}\nRun "untrack --help" for usage.\n`);
  process.exit(2);
}

const urls: string[] = [];
const options: UntrackOptions = {};
let explain = false;
let clipboard = false;
const argv = process.argv.slice(2);
const names = (value: string | undefined, flag: string) => {
  if (value === undefined) fail(`${flag} needs a value`);
  return value.split(",").map((s) => s.trim()).filter(Boolean);
};

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i]!;
  const [flag, inline] = arg.startsWith("--") ? (arg.split("=", 2) as [string, string | undefined]) : [arg, undefined];
  if (flag === "-h" || flag === "--help") {
    process.stdout.write(HELP);
    process.exit(0);
  } else if (flag === "-v" || flag === "--version") {
    process.stdout.write(`${version}\n`);
    process.exit(0);
  } else if (flag === "--affiliates") options.affiliates = true;
  else if (flag === "--no-sites") options.sites = false;
  else if (flag === "--explain") explain = true;
  else if (flag === "--clipboard" || flag === "-c") clipboard = true;
  else if (flag === "--keep") options.keep = names(inline ?? argv[++i], flag);
  else if (flag === "--remove") options.remove = names(inline ?? argv[++i], flag);
  else if (arg.startsWith("-") && arg !== "-") fail(`unknown option ${arg}`);
  else urls.push(arg);
}

function report(url: string) {
  if (!explain) return;
  const removed = findTracking(url, options);
  process.stderr.write(removed.length ? `removed: ${removed.join(", ")}\n` : "removed: nothing\n");
}

interface Tool {
  cmd: string;
  args: string[];
}

// The clipboard tools that come with each OS, so untrack needs no dependencies.
const PS = ["-NoProfile", "-NonInteractive", "-Command"];
const CLIPBOARD: Record<string, { read: Tool[]; write: Tool[] }> = {
  win32: {
    read: [{ cmd: "powershell", args: [...PS, "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-Clipboard -Raw"] }],
    write: [{ cmd: "powershell", args: [...PS, "[Console]::InputEncoding=[Text.Encoding]::UTF8; Set-Clipboard -Value ([Console]::In.ReadToEnd())"] }],
  },
  darwin: { read: [{ cmd: "pbpaste", args: [] }], write: [{ cmd: "pbcopy", args: [] }] },
  linux: {
    read: [
      { cmd: "wl-paste", args: ["--no-newline"] },
      { cmd: "xclip", args: ["-selection", "clipboard", "-o"] },
      { cmd: "xsel", args: ["--clipboard", "--output"] },
    ],
    write: [
      { cmd: "wl-copy", args: [] },
      { cmd: "xclip", args: ["-selection", "clipboard", "-i"] },
      { cmd: "xsel", args: ["--clipboard", "--input"] },
    ],
  },
};

function runFirst(tools: Tool[], input?: string): string {
  for (const { cmd, args } of tools) {
    const result = spawnSync(cmd, args, { input, encoding: "utf8", windowsHide: true });
    if (!result.error && result.status === 0) return result.stdout;
  }
  const names = tools.map((t) => t.cmd).join(", ");
  fail(`can't reach the clipboard (tried ${names || "nothing on this system"})`);
}

function cleanClipboard() {
  const tools = CLIPBOARD[process.platform] ?? CLIPBOARD.linux!;
  let text = runFirst(tools.read);
  if (process.platform === "win32") text = text.replace(/\r?\n$/, ""); // PowerShell adds a line break
  const urlsIn = text.match(/\bhttps?:\/\/[^\s<>"'`]+/gi) ?? [];
  if (explain) for (const url of urlsIn) report(url);
  const clean = untrackText(text, options);
  if (clean === text) {
    process.stderr.write(urlsIn.length ? "Clipboard links are already clean.\n" : "No links on the clipboard.\n");
  } else {
    runFirst(tools.write, clean);
    process.stderr.write("Cleaned the clipboard.\n");
  }
  process.stdout.write(`${clean}\n`);
}

if (clipboard) {
  cleanClipboard();
} else if (urls.length && !(urls.length === 1 && urls[0] === "-")) {
  for (const url of urls) {
    report(url);
    process.stdout.write(`${untrack(url, options)}\n`);
  }
} else if (process.stdin.isTTY) {
  process.stdout.write(HELP);
} else {
  let input = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => (input += chunk));
  process.stdin.on("end", () => {
    if (explain) for (const url of input.match(/\bhttps?:\/\/[^\s<>"'`]+/gi) ?? []) report(url);
    process.stdout.write(untrackText(input, options));
  });
}
