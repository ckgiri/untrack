import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { findTracking, hasTracking, siteRules, trackingParams, untrack, untrackText } from "../src/index.js";

describe("untrack", () => {
  const cases: [string, string, string][] = [
    ["utm parameters", "https://example.com/post?utm_source=news&utm_medium=email&utm_campaign=dec", "https://example.com/post"],
    ["keeps other parameters in order", "https://example.com/s?q=shoes&utm_source=x&page=2&fbclid=abc", "https://example.com/s?q=shoes&page=2"],
    ["keeps the fragment", "https://example.com/a?gclid=1#section-2", "https://example.com/a#section-2"],
    ["keeps encoding as it was", "https://example.com/?q=a%20b+c&utm_term=x&x=%E2%9C%93", "https://example.com/?q=a%20b+c&x=%E2%9C%93"],
    ["is case-insensitive", "https://example.com/?UTM_Source=x&FBCLID=y&id=1", "https://example.com/?id=1"],
    ["decodes keys", "https://example.com/?utm%5Fsource=x&id=1", "https://example.com/?id=1"],
    ["drops empty parts", "https://example.com/?&id=1&&utm_source=x&", "https://example.com/?id=1"],
    ["parameters without a value", "https://example.com/?fbclid&id", "https://example.com/?id"],
    ["leaves clean URLs alone", "https://example.com/a?b=1#c", "https://example.com/a?b=1#c"],
    ["relative URLs", "/pricing?plan=pro&utm_source=ad", "/pricing?plan=pro"],
    ["query-only strings", "?utm_source=x&a=1", "?a=1"],
    ["HubSpot", "https://example.com/?_hsenc=p2A&_hsmi=123&__hstc=1&id=9", "https://example.com/?id=9"],
    ["Mailchimp", "https://example.com/?mc_cid=1&mc_eid=2", "https://example.com/"],
    ["Matomo prefixes", "https://example.com/?mtm_campaign=a&mtm_kwd=b&x=1", "https://example.com/?x=1"],
    ["Google Ads", "https://example.com/?gad_source=1&gbraid=a&wbraid=b&gclid=c", "https://example.com/"],
    ["YouTube si", "https://youtu.be/dQw4w9WgXcQ?si=AbC123&t=42", "https://youtu.be/dQw4w9WgXcQ?t=42"],
    ["YouTube feature", "https://www.youtube.com/watch?v=abc&feature=share", "https://www.youtube.com/watch?v=abc"],
    ["Spotify si", "https://open.spotify.com/track/123?si=xyz", "https://open.spotify.com/track/123"],
    ["X share params", "https://x.com/user/status/1?s=20&t=abc", "https://x.com/user/status/1"],
    ["Instagram", "https://www.instagram.com/p/abc/?igsh=xyz", "https://www.instagram.com/p/abc/"],
    ["LinkedIn trk", "https://www.linkedin.com/posts/abc?trk=public_post&lipi=x", "https://www.linkedin.com/posts/abc"],
    ["Amazon ref path and params", "https://www.amazon.in/Some-Product/dp/B0ABC12345/ref=sr_1_3?crid=XYZ&keywords=mouse&qid=17&sprefix=mou&sr=8-3", "https://www.amazon.in/Some-Product/dp/B0ABC12345?keywords=mouse"],
    ["Amazon pd_rd prefix", "https://www.amazon.com/dp/B0ABC12345?pd_rd_w=a&pf_rd_p=b&pd_rd_new=c", "https://www.amazon.com/dp/B0ABC12345"],
    ["Flipkart", "https://www.flipkart.com/p/itm123?pid=MOB1&otracker=search&fm=organic&ssid=x", "https://www.flipkart.com/p/itm123?pid=MOB1"],
    ["Google search", "https://www.google.com/search?q=untrack&sca_esv=1&ei=2&ved=3&oq=un", "https://www.google.com/search?q=untrack"],
  ];

  for (const [name, input, output] of cases) it(name, () => expect(untrack(input)).toBe(output));

  it("only applies site rules on that site", () => {
    expect(untrack("https://example.com/?si=1&s=2&t=3&ref=4&tag=5")).toBe("https://example.com/?si=1&s=2&t=3&ref=4&tag=5");
    expect(untrack("https://notyoutube.com/?si=1")).toBe("https://notyoutube.com/?si=1");
    expect(untrack("https://example.com/ref=abc/page")).toBe("https://example.com/ref=abc/page");
  });

  it("keeps affiliate parameters unless asked", () => {
    const url = "https://www.amazon.com/dp/B0ABC12345?tag=mysite-20&linkCode=ll1";
    expect(untrack(url)).toBe(url);
    expect(untrack(url, { affiliates: true })).toBe("https://www.amazon.com/dp/B0ABC12345");
  });

  it("keep, remove and sites options", () => {
    const url = "https://youtu.be/x?si=1&utm_source=a&utm_medium=b&ref=c&custom_x=1&custom_y=2";
    expect(untrack(url, { keep: ["utm_source"] })).toBe("https://youtu.be/x?utm_source=a&ref=c&custom_x=1&custom_y=2");
    expect(untrack(url, { remove: ["ref", "custom_*"] })).toBe("https://youtu.be/x");
    expect(untrack(url, { sites: false })).toBe("https://youtu.be/x?si=1&ref=c&custom_x=1&custom_y=2");
  });

  it("returns a URL for a URL", () => {
    const result = untrack(new URL("https://example.com/?a=1&fbclid=2"));
    expect(result).toBeInstanceOf(URL);
    expect(result.href).toBe("https://example.com/?a=1");
  });

  it("handles userinfo, ports and IPv6 hosts", () => {
    expect(untrack("https://user:pw@www.youtube.com:443/watch?v=1&si=2")).toBe("https://user:pw@www.youtube.com:443/watch?v=1");
    expect(untrack("http://[::1]:8080/?utm_source=x")).toBe("http://[::1]:8080/");
  });

  it("rejects other types", () => expect(() => untrack(42 as never)).toThrow(TypeError));
});

