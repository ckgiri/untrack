import { listUpdated, siteRules, trackingParams, trackingPrefixes, type SiteRule } from "./params.js";

export { listUpdated, siteRules, trackingParams, trackingPrefixes, type SiteRule };

declare const __VERSION__: string;
/** Version of this package. */
export const version: string = typeof __VERSION__ === "string" ? __VERSION__ : "0.0.0-dev";

export interface UntrackOptions {
  /** Parameters to keep even though they are tracking parameters, e.g. `["utm_source"]`. */
  keep?: readonly string[];
  /** More parameters to remove. A name ending in `*` removes every parameter starting with it. */
  remove?: readonly string[];
  /** Also remove affiliate parameters such as Amazon's `tag`. Default: `false`. */
  affiliates?: boolean;
  /** Apply the site rules (YouTube `si`, Amazon `ref`…). Default: `true`. */
  sites?: boolean;
}

const GLOBAL = new Set(trackingParams);

// scheme://[user@]host[:port]
const HOST = /^[a-z][a-z\d+.-]*:\/\/(?:[^@/?#]*@)?(\[[^\]]*\]|[^:/?#]*)/i;

function hostOf(url: string): string {
  const host = HOST.exec(url)?.[1]?.toLowerCase() ?? "";
  return host.startsWith("www.") ? host.slice(4) : host;
}

function decodeKey(part: string): string {
  const eq = part.indexOf("=");
  const raw = (eq === -1 ? part : part.slice(0, eq)).replace(/\+/g, " ");
  try {
    return decodeURIComponent(raw).toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
}

type Test = (key: string) => boolean;

function matcher(names: readonly string[], prefixes: readonly string[] = []): Test {
  const exact = new Set<string>();
  const starts = [...prefixes];
  for (const n of names) {
    const lower = n.toLowerCase();
    if (lower.endsWith("*")) starts.push(lower.slice(0, -1));
    else exact.add(lower);
  }
  return (key) => exact.has(key) || starts.some((p) => key.startsWith(p));
}

function rulesFor(host: string, options: UntrackOptions): { test: Test; refPath: boolean } {
  const tests: Test[] = [(key) => GLOBAL.has(key), matcher([], trackingPrefixes)];
  let refPath = false;
  if (options.sites !== false && host) {
    for (const rule of siteRules) {
      if (!rule.host.test(host)) continue;
      tests.push(matcher(rule.params, rule.prefixes));
      if (options.affiliates) tests.push(matcher(rule.affiliate ?? [], rule.affiliatePrefixes));
      refPath ||= rule.refPath === true;
    }
  }
  if (options.remove?.length) tests.push(matcher(options.remove));
  const keep = options.keep?.length ? matcher(options.keep) : () => false;
  return { test: (key) => !keep(key) && tests.some((t) => t(key)), refPath };
}

interface Parts {
  base: string;
  params: string[];
  hash: string;
}

function split(url: string): Parts {
  const h = url.indexOf("#");
  const hash = h === -1 ? "" : url.slice(h);
  const rest = h === -1 ? url : url.slice(0, h);
  const q = rest.indexOf("?");
  if (q === -1) return { base: rest, params: [], hash };
  return { base: rest.slice(0, q), params: rest.slice(q + 1).split("&"), hash };
}

/** Removes Amazon's `/ref=…` path segment, keeping the rest of the path. */
const stripRefPath = (base: string) => base.replace(/\/ref=[^/]*/i, "");

function clean(url: string, options: UntrackOptions): { url: string; removed: string[] } {
  const { base, params, hash } = split(url);
  const { test, refPath } = rulesFor(hostOf(url), options);
  const removed: string[] = [];
  const kept = params.filter((part) => {
    if (part === "") return false;
    const key = decodeKey(part);
    if (!test(key)) return true;
    removed.push(key);
    return false;
  });
  const path = refPath ? stripRefPath(base) : base;
  if (path !== base) removed.push("/ref=");
  return { url: path + (kept.length ? `?${kept.join("&")}` : "") + hash, removed };
}

/**
 * Removes tracking parameters from a URL: `utm_*`, `fbclid`, `gclid` and others, plus
 * site-specific ones such as YouTube's `si` and Amazon's `ref`.
 *
 * Everything else stays exactly as it was: other parameters, their order and encoding, and the
 * `#fragment`. Works on absolute and relative URLs. Pass a `URL` to get a `URL` back.
 *
 * ```js
 * untrack("https://example.com/post?id=7&utm_source=x&fbclid=abc") // "https://example.com/post?id=7"
 * ```
 */
export function untrack(url: string, options?: UntrackOptions): string;
export function untrack(url: URL, options?: UntrackOptions): URL;
export function untrack(url: string | URL, options: UntrackOptions = {}): string | URL {
  if (url instanceof URL) return new URL(clean(url.href, options).url);
  if (typeof url !== "string") throw new TypeError("untrack() expects a string or a URL");
  return clean(url, options).url;
}

/** The tracking parameters `untrack()` would remove from a URL, lowercased, in order. */
export function findTracking(url: string | URL, options: UntrackOptions = {}): string[] {
  return clean(typeof url === "string" ? url : url.href, options).removed;
}

/** Whether `untrack()` would change the URL. */
export function hasTracking(url: string | URL, options: UntrackOptions = {}): boolean {
  return findTracking(url, options).length > 0;
}

// http(s) URLs in running text. Trailing punctuation that usually ends a sentence is left out.
const URL_IN_TEXT = /\bhttps?:\/\/[^\s<>"'`]+/gi;
const TRAILING = /[.,;:!?)\]}'"]+$/;

/**
 * Cleans every http(s) URL in a piece of text, such as a message, Markdown or HTML, and leaves
 * the rest of the text as it is.
 */
export function untrackText(text: string, options: UntrackOptions = {}): string {
  return text.replace(URL_IN_TEXT, (match) => {
    let end = TRAILING.exec(match)?.[0] ?? "";
    let url = match.slice(0, match.length - end.length);
    // Keep a closing bracket that belongs to the URL, as in Wikipedia links: /wiki/Foo_(bar)
    if (end.startsWith(")") && url.split("(").length > url.split(")").length) {
      url += ")";
      end = end.slice(1);
    }
    // In HTML, parameters are separated by "&amp;".
    if (url.includes("&amp;")) return untrack(url.replace(/&amp;/g, "&"), options).replace(/&/g, "&amp;") + end;
    return untrack(url, options) + end;
  });
}

interface BrowserWindow {
  location: { href: string };
  history: { state: unknown; replaceState(data: unknown, unused: string, url?: string): void };
}

/**
 * Removes tracking parameters from the browser's address bar without reloading the page, so
 * visitors who copy or share the link pass on a clean one. Returns `true` when it changed the URL.
 *
 * Call it after your analytics has read the page URL. Analytics scripts read `utm_*` when they
 * record the page view, so call it after that:
 *
 * ```js
 * window.addEventListener("load", () => cleanAddressBar());
 * ```
 *
 * Does nothing outside a browser, so it is safe in server-side rendering.
 */
export function cleanAddressBar(options: UntrackOptions = {}): boolean {
  const w = (globalThis as { window?: BrowserWindow }).window;
  if (!w?.location || typeof w.history?.replaceState !== "function") return false;
  const current = w.location.href;
  const clean = untrack(current, options);
  if (clean === current) return false;
  w.history.replaceState(w.history.state, "", clean);
  return true;
}
