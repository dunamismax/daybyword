// The production build (vite build, then node server.ts) against the site's
// address contract (tests/fixtures/routes.json, docs/urls.md) and the checks
// the Swift server's tests made before PM.20 retired it: the shell every page
// shares, Settings, the configuration, the gallery's components, and that
// pages write no interface words of their own. Run by make smoke-web after
// the build (DBW_TEST_BUILD=1), never by the unit tests.
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  BookRegistry,
  parseReading,
  ReferenceFormatter,
  Versification,
} from "#lib/domain/index.ts";
import { settings } from "#lib/settings.ts";
import { storedItems } from "#lib/storage.ts";
import { englishStrings } from "#lib/strings.ts";

interface RouteCase {
  input: { path: string; environment?: string };
  output: {
    status: number;
    contentType?: string;
    cacheControl?: string;
    /** Where a redirect leads. */
    location?: string;
    title?: string;
    heading?: string;
    current?: string;
  };
}

const fixture = JSON.parse(
  readFileSync(new URL("../../../tests/fixtures/routes.json", import.meta.url), "utf8"),
) as { cases: RouteCase[]; headers: Record<string, string> };

async function freePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  await new Promise((resolve) => server.close(resolve));
  if (address === null || typeof address === "string") throw new Error("no port");
  return address.port;
}

interface Running {
  base: string;
  process: ChildProcess;
  log: string[];
}

function launch(environment: Record<string, string>, port: number): Running {
  const log: string[] = [];
  const child = spawn(process.execPath, ["server.ts"], {
    cwd: new URL("../../", import.meta.url),
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), ...environment },
  });
  child.stdout?.on("data", (chunk: Buffer) => log.push(...chunk.toString().split("\n")));
  child.stderr?.on("data", (chunk: Buffer) => log.push(...chunk.toString().split("\n")));
  return { base: `http://127.0.0.1:${port}`, process: child, log };
}

async function start(environment: Record<string, string>): Promise<Running> {
  const running = launch(environment, await freePort());
  for (let i = 0; ; i += 1) {
    if (
      await fetch(`${running.base}/up`).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    if (i > 100) throw new Error(`the server did not start:\n${running.log.join("\n")}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return running;
}

async function page(server: Running, path: string): Promise<string> {
  return (await fetch(`${server.base}${path}`)).text();
}

/** The page's scripts (web/src/browser/), which the layout links on every page. */
const pageScripts = [
  "theme",
  "support",
  "unsupported",
  "settings",
  "copy",
  "print",
  "share",
  "reading",
] as const;

/** The address the build gave one of the page's scripts, read from a page (P29.4). */
function scriptAddress(html: string, name: (typeof pageScripts)[number]): string {
  const found = new RegExp(`src="(/_app/immutable/assets/${name}\\.[\\w-]{8,}\\.js)"`).exec(html);
  if (!found?.[1]) throw new Error(`the page does not link ${name}.js`);
  return found[1];
}

function title(html: string): string | undefined {
  return /<title>([^<]*)<\/title>/.exec(html)?.[1]?.replaceAll("&amp;", "&");
}

function heading(html: string): string | undefined {
  return /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1]?.replace(/<[^>]+>/g, "");
}

function current(html: string): string | undefined {
  return /<a[^>]*aria-current="page"[^>]*>([^<]*)<\/a>/.exec(html)?.[1];
}

/**
 * The words a page shows: the text between tags, and the attributes a reader
 * meets (labels, titles, and the copy and share buttons' messages).
 */
function readerText(html: string): string[] {
  const plain = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<svg[\s\S]*?<\/svg>/g, "")
    // A reference keeps its chapter and verses together in a span; read it whole.
    .replace(/<span class="whitespace-nowrap">([^<]*)<\/span>/g, "$1");
  const found = [
    ...[...plain.matchAll(/>([^<]+)</g)].map((match) => match[1] ?? ""),
    ...[
      ...plain.matchAll(
        /(?:aria-label|title|alt|data-copied|data-failed|data-link-label)="([^"]*)"/g,
      ),
    ].map((match) => match[1] ?? ""),
  ];
  return found
    .flatMap((piece) => piece.split(" · "))
    .map((piece) =>
      piece
        .replaceAll("&#39;", "'")
        .replaceAll("&quot;", '"')
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&amp;", "&")
        .trim(),
    )
    .filter((piece) => piece !== "");
}

/** Whether a piece of page text is one of the table's values, a placeholder standing for any text. */
/** The browser storage names the privacy policy shows are the code's own (P16.4). */
const storedNames = new Set(storedItems.map((item) => item.name));

function isFromTheTable(piece: string): boolean {
  return Object.values(englishStrings).some((value) =>
    new RegExp(
      `^${value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{[a-z]+\\\}/g, ".+")}$`,
    ).test(piece),
  );
}

interface ReleasePlan {
  id: string;
  title: string;
  creator: string;
  summary: string;
  suits: string;
  limitations: string;
  instructions: string;
  source: string;
  rights: string;
  assignments: { reading: string }[];
}

let release: { plans: ReleasePlan[]; scripture: { name: string; content: string }[] } | undefined;

/** The release catalog the server was given (scripts/with-catalog.sh). */
function releaseCatalog() {
  release ??= JSON.parse(
    readFileSync(
      process.env["DBW_CATALOG_EXPORT"] ??
        new URL("../../../build/catalog/catalog-export.json", import.meta.url),
      "utf8",
    ),
  ) as NonNullable<typeof release>;
  return release;
}

/** Every plan's own words, and each of its readings as a reader sees it. */
function catalogText(): Set<string> {
  const catalog = releaseCatalog();
  const resource = (name: string) =>
    catalog.scripture.find((found) => found.name === name)?.content ?? "";
  const english = new Versification("english", resource("versification/english.tsv"));
  const formatter = new ReferenceFormatter(new BookRegistry(resource("books.json")), english);
  const found = new Set<string>();
  for (const plan of catalog.plans) {
    for (const field of [
      plan.title,
      plan.summary,
      plan.suits,
      plan.limitations,
      plan.instructions,
      plan.source,
    ]) {
      found.add(field);
    }
    for (const assignment of plan.assignments) {
      found.add(formatter.reading(parseReading(assignment.reading, english)));
    }
  }
  // What the book registry was checked against, and the sources' own titles
  // (the sources page, P16.5).
  const books = JSON.parse(resource("books.json")) as {
    sources: { title: string; publisher: string }[];
  };
  for (const source of books.sources) found.add(source.title).add(source.publisher);
  for (const entry of sourceEntries()) found.add(entry.title);
  return found;
}

/** catalog/SOURCES.md's entries, as the catalog compiler reads them. */
function sourceEntries(): { id: string; title: string; status: string; attribution: string }[] {
  const file = readFileSync(new URL("../../../catalog/SOURCES.md", import.meta.url), "utf8");
  return file.split(/^## /m).flatMap((block) => {
    const heading = /^([a-z0-9-]+): (.+)$/.exec(block.split("\n")[0] ?? "");
    const status = /^- \*\*Status:\*\*[^`\n]*`([a-z]+)`/m.exec(block)?.[1];
    const attribution = /^- \*\*Attribution:\*\*(.*(?:\n(?!- \*\*).*)*)/m.exec(block)?.[1] ?? "";
    return heading?.[1] && heading[2] && status
      ? [{ id: heading[1], title: heading[2].trim(), status, attribution }]
      : [];
  });
}

