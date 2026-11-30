// The production server (BUILD.md PM.16, docs/deploy.md): adapter-node's
// handler, wrapped so that every response, static files and errors included,
// carries the site's security headers (tests/fixtures/routes.json,
// "headers"), a cache policy, and one log line of metadata only:
// the method, the route pattern (never the address or its query), the status
// and the time taken (docs/decisions.md E17). HSTS is Caddy's.
//
//   node server.ts      after `vite build`; HOST (127.0.0.1) and PORT (3000)
import { createHash, randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

export const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "form-action 'self'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders: Record<string, string> = {
  "content-security-policy": policy,
  "permissions-policy": [
    "accelerometer=()",
    "browsing-topics=()",
    "camera=()",
    "display-capture=()",
    "geolocation=()",
    "gyroscope=()",
    "hid=()",
    "magnetometer=()",
    "microphone=()",
    "midi=()",
    "payment=()",
    "serial=()",
    "usb=()",
  ].join(", "),
  "x-content-type-options": "nosniff",
  // No referrer leaves for another site. Within this one a form's POST must
  // carry the page's origin for SvelteKit's check, which no-referrer would
  // replace with "null" (docs/decisions.md E54).
  "referrer-policy": "same-origin",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "x-frame-options": "DENY",
};

const routeHeader = "x-dbw-route";

/** Static files the build fingerprints keep adapter-node's year; the site's other files an hour. */
const staticCache = "public, max-age=3600";

type Handler = (request: IncomingMessage, response: ServerResponse, next?: () => void) => void;

// The public address's scheme, for SvelteKit's check that a form is posted
// from this site (it assumes https unless a header says otherwise). This
// server listens on loopback only: on the host every request comes through
// Caddy, which sets X-Forwarded-Proto to https and replaces any a client
// sent; a request with none came straight to this plain-HTTP port (make
// serve-web, the tests), so its scheme is http. Set before the handler reads
// its environment.
const protocolHeader = "x-forwarded-proto";
process.env["PROTOCOL_HEADER"] = protocolHeader;

// build/handler.js exists only after `vite build`; imported by address, so
// the type checker does not read the build.
const { handler } = (await import(new URL("./build/handler.js", import.meta.url).href)) as {
  handler: Handler;
};

// A limit on POSTs (BUILD.md P17.7, P29.9; docs/decisions.md E62): the form
// actions and the compute API each fold a reader's whole record, so one
// client may post at most DBW_POST_LIMIT times a minute (240, far above a
// reader's pace), and is then answered 429 until the minute ends. A client
// is kept only in this process's memory, salted and hashed, for the minute
// it counts; it is never logged or written anywhere.
function positiveWhole(name: string, fallback: number): number {
  const given = process.env[name];
  if (given === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(given.trim())) {
    // A limit that is not a number would turn the limit off (count > NaN is never true).
    console.error(`${name} must be a positive whole number, not "${given}"`);
    process.exit(1);
  }
  return Number(given.trim());
}
const postLimit = positiveWhole("DBW_POST_LIMIT", 240);
// The table holds at most DBW_POST_CLIENTS clients at once. A client not
// already in it while it is full (only a flood from that many addresses in
// one minute fills it) is served without being counted: memory stays
// bounded, and readers are not refused for a crowd they are not part of.
const clientCap = positiveWhole("DBW_POST_CLIENTS", 100_000);
const minute = 60_000;
const salt = randomBytes(16);
const posts = new Map<string, { since: number; count: number }>();
function forgetPast(now: number): void {
  for (const [client, window] of posts) if (now - window.since >= minute) posts.delete(client);
}
setInterval(() => forgetPast(Date.now()), minute).unref();

/**
 * The address a request came from. On the host Caddy sets X-Forwarded-For to
 * the address it saw (it trusts no proxy before it, so it drops any a client
 * sent); behind a proxy Caddy trusted, it would append that address, so the
 * last entry is always the one Caddy attests, and earlier ones are the
 * sender's own claim. Straight to this port (make serve-web, the tests) it is
 * the socket's.
 */