describe("findTracking and hasTracking", () => {
  it("lists what is removed", () => {
    expect(findTracking("https://www.amazon.com/dp/B0/ref=x?qid=1&utm_source=a&k=v")).toEqual(["qid", "utm_source", "/ref="]);
    expect(hasTracking("https://example.com/?fbclid=1")).toBe(true);
    expect(hasTracking("https://example.com/?id=1")).toBe(false);
  });
});

describe("untrackText", () => {
  it("cleans every URL and leaves the text", () => {
    const text = "See https://example.com/a?utm_source=x. And (https://youtu.be/v?si=1), done!";
    expect(untrackText(text)).toBe("See https://example.com/a. And (https://youtu.be/v), done!");
  });

  it("keeps brackets that belong to the URL", () => {
    expect(untrackText("https://en.wikipedia.org/wiki/Foo_(bar)?utm_source=x")).toBe("https://en.wikipedia.org/wiki/Foo_(bar)");
    expect(untrackText("(see https://en.wikipedia.org/wiki/Foo_(bar))")).toBe("(see https://en.wikipedia.org/wiki/Foo_(bar))");
  });

  it("works in Markdown and HTML", () => {
    expect(untrackText("[post](https://example.com/p?id=1&utm_source=x)")).toBe("[post](https://example.com/p?id=1)");
    expect(untrackText('<a href="https://example.com/p?id=1&amp;utm_source=x&amp;b=2">x</a>')).toBe('<a href="https://example.com/p?id=1&amp;b=2">x</a>');
  });
});

describe("data", () => {
  it("is lowercase, unique and frozen", () => {
    expect(trackingParams.every((p) => p === p.toLowerCase())).toBe(true);
    expect(new Set(trackingParams).size).toBe(trackingParams.length);
    expect(Object.isFrozen(trackingParams)).toBe(true);
    expect(Object.isFrozen(siteRules)).toBe(true);
    for (const r of siteRules) for (const p of [...r.params, ...(r.affiliate ?? [])]) expect(p).toBe(p.toLowerCase());
  });
});

describe("cli", () => {
  const run = (args: string[], input?: string) => execFileSync("node", ["dist/cli.js", ...args], { encoding: "utf8", input });

  it("cleans URLs given as arguments", () => {
    expect(run(["https://example.com/?a=1&utm_source=x", "https://youtu.be/v?si=2"])).toBe("https://example.com/?a=1\nhttps://youtu.be/v\n");
  });

  it("cleans text from standard input", () => {
    expect(run([], "link: https://example.com/?fbclid=1 ok\n")).toBe("link: https://example.com/ ok\n");
  });

  it("passes options", () => {
    expect(run(["--keep", "utm_source", "https://example.com/?utm_source=x&utm_medium=y"])).toBe("https://example.com/?utm_source=x\n");
  });
});