let development: Running;
let production: Running;
let deployed: Running;
const commit = "A333B3F0123456789ABCDEF";

beforeAll(async () => {
  [development, production, deployed] = await Promise.all([
    start({ DBW_ENV: "development" }),
    start({ DBW_ENV: "production" }),
    start({ DBW_ENV: "production", DBW_COMMIT: commit }),
  ]);
});

afterAll(() => {
  for (const server of [development, production, deployed]) server.process.kill();
});

describe("the limit on POSTs (P17.7)", () => {
  it("answers 429 after a client's limit in a minute, and counts only POSTs", async () => {
    const limited = await start({ DBW_ENV: "production", DBW_POST_LIMIT: "3" });
    try {
      const post = () =>
        fetch(`${limited.base}/api/v1/today`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ events: [], today: "2027-03-01" }),
        });
      const statuses = [];
      for (let i = 0; i < 4; i += 1) statuses.push((await post()).status);
      expect(statuses.slice(0, 3).every((status) => status !== 429)).toBe(true);
      const refused = await post();
      expect(refused.status).toBe(429);
      expect(refused.headers.get("retry-after")).toBe("60");
      expect(refused.headers.get("content-security-policy")).toContain("default-src 'none'");
      // A page is not a POST, and still answers.
      expect((await fetch(`${limited.base}/plans`)).status).toBe(200);
      // The log keeps the route's kind, never the client.
      expect(limited.log.some((line) => line.includes("route=limited status=429"))).toBe(true);
      expect(limited.log.join("\n")).not.toMatch(/127\.0\.0\.1(?!:)/);
    } finally {
      limited.process.kill();
    }
  });
});

describe("the limit on POSTs, hardened (P29.9)", () => {
  const postFrom = (base: string, forwarded?: string) =>
    fetch(`${base}/api/v1/today`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(forwarded === undefined ? {} : { "x-forwarded-for": forwarded }),
      },
      body: JSON.stringify({ events: [], today: "2027-03-01" }),
    });

  it("refuses to start with a limit that is not a positive whole number", async () => {
    for (const value of ["lots", "0", "2.5", "-3", ""]) {
      const refused = launch({ DBW_ENV: "production", DBW_POST_LIMIT: value }, await freePort());
      const code = await new Promise<number | null>((resolve) =>
        refused.process.on("exit", (exitCode) => resolve(exitCode)),
      );
      expect(code, value).toBe(1);
      expect(refused.log.join("\n")).toContain("DBW_POST_LIMIT must be a positive whole number");
    }
  });

  it("counts the address Caddy attests, and an IPv6 network by its /64", async () => {
    const limited = await start({ DBW_ENV: "production", DBW_POST_LIMIT: "1" });
    try {
      // The first entries are the sender's own claim; the last is Caddy's.
      expect((await postFrom(limited.base, "198.51.100.1, 203.0.113.7")).status).not.toBe(429);
      expect((await postFrom(limited.base, "198.51.100.2, 203.0.113.7")).status).toBe(429);
      expect((await postFrom(limited.base, "203.0.113.8")).status).not.toBe(429);
      // An IPv4-mapped address is its IPv4.
      expect((await postFrom(limited.base, "::ffff:203.0.113.8")).status).toBe(429);
      // One /64, two addresses: one client. Another /64: another client.
      expect((await postFrom(limited.base, "2001:db8:1:2::1")).status).not.toBe(429);
      expect((await postFrom(limited.base, "2001:DB8:1:2:ffff:0:0:5")).status).toBe(429);
      expect((await postFrom(limited.base, "2001:db8:1:3::1")).status).not.toBe(429);
    } finally {
      limited.process.kill();
    }
  });

  it("keeps at most DBW_POST_CLIENTS clients, and serves a new one uncounted while full", async () => {
    const limited = await start({
      DBW_ENV: "production",
      DBW_POST_LIMIT: "1",
      DBW_POST_CLIENTS: "1",
    });
    try {
      expect((await postFrom(limited.base, "203.0.113.1")).status).not.toBe(429);
      expect((await postFrom(limited.base, "203.0.113.1")).status).toBe(429);
      expect((await postFrom(limited.base, "203.0.113.2")).status).not.toBe(429);
      expect((await postFrom(limited.base, "203.0.113.2")).status).not.toBe(429);
    } finally {
      limited.process.kill();
    }
  });

  it("closes the catalog's database pool on SIGTERM, and ends at once", async () => {
    const stopping = await start({ DBW_ENV: "production" });
    // A plan's page reads the catalog, which opens the pool.
    expect((await fetch(`${stopping.base}/plans`)).status).toBe(200);
    const began = performance.now();
    const code = await new Promise<number | null>((resolve) => {
      stopping.process.on("exit", (exitCode) => resolve(exitCode));
      stopping.process.kill("SIGTERM");
    });
    expect(code).toBe(0);
    // An open pool would hold the process until the five-second cut-off.
    expect(performance.now() - began).toBeLessThan(4_000);
  });
});

