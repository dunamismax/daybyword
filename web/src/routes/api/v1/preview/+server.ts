// What a finish date asks, before the reader starts the plan (BUILD.md
// P8.2b, P8.10d; docs/decisions.md E52), or what a change to a plan's
// schedule would do before it is applied (P29.15c): POST { events, today,
// action } as JSON, the action a start or a change would send, answered
// with the load or the change in words and, when a finish date is beyond
// the reader's limit, the later date that fits. Nothing is kept, and
// nothing is started or changed.
import { servedCatalog } from "#lib/server/catalog/read.ts";
import { changePreview, ReadingRequestError, startPreview } from "#lib/server/reading.ts";
import { readJSON, refused } from "../request.ts";

export const POST = async ({ request }: { request: Request }) => {
  const catalog = await servedCatalog();
  if (!catalog) return refused(503, "noCatalog");
  const body = await readJSON(request);
  if (body instanceof Response) return body;
  try {
    const action = (body as { action?: { kind?: unknown } } | null)?.action;
    const answer =
      action?.kind === "change"
        ? changePreview(body, catalog)
        : (startPreview(body, catalog, new Date()) ?? {});
    return new Response(JSON.stringify(answer), {
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ReadingRequestError) return refused(422, error.message);
    throw error;
  }
};
