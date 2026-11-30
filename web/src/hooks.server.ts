// Marks each response with the route pattern that answered it (never the
// concrete address), which server.ts logs and removes before the response is
// sent; and keeps pages from being stored without revalidation. A reader's
// record reaches the server only in the body of a POST to /api/v1, to be
// worked out and never kept (D39, E52); those answers say `no-store`
// themselves, and nothing a page's GET returns is private.
import type { Handle } from "@sveltejs/kit/hooks";
import { closeCatalog } from "#lib/server/catalog/read.ts";
import { closeReadiness } from "#lib/server/db/ready.ts";

// adapter-node's server, and server.ts on the host, emit this once the last
// request is answered (BUILD.md P29.9): close the database pools, the
// catalog's and the health check's.
(process.once as (event: string, listener: () => void) => unknown)("sveltekit:shutdown", () => {
  void Promise.all([closeCatalog(), closeReadiness()]);
});

const routeHeader = "x-dbw-route";

export const handle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  try {
    response.headers.set(routeHeader, event.route.id ?? "unmatched");
    if (!response.headers.has("cache-control")) response.headers.set("cache-control", "no-cache");
    if (response.headers.get("content-type") === "text/html") {
      response.headers.set("content-type", "text/html; charset=utf-8");
    }
  } catch {
    // An immutable response (a redirect made with Response.redirect) keeps its headers.
  }
  return response;
};