describe("the launch (P18.5, P29.13)", () => {
  it("lets search engines in, points them at the sitemap, and links the App Store app", async () => {
    const robots = await (await fetch(`${production.base}/robots.txt`)).text();
    expect(robots).toContain("Allow: /\n");
    expect(robots).not.toMatch(/^Disallow: \/$/m);
    expect(robots).toContain("Sitemap: https://daybyword.com/sitemap.xml");
    const app = "https://apps.apple.com/us/app/day-by-word/id6829425132";
    const home = await page(production, "/");
    expect(home).not.toContain("in development");
    expect(home).toContain(`<a href="${app}">Day by Word on the App Store</a>`);
    // The footer's link is on every page, with nothing added for tracking.
    expect(await page(production, "/today")).toContain(
      `<a href="${app}">The iPhone and iPad app</a>`,
    );
    expect(await page(production, "/support")).toContain("Is there an app?");
  });
});

describe("the compute endpoints' refusals (P17.7)", () => {
  it("refuse another content type, malformed JSON, a malformed record, and a body over the limit", async () => {
    const send = (body: string, type = "application/json", base = production.base) =>
      fetch(`${base}/api/v1/today`, { method: "POST", headers: { "content-type": type }, body });
    for (const [response, status, error] of [
      [await send("{}", "application/xml"), 415, "notJSON"],
      [await send("{not json"), 400, "notJSON"],
      [await send(JSON.stringify({ events: "no", today: "2027-03-01" })), 422, undefined],
      [await send(JSON.stringify({ events: [], today: "2027-02-30" })), 422, undefined],
    ] as const) {
      expect(response.status).toBe(status);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const answer = (await response.json()) as { error?: string };
      expect(typeof answer.error).toBe("string");
      if (error) expect(answer.error).toBe(error);
    }
    // A form's types from another site never reach them: SvelteKit refuses it.
    const crossSite = await fetch(`${production.base}/api/v1/today`, {
      method: "POST",
      headers: { "content-type": "text/plain", origin: "https://example.com" },
      body: "{}",
    });
    expect(crossSite.status).toBe(403);
    // adapter-node refuses a body over BODY_SIZE_LIMIT (1M on the host).
    const small = await start({ DBW_ENV: "production", BODY_SIZE_LIMIT: "2K" });
    try {
      const big = await send(
        JSON.stringify({ events: [], today: "2027-03-01", padding: "x".repeat(4096) }),
        "application/json",
        small.base,
      );
      expect(big.status).toBe(413);
      expect(((await big.json()) as { error?: string }).error).toBe("tooLarge");
    } finally {
      small.process.kill();
    }
  });
});