describe("1.1 parameters and sites", () => {
  const cases: [string, string, string][] = [
    ["Eloqua", "https://example.com/?elqTrackId=1&elq=2&elqaid=3&id=4", "https://example.com/?id=4"],
    ["Impact and CJ", "https://example.com/?irclickid=a&irgwc=1&cjevent=b&x=1", "https://example.com/?x=1"],
    ["Adjust and AppsFlyer", "https://example.com/?adjust_campaign=a&af_adset=b&af_xp=c", "https://example.com/"],
    ["Yahoo consent redirect", "https://example.com/?guccounter=1&guce_referrer=x&guce_referrer_sig=y", "https://example.com/"],
    ["Blueshift prefix", "https://example.com/?bsft_eid=1&bsft_uid=2&k=v", "https://example.com/?k=v"],
    ["Threads", "https://www.threads.net/@user/post/abc?xmt=AQG&igshid=1", "https://www.threads.net/@user/post/abc"],
    ["Instagram share", "https://www.instagram.com/reel/abc/?igsh=x&ig_rid=y", "https://www.instagram.com/reel/abc/"],
    ["Spotify share", "https://open.spotify.com/track/1?si=a&pi=b&dlsi=c", "https://open.spotify.com/track/1"],
    ["TikTok share", "https://www.tiktok.com/@u/video/1?_r=1&_t=x&share_app_id=2&u_code=3&q=cats", "https://www.tiktok.com/@u/video/1?q=cats"],
    ["Temu", "https://www.temu.com/goods.html?goods_id=1&_x_ads_id=2&_oak_region=3&refer_page_name=4&g_ccy=INR", "https://www.temu.com/goods.html?goods_id=1&g_ccy=INR"],
    ["Shopee", "https://shopee.ph/product/1/2?sp_atk=a&xptdk=b", "https://shopee.ph/product/1/2"],
    ["Etsy", "https://www.etsy.com/listing/1?click_key=a&click_sum=b&ref=c&variation0=d", "https://www.etsy.com/listing/1?variation0=d"],
    ["IMDb", "https://www.imdb.com/title/tt0111161/?ref_=nv_sr&pf_rd_m=x", "https://www.imdb.com/title/tt0111161/"],
    ["Flipkart", "https://www.flipkart.com/p/itm1?pid=MOB1&_refId=x&iid=y&lid=L1", "https://www.flipkart.com/p/itm1?pid=MOB1&lid=L1"],
    ["Google Play", "https://play.google.com/store/apps/details?id=com.x&pcampaignid=web_share", "https://play.google.com/store/apps/details?id=com.x"],
  ];
  for (const [name, input, output] of cases) it(name, () => expect(untrack(input)).toBe(output));

  it("Flipkart affiliate prefixes only with affiliates", () => {
    const url = "https://www.flipkart.com/p/itm1?pid=1&affid=me&affExtParam1=x";
    expect(untrack(url)).toBe(url);
    expect(untrack(url, { affiliates: true })).toBe("https://www.flipkart.com/p/itm1?pid=1");
  });

  it("exports the review date", async () => {
    const { listUpdated } = await import("../src/index.js");
    expect(listUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("cleanAddressBar", () => {
  const fakeWindow = (href: string) => {
    const calls: unknown[][] = [];
    const w = { location: { href }, history: { state: { a: 1 }, replaceState: (...args: unknown[]) => calls.push(args) } };
    (globalThis as { window?: unknown }).window = w;
    return calls;
  };

  it("replaces the URL without reloading, keeping history state", async () => {
    const { cleanAddressBar } = await import("../src/index.js");
    const calls = fakeWindow("https://example.com/post?id=1&utm_source=x#top");
    expect(cleanAddressBar()).toBe(true);
    expect(calls).toEqual([[{ a: 1 }, "", "https://example.com/post?id=1#top"]]);
  });

  it("leaves clean URLs alone", async () => {
    const { cleanAddressBar } = await import("../src/index.js");
    const calls = fakeWindow("https://example.com/post?id=1");
    expect(cleanAddressBar()).toBe(false);
    expect(calls).toEqual([]);
  });

  it("does nothing outside a browser", async () => {
    const { cleanAddressBar } = await import("../src/index.js");
    delete (globalThis as { window?: unknown }).window;
    expect(cleanAddressBar()).toBe(false);
  });
});
