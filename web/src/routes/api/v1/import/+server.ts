// Importing a reading record (BUILD.md P29.14c, docs/decisions.md E52):
// POST { events, record } as JSON, the record the file's text, answered with
// what the import would add (docs/engine.md, "Importing a record"). The
// browser keeps the added events once the reader confirms. A refused file
// is a 422 whose error is the refusal's kind. Nothing is kept.
import { servedCatalog } from "#lib/server/catalog/read.ts";
import { importAnswer, ReadingRequestError, RecordImportError } from "#lib/server/reading.ts";
import { readJSON, refused } from "../request.ts";

export const POST = async ({ request }: { request: Request }) => {
  const catalog = await servedCatalog();
  if (!catalog) return refused(503, "noCatalog");
  const body = await readJSON(request);
  if (body instanceof Response) return body;
  try {
    return new Response(JSON.stringify(importAnswer(body, catalog)), {
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof RecordImportError) return refused(422, error.kind);
    if (error instanceof ReadingRequestError) return refused(422, error.message);
    throw error;
  }
};