describe("importing a record (P29.14c)", () => {
  it("checks a file with the catalog served, answers what it would add, and refuses by kind", async () => {
    const post = (body: unknown) =>
      fetch(`${production.base}/api/v1/import`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    const record = JSON.stringify({ format: "day-by-word-journal", version: 1, events: [] });
    const empty = await post({ events: [], record });
    expect(empty.status).toBe(200);
    expect(empty.headers.get("cache-control")).toBe("no-store");
    expect(await empty.json()).toMatchObject({ added: [], held: 0, plans: [], marks: 0 });

    // A record the app exported (tests/fixtures/records/from-app.json) imports here.
    const fromApp = readFileSync(
      new URL("../../../tests/fixtures/records/from-app.json", import.meta.url),
      "utf8",
    );
    const app = await post({ events: [], record: fromApp });
    expect(app.status).toBe(200);
    expect(await app.json()).toMatchObject({
      plans: [{ plan: "gospels-at-your-pace", version: 1, title: "Gospels at your pace" }],
      unknown: [],
      marks: 1,
      inert: 0,
    });

    for (const [file, kind] of [
      [JSON.stringify({ format: "something-else" }), "notARecord"],
      [JSON.stringify({ format: "day-by-word-journal", version: 2, events: [] }), "newerVersion"],
      ["{not json", "malformedFile"],
    ] as const) {
      const refused = await post({ events: [], record: file });
      expect(refused.status).toBe(422);
      expect(((await refused.json()) as { error?: string }).error).toBe(kind);
    }
  });
});

describe("the production server", () => {
  for (const testCase of fixture.cases) {
    const { path, environment } = testCase.input;
    const expected = testCase.output;
    it(`answers ${path}${environment ? ` (${environment})` : ""} as docs/urls.md says`, async () => {
      const server = environment === "production" ? production : development;
      const response = await fetch(`${server.base}${path}`, { redirect: "manual" });
      expect(response.status).toBe(expected.status);
      if (expected.location) {
        const location = new URL(response.headers.get("location") ?? "", `${server.base}${path}`);
        expect(location.pathname).toBe(expected.location);
        return;
      }
      if (expected.contentType) {
        expect(response.headers.get("content-type")).toBe(expected.contentType);
      }
      if (expected.cacheControl) {
        expect(response.headers.get("cache-control")).toBe(expected.cacheControl);
      }
      const body = await response.text();
      const html = response.headers.get("content-type")?.startsWith("text/html") === true;
      expect(html ? title(body) : undefined).toBe(expected.title);
      expect(html ? heading(body) : undefined).toBe(expected.heading);
      expect(html ? current(body) : undefined).toBe(expected.current);
    });
  }

  it("sends the security headers on every response, and a strict policy", async () => {
    for (const path of [
      "/",
      "/settings",
      "/up",
      scriptAddress(await page(production, "/"), "theme"),
      "/assets/images/mark.svg",
      "/no-such-page",
      "/api/v1/x",
    ]) {
      const response = await fetch(`${production.base}${path}`);
      for (const [name, value] of Object.entries(fixture.headers)) {
        if (name === "content-security-policy") continue;
        expect(response.headers.get(name), `${name} on ${path}`).toBe(value);
      }
      const policy = response.headers.get("content-security-policy") ?? "";
      expect(policy, path).not.toMatch(/unsafe-|\*|https?:/);
      for (const directive of fixture.headers["content-security-policy"]?.split("; ") ?? []) {
        expect(policy, `${directive} on ${path}`).toContain(directive);
      }
      expect(response.headers.get("x-dbw-route"), path).toBeNull();
    }
  });

  it("loads nothing from another host, and no script but the site's own files", async () => {
    for (const path of [
      "/",
      "/today",
      "/plans",
      "/progress",
      "/settings",
      "/plans/gospels-at-your-pace",
      "/plans/gospels-at-your-pace/week",
    ]) {
      const html = await (await fetch(`${production.base}${path}`)).text();
      // The canonical link names the page's own public address and loads
      // nothing (P29.12); a link to another site (the App Store, P29.13)
      // loads nothing either: only src and <link href> do.
      expect(html.replace(/<link rel="canonical"[^>]*>/g, ""), path).not.toMatch(
        /(src="|<link [^>]*href=")(https?:)?\/\//,
      );
      expect(html, path).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
      expect(html, path).not.toMatch(/\sstyle="/);
    }
  });

  it("caches fingerprinted files for a year, the site's files for an hour, and pages never unchecked", async () => {
    const html = await (await fetch(`${production.base}/`)).text();
    const sheet = /href="\.?(\/_app\/immutable\/assets\/[^"]+\.css)"/.exec(html)?.[1];
    expect(sheet).toBeDefined();
    const css = await fetch(`${production.base}${sheet}`);
    expect(css.headers.get("cache-control")).toBe("public,max-age=31536000,immutable");
    const asset = await fetch(`${production.base}/assets/images/mark.svg`);
    expect(asset.headers.get("cache-control")).toBe("public, max-age=3600");
    const page = await fetch(`${production.base}/today`);
    expect(page.headers.get("cache-control")).toBe("no-cache");
  });

  it("shows the deployed commit in Settings only when one is given", async () => {
    expect(await page(production, "/settings")).toContain("Development build");
    const html = await page(deployed, "/settings");
    expect(html).toContain(`Version ${commit.toLowerCase().slice(0, 12)}`);
    expect(html).not.toContain("Development build");
  });

  it("refuses to start with settings it cannot use", async () => {
    for (const environment of [{ DBW_ENV: "staging" }, { DBW_COMMIT: "main" }]) {
      const server = launch(environment, await freePort());
      const code = await new Promise<number | null>((resolve) => {
        const timer = setTimeout(() => {
          server.process.kill();
          resolve(null);
        }, 5000);
        server.process.on("exit", (exitCode) => {
          clearTimeout(timer);
          resolve(exitCode);
        });
      });
      expect(code, JSON.stringify(environment)).not.toBe(0);
      expect(code, `${JSON.stringify(environment)} kept running`).not.toBeNull();
      expect(server.log.join("\n")).toMatch(/DBW_(ENV|COMMIT) must be/);
    }
  });

  it("logs the method, route pattern, status and time, never the address", async () => {
    await fetch(`${production.base}/plans/gospels-at-your-pace/week?start=2027-01-04`);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const lines = production.log.filter((line) => line.startsWith("request "));
    expect(lines).toContainEqual(
      expect.stringMatching(
        /^request method=GET route=\/plans\/\[id=planid\]\/week status=200 ms=\d+$/,
      ),
    );
    expect(production.log.join("\n")).not.toMatch(/gospels-at-your-pace|2027-01-04|start=/);
  });
});