function sender(request: IncomingMessage): string {
  const forwarded = request.headers["x-forwarded-for"];
  const last = typeof forwarded === "string" ? forwarded.split(",").at(-1)?.trim() : undefined;
  return last || request.socket.remoteAddress || "";
}

/**
 * The client an address counts as: an IPv4 address itself (an IPv4-mapped
 * IPv6 address as its IPv4), and an IPv6 address by its /64, the block one
 * network is given, so a new address for each request is still one client.
 */
export function clientOf(address: string): string {
  const plain = address
    .replace(/^\[|\]$/g, "")
    .replace(/%.*$/, "")
    .toLowerCase();
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(plain);
  if (mapped?.[1]) return mapped[1];
  if (!plain.includes(":")) return plain;
  const [head = "", tail] = plain.split("::");
  const front = head === "" ? [] : head.split(":");
  const back = tail === undefined || tail === "" ? [] : tail.split(":");
  const groups = [
    ...front,
    ...Array<string>(Math.max(0, 8 - front.length - back.length)).fill("0"),
    ...back,
  ];
  return `${groups
    .slice(0, 4)
    .map((group) => (Number.parseInt(group, 16) || 0).toString(16))
    .join(":")}::/64`;
}

function overTheLimit(request: IncomingMessage): boolean {
  if (request.method !== "POST") return false;
  const client = createHash("sha256")
    .update(salt)
    .update(clientOf(sender(request)))
    .digest("base64url");
  const now = Date.now();
  let window = posts.get(client);
  if (!window || now - window.since >= minute) {
    if (!window && posts.size >= clientCap) forgetPast(now);
    if (!window && posts.size >= clientCap) return false;
    window = { since: now, count: 0 };
    posts.set(client, window);
  }
  window.count += 1;
  return window.count > postLimit;
}

export function serve(request: IncomingMessage, response: ServerResponse): void {
  const start = performance.now();
  request.headers[protocolHeader] ??= "http";
  for (const [name, value] of Object.entries(securityHeaders)) response.setHeader(name, value);
  let route = "static";
  if (overTheLimit(request)) {
    response.on("finish", () =>
      console.log(
        `request method=POST route=limited status=429 ms=${Math.round(performance.now() - start)}`,
      ),
    );
    request.resume();
    response.writeHead(429, {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "retry-after": "60",
    });
    response.end("Too many requests. Please try again in a minute.\n");
    return;
  }
  const writeHead = response.writeHead.bind(response) as (...args: unknown[]) => ServerResponse;
  response.writeHead = ((status: number, ...rest: unknown[]) => {
    const marked = response.getHeader(routeHeader);
    if (typeof marked === "string") {
      route = marked;
      response.removeHeader(routeHeader);
    }
    const given = rest.find((arg) => typeof arg === "object" && arg !== null) as
      Record<string, unknown> | undefined;
    if (!response.hasHeader("cache-control") && !given?.["cache-control"]) {
      response.setHeader(
        "cache-control",
        route === "static" && status < 300 ? staticCache : "no-cache",
      );
    }
    return writeHead(status, ...rest);
  }) as typeof response.writeHead;
  response.on("finish", () => {
    const ms = Math.round(performance.now() - start);
    console.log(
      `request method=${request.method} route=${route} status=${response.statusCode} ms=${ms}`,
    );
  });
  handler(request, response);
}

const host = process.env["HOST"] ?? "127.0.0.1";
const port = Number(process.env["PORT"] ?? "3000");
const server = createServer(serve);
server.listen(port, host, () => console.log(`listening on http://${host}:${port}`));
// On shutdown, once the last request is answered, the hooks close the
// catalog's database pool on adapter-node's own event, which its standalone
// server emits too; this wrapper reaches the pool only through the build.
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.closeIdleConnections();
    server.close(() => {
      (process.emit as (event: string, ...args: unknown[]) => boolean)(
        "sveltekit:shutdown",
        signal,
      );
      // The process ends when the pool has closed; a pool that hangs is cut off.
      process.exitCode = 0;
      setTimeout(() => process.exit(0), 5_000).unref();
    });
  });
}