describe("the shell every page shares", () => {
  for (const path of [
    "/",
    "/today",
    "/plans/gospels-at-your-pace",
    "/plans/gospels-at-your-pace/week",
    "/settings",
    "/no-such-page",
  ]) {
    it(`wraps ${path}`, async () => {
      const html = await page(production, path);
      expect(html.startsWith("<!doctype html>")).toBe(true);
      // Since launch (P18.5) only the sitemap's pages are for search engines: a
      // reader's own pages, a printable week and the not-found page say noindex.
      const own = [
        "/today",
        "/plans/gospels-at-your-pace/week",
        "/settings",
        "/no-such-page",
      ].includes(path);
      expect(/<meta name="robots" content="noindex"\s*\/?>/.test(html), path).toBe(own);
      // The skip link is the first thing in the page, before the header.
      const body = html.slice(html.indexOf("<body"));
      expect(/<a [^>]*>/.exec(body)?.[0]).toContain('href="#content"');
      expect(body).toContain('<main id="content"');
      expect(body.split("<main").length).toBe(2);
      expect(body).toContain('<nav aria-label="Sections">');
      expect(body.split("aria-current").length).toBeLessThanOrEqual(2);
      expect(body).toContain("not affiliated with any church or denomination");
      // The old-browser notice starts hidden, with a copy for JavaScript turned off (D30).
      expect(html).toContain(
        `<script type="module" src="${scriptAddress(html, "support")}"></script>`,
      );
      expect(html).toMatch(
        new RegExp(
          `<script nomodule(="")? defer(="")? src="${scriptAddress(html, "unsupported")}"></script>`,
        ),
      );
      expect(body).toMatch(/id="browser-notice" role="note" hidden(="")?>/);
      expect(body).toContain("<noscript>");
    });
  }

  it("keeps a plan's pages in the Plans section", async () => {
    for (const path of ["/plans/gospels-at-your-pace", "/plans/gospels-at-your-pace/week"]) {
      expect(current(await page(production, path)), path).toBe("Plans");
    }
  });

  it("sets a week's checklist in large print only when asked (P13.1)", async () => {
    const week = "/plans/gospels-at-your-pace/week";
    for (const [query, large] of [
      ["", false],
      ["?size=large", true],
      ["?start=2027-01-04&size=large", true],
      ["?size=huge", false],
    ] as const) {
      const html = await page(production, week + query);
      expect(html.includes("checklist-large"), query).toBe(large);
      expect(/<input type="checkbox" name="size" value="large"[^>]*checked/.test(html), query).toBe(
        large,
      );
    }
  });
});

describe("Settings", () => {
  it("offers each setting's values, with its default checked", async () => {
    const html = await page(production, "/settings");
    for (const setting of settings) {
      if (setting.name === "translation") {
        // A choice among many: a select, its default (none chosen) first.
        const select = new RegExp(`<select[^>]*name="translation"[^>]*>([\\s\\S]*?)</select>`).exec(
          html,
        )?.[1];
        const options = [...(select ?? "").matchAll(/<option value="([^"]*)"/g)].map((m) => m[1]);
        expect(options).toEqual(setting.values);
        continue;
      }
      for (const value of setting.values) {
        const input = new RegExp(`<input[^>]*name="${setting.name}" value="${value}"[^>]*>`).exec(
          html,
        )?.[0];
        expect(input, `${setting.name} ${value}`).toBeDefined();
        expect(input?.includes(" checked"), `${setting.name} ${value}`).toBe(
          value === setting.fallback,
        );
      }
    }
    expect(html).toMatch(/<legend[^>]*>Appearance<\/legend>/);
    // It says what the code does: the settings that shape Today and
    // Progress go with the record, and nothing keeps them (P17.11).
    expect(html).toContain("daybyword.com keeps none of them");
  });
});

describe("the component gallery", () => {
  it("is read in words: spoken references, and a status's word beside its symbol", async () => {
    const html = await page(development, "/dev/components");
    expect(html.replace(/<!--[\s\S]*?-->/g, "")).toContain(
      '<span aria-hidden="true">Mark <span class="whitespace-nowrap">4:1–20</span></span>' +
        '<span class="sr-only">Mark, chapter 4, verses 1 to 20</span>',
    );
    const statuses = [
      englishStrings["component.status-read"],
      englishStrings["component.status-partly-read"],
      englishStrings["component.status-skipped"],
      englishStrings["component.status-unread"],
    ];
    expect(new Set(statuses).size).toBe(statuses.length);
    for (const status of statuses) expect(html, status).toContain(status);
    expect(html).toMatch(/About \d+ minutes?\. Estimates vary\./);
  });
});

describe("the interface text", () => {
  // No page writes interface words of its own: every word a reader sees comes
  // from the string table, so adding a language is adding a table (E25). The
  // gallery is excluded; its content is invented for layout.
  // A plan's own words (its title, summary and the rest of its page) and its
  // references come from the catalog, so those are allowed as they stand.
  for (const path of [
    "/",
    "/today",
    "/plans",
    "/plans/gospels-at-your-pace",
    "/plans/bible-in-a-year",
    "/plans/proverbs-through-the-month",
    "/plans/gospels-at-your-pace/week",
    "/plans/gospels-at-your-pace/start",
    "/progress",
    "/settings",
    "/support",
    "/sources",
    "/criteria",
    "/accessibility",
    "/privacy",
    "/terms",
    "/no-such-page",
  ]) {
    it(`on ${path} comes only from the string table and the catalog`, async () => {
      const fromTheCatalog = catalogText();
      const pieces = readerText(await page(deployed, path));
      expect(pieces.length).toBeGreaterThan(0);
      for (const piece of pieces) {
        expect(
          fromTheCatalog.has(piece) || isFromTheTable(piece) || storedNames.has(piece),
          piece,
        ).toBe(true);
      }
    });
  }

  it("answers the plan questions posted from its own page, in the table's words", async () => {
    const post = (origin: string) =>
      fetch(`${deployed.base}/plans`, {
        method: "POST",
        // As a browser's form sends it, asking for the page back.
        headers: {
          origin,
          accept: "text/html",
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ hope: "whole-bible", time: "medium", days: "5" }),
      });
    const answered = await post(deployed.base);
    expect(answered.status).toBe(200);
    expect(answered.headers.get("cache-control")).toBe("no-cache");
    const html = await answered.text();
    expect(html).toContain('id="suggestions"');
    expect(html).toContain(
      "You said about 10 minutes. A typical reading takes about 9 to 11 minutes.",
    );
    // The answers are checked again, as they come back to the form.
    expect(html).toMatch(/value="whole-bible"\s+checked/);
    const fromTheCatalog = catalogText();
    for (const piece of readerText(html)) {
      expect(fromTheCatalog.has(piece) || isFromTheTable(piece), piece).toBe(true);
    }
    // A form posted from another site, or with its origin hidden, is refused.
    expect((await post("https://example.com")).status).toBe(403);
    expect((await post("null")).status).toBe(403);
  });

  it("describes each public page for search engines and link previews, with a sitemap", async () => {
    const meta = (html: string, key: string) =>
      new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`).exec(html)?.[1];
    for (const plan of releaseCatalog().plans) {
      const html = await page(deployed, `/plans/${plan.id}`);
      expect(meta(html, "description")?.replaceAll("&#39;", "'"), plan.id).toBe(plan.summary);
      expect(meta(html, "og:url")).toBe(`https://daybyword.com/plans/${plan.id}`);
      const image = meta(html, "og:image") ?? "";
      expect(image, plan.id).toMatch(/^https:\/\/daybyword\.com\/assets\/images\//);
      // The image is one this server has.
      const served = await fetch(`${deployed.base}${image.replace("https://daybyword.com", "")}`);
      expect(served.status, image).toBe(200);
    }
    expect(meta(await page(deployed, "/plans"), "og:image")).toBe(
      "https://daybyword.com/assets/images/share.png",
    );
    expect(meta(await page(deployed, "/"), "og:title")).toBe("Day by Word");
    // Pages that belong to a reader have no preview.
    expect(meta(await page(deployed, "/today"), "og:title")).toBeUndefined();

    // Each public page names its one address, without a query, and the
    // large preview (P29.12); a reader's own pages name none.
    const canonical = (html: string) => /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
    for (const path of [
      "/",
      "/plans",
      ...releaseCatalog().plans.map((plan) => `/plans/${plan.id}`),
      "/support",
      "/sources",
      "/criteria",
      "/accessibility",
      "/privacy",
      "/terms",
    ]) {
      const html = await page(deployed, `${path}?today=2027-03-01`);
      expect(canonical(html), path).toBe(`https://daybyword.com${path}`);
      expect(meta(html, "twitter:card"), path).toBe("summary_large_image");
    }
    for (const path of ["/today", "/progress", "/settings"]) {
      expect(canonical(await page(deployed, path)), path).toBeUndefined();
    }

    const sitemap = await page(deployed, "/sitemap.xml");
    const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(listed).toEqual([
      "https://daybyword.com/",
      "https://daybyword.com/plans",
      "https://daybyword.com/support",
      "https://daybyword.com/sources",
      "https://daybyword.com/criteria",
      "https://daybyword.com/accessibility",
      "https://daybyword.com/privacy",
      "https://daybyword.com/terms",
      ...releaseCatalog().plans.map((plan) => `https://daybyword.com/plans/${plan.id}`),
    ]);
  });

  it("shows every plan in the catalog, each with its page", async () => {
    const list = await page(deployed, "/plans");
    expect(releaseCatalog().plans.length).toBeGreaterThan(0);
    for (const plan of releaseCatalog().plans) {
      expect(list, plan.id).toContain(`href="/plans/${plan.id}"`);
      const html = await page(deployed, `/plans/${plan.id}`);
      expect(heading(html)).toBe(plan.title);
      for (const field of [plan.summary, plan.suits, plan.limitations, plan.instructions]) {
        expect(readerText(html), `${plan.id}: ${field}`).toContain(field);
      }
      expect(html, plan.id).toMatch(/Estimates vary/);
      // A plan's page shows references and never passages of Scripture (D13).
      expect(html).not.toMatch(/<blockquote|<q[ >]/);
    }
  });

  it("offers each plan's link to share, shown only when the script can run it (P15.4)", async () => {
    const share = scriptAddress(await page(production, "/"), "share");
    for (const plan of releaseCatalog().plans) {
      const html = await page(production, `/plans/${plan.id}`);
      const button = /<button[^>]*data-share=[^>]*>([^<]*)<\/button>/.exec(html);
      expect(button?.[0], plan.id).toContain(`data-share="/plans/${plan.id}"`);
      expect(button?.[0], plan.id).toMatch(/\shidden(=""|\s|>)/);
      expect(button?.[1]?.trim(), plan.id).toBe(englishStrings["plan.share"]);
      expect(button?.[0], plan.id).toContain(
        `data-copied="${englishStrings["component.link-copied"]}"`,
      );
    }
    // The script names no interface words of its own (docs/web.md).
    const script = await (await fetch(`${production.base}${share}`)).text();
    expect(script.replace(/^\s*\/\/.*$/gm, "")).not.toMatch(/"[A-Z][a-z]+ [a-z]+/);
  });
});

describe("the home page (P16.1)", () => {
  it("says what Day by Word is, names every plan in the catalog and no other, and leads to Today", async () => {
    const html = await page(deployed, "/");
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    expect(main).toContain('href="/today"');
    expect(main).toContain(englishStrings["site.line"]);
    // The independence statement is the page's own, not only the footer's.
    expect(main).toContain(englishStrings["site.independence"]);
    const linked = [...main.matchAll(/href="\/plans\/([a-z0-9-]+)"/g)].map((match) => match[1]);
    expect(new Set(linked)).toEqual(new Set(releaseCatalog().plans.map((plan) => plan.id)));
    expect(linked.length).toBe(releaseCatalog().plans.length);
  });
});

describe("support (P16.2)", () => {
  it("gives the support address, how to report a reading, what is kept, and is linked from every page", async () => {
    const html = await page(deployed, "/support");
    expect(html).toContain('href="mailto:support@daybyword.com"');
    expect(html).toContain(
      "mailto:support@daybyword.com?subject=A%20reading%20that%20looks%20wrong",
    );
    for (const key of [
      "support.report-plan",
      "support.report-reading",
      "support.kept-none",
    ] as const) {
      expect(readerText(html), key).toContain(englishStrings[key]);
    }
    for (const path of [
      "/",
      "/today",
      "/plans/gospels-at-your-pace",
      "/settings",
      "/no-such-page",
    ]) {
      const footer = (await page(production, path)).split("<footer")[1] ?? "";
      expect(footer, path).toContain('href="/support"');
    }
  });
});

describe("sources, permissions and criteria (P16.5)", () => {
  it("lists each plan's basis and every cleared source in SOURCES.md, with the credit it asks for", async () => {
    const html = await page(deployed, "/sources");
    const text = readerText(html);
    for (const plan of releaseCatalog().plans) {
      expect(html, plan.id).toContain(`id="${plan.id}"`);
      expect(html, plan.id).toContain(`href="/plans/${plan.id}"`);
      expect(text, plan.id).toContain(plan.source);
      // A plan's page links to its entry.
      expect(await page(deployed, `/plans/${plan.id}`), plan.id).toContain(
        `href="/sources#${plan.id}"`,
      );
    }
    const planRights = new Set(releaseCatalog().plans.map((plan) => plan.rights));
    const shown = sourceEntries().filter(
      (entry) => entry.status === "cleared" && !planRights.has(entry.id),
    );
    expect(shown.length).toBeGreaterThan(0);
    for (const entry of shown) expect(text, entry.id).toContain(entry.title);
    for (const entry of sourceEntries().filter((found) => found.status !== "cleared")) {
      expect(text, entry.id).not.toContain(entry.title);
    }
    // Every credit an entry asks for (CC BY's for STEP Bible) is on the page.
    expect(shown.find((entry) => entry.id === "stepbible-tvtms")?.attribution).toMatch(/credit/);
    expect(html).toMatch(/<a href="https:\/\/www\.STEPBible\.org"[^>]*>STEP Bible<\/a>/);
    expect(text).toContain(englishStrings["sources.cc-by"]);
  });

  it("publishes the criteria, linked from every page's footer with Support and Sources", async () => {
    const html = await page(deployed, "/criteria");
    for (const key of ["criteria.checked", "criteria.coverage", "criteria.reviewed"] as const) {
      expect(readerText(html), key).toContain(englishStrings[key]);
    }
    const footer = (await page(production, "/today")).split("<footer")[1] ?? "";
    for (const path of [
      "/support",
      "/sources",
      "/criteria",
      "/accessibility",
      "/privacy",
      "/terms",
    ]) {
      expect(footer, path).toContain(`href="${path}"`);
    }
  });
});

describe("the accessibility statement (P16.6)", () => {
  it("states the aim, what was tested, the gaps, and how to report a barrier", async () => {
    const html = await page(deployed, "/accessibility");
    for (const key of [
      "accessibility.aim",
      "accessibility.tested-keyboard",
      "accessibility.gap-screen-readers",
      "accessibility.report-about",
    ] as const) {
      expect(readerText(html), key).toContain(englishStrings[key]);
    }
    expect(html).toContain("mailto:support@daybyword.com?subject=Report%20a%20barrier");
  });
});

describe("the error pages (P16.8)", () => {
  it("answers in the site's own words when the catalog's database is out of reach", async () => {
    const port = await freePort();
    const closed = await freePort();
    const server = launch(
      { DBW_ENV: "production", DATABASE_URL: `postgres://nobody@127.0.0.1:${closed}/none` },
      port,
    );
    try {
      for (let i = 0; i < 100; i += 1) {
        if (
          await fetch(`${server.base}/up`).then(
            (r) => r.ok,
            () => false,
          )
        )
          break;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      const response = await fetch(`${server.base}/plans`);
      expect(response.status).toBe(500);
      const html = await response.text();
      expect(title(html)).toBe("Something went wrong · Day by Word");
      expect(readerText(html)).toContain(englishStrings["component.error-message"]);
      // In the layout, with the way back.
      expect(html).toContain('<main id="content"');
      expect(html).toContain('href="/today"');
    } finally {
      server.process.kill();
    }
  });
});

describe("sharing what you think (P18.9)", () => {
  it("offers four questions by mail, opt-in, linked from Settings", async () => {
    const support = await page(deployed, "/support");
    for (const key of [
      "support.feedback-plan",
      "support.feedback-hard",
      "support.feedback-change",
      "support.feedback-read",
      "support.feedback-note",
    ] as const) {
      expect(readerText(support), key).toContain(englishStrings[key]);
    }
    expect(support).toContain(
      `href="mailto:support@daybyword.com?subject=Share%20what%20you%20think&amp;body=Which%20plan`,
    );
    expect(support).toContain('id="feedback"');
    expect(await page(deployed, "/settings")).toContain('href="/support#feedback"');
  });
});

describe("the privacy policy and terms (P16.3, P16.4)", () => {
  it("publish the approved policy, every stored item, and the terms", async () => {
    const privacy = await page(deployed, "/privacy");
    for (const key of [
      "privacy.short-text",
      "privacy.compute-text",
      "privacy.limit-text",
      "privacy.log-text",
      "privacy.storage-intro",
      "privacy.email-text",
    ] as const) {
      expect(readerText(privacy), key).toContain(englishStrings[key]);
    }
    for (const item of storedItems)
      expect(privacy, item.name).toContain(`<code class="break-all">${item.name}</code>`);
    // The owner's notes and questions stayed in the drafts.
    expect(privacy).not.toMatch(/Owner:|Questions for the owner/);
    const terms = await page(deployed, "/terms");
    for (const key of ["terms.bible-text", "terms.content-text", "terms.app-text"] as const) {
      expect(readerText(terms), key).toContain(englishStrings[key]);
    }
    expect(terms).toContain(
      'href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/"',
    );
    for (const path of ["/settings", "/support"]) {
      const html = await page(deployed, path);
      expect(html, path).toContain('href="/privacy"');
      expect(html, path).toContain('href="/terms"');
    }
  });
});

describe("the installable web app (P15.1)", () => {
  it("serves a manifest with Morning's colors, the owner's icons, and Today to open on", async () => {
    const response = await fetch(`${production.base}/manifest.webmanifest`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^application\/manifest\+json/);
    const manifest = (await response.json()) as {
      name: string;
      start_url: string;
      display: string;
      theme_color: string;
      background_color: string;
      icons: { src: string; sizes: string; purpose: string }[];
    };
    const tokens = JSON.parse(
      readFileSync(new URL("../../../design/tokens.json", import.meta.url), "utf8"),
    ) as { color: { background: { light: string } } };
    expect(manifest).toMatchObject({
      name: "Day by Word",
      start_url: "/today",
      display: "standalone",
      theme_color: tokens.color.background.light,
      background_color: tokens.color.background.light,
    });
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(["192x192", "512x512"]);
    for (const icon of manifest.icons) {
      const image = await fetch(`${production.base}${icon.src}`);
      expect(image.status, icon.src).toBe(200);
      expect(image.headers.get("content-type"), icon.src).toBe("image/png");
    }
    expect((await fetch(`${production.base}${manifest.start_url}`)).status).toBe(200);
  });

  it("names the manifest, the home screen title and the bar's colors on every page", async () => {
    for (const path of ["/", "/today", "/plans/gospels-at-your-pace"]) {
      const html = await page(production, path);
      expect(html, path).toContain('<link rel="manifest" href="/manifest.webmanifest"');
      expect(html, path).toContain('<meta name="apple-mobile-web-app-title" content="Day by Word"');
      expect(html.match(/<meta name="theme-color"/g)?.length, path).toBe(2);
    }
  });
});

describe("the page's scripts (P29.4)", () => {
  it("are linked on every page at addresses made from their contents, kept for a year", async () => {
    const home = await page(production, "/");
    for (const path of ["/today", "/plans", "/settings", "/offline", "/no-such-page"]) {
      const html = await page(production, path);
      for (const name of pageScripts) {
        expect(scriptAddress(html, name), `${name} on ${path}`).toBe(scriptAddress(home, name));
      }
      // Nothing is linked by a fixed name, which a browser could keep past a release.
      expect(html, path).not.toMatch(/<script[^>]* src="\/assets\//);
      expect(html, path).not.toMatch(/<script[^>]* src="data:/);
    }
    for (const name of pageScripts) {
      const response = await fetch(`${production.base}${scriptAddress(home, name)}`);
      expect(response.status, name).toBe(200);
      expect(response.headers.get("content-type"), name).toBe("text/javascript");
      expect(response.headers.get("cache-control"), name).toMatch(/max-age=31536000.*immutable/);
      // The file is the source, byte for byte: its address changes when it
      // does, and not otherwise.
      expect(await response.text(), name).toBe(
        readFileSync(new URL(`../../src/browser/${name}.js`, import.meta.url), "utf8"),
      );
    }
    // theme.js runs before the page paints: a classic script, first.
    expect(home.indexOf(scriptAddress(home, "theme"))).toBeLessThan(
      home.indexOf(scriptAddress(home, "support")),
    );
    expect(home).toContain(`<script src="${scriptAddress(home, "theme")}"></script>`);
    // The old fixed names are gone.
    expect((await fetch(`${production.base}/assets/reading.js`)).status).toBe(404);
  });
});

describe("the web offline (P15.2)", () => {
  it("keeps the pages a reader opens offline and the build's files they link to, never the compute endpoints", async () => {
    const worker = await (await fetch(`${production.base}/service-worker.js`)).text();
    for (const path of ["/", "/today", "/plans", "/progress", "/settings", "/offline"]) {
      expect(worker, path).toContain(`\`${path}\``);
    }
    expect(worker).toContain("/_app");
    expect(worker).toContain("/api/");
    // Each release's files and pages are fetched past the browser's HTTP
    // cache, so a new release never keeps the last one's copy (P29.4).
    expect(worker).toMatch(/cache:\s*["`']reload["`']/);
  });

  it("serves the offline page in the site's own words, with its stylesheet at an absolute path", async () => {
    const html = await page(production, "/offline");
    expect(html).toMatch(/<h1[^>]*>You(?:'|&#39;|&#x27;)re offline<\/h1>/);
    expect(html).toMatch(/<link href="\/_app\/immutable\/assets\/[^"]+\.css" rel="stylesheet">/);
  });
});
