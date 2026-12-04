// The catalog the web serves, read from PostgreSQL as the read-only web
// role (docs/catalog-format.md, "The server catalog"): the plans of the
// import `catalog_current` names, with their facts and assignments, the
// goals they are grouped by, and the scripture it was compiled with. Server-only. Read once per import and
// kept in memory; each request asks only which import is current. Without
// DATABASE_URL (local work with no database) there is no catalog.
import pg from "pg";
import {
  catalogFormat,
  catalogFromWire,
  type CatalogFacts,
  type CatalogWire,
  type ServedCatalog,
} from "#lib/catalog.ts";

export type {
  BookSource,
  CatalogFacts,
  CatalogGoal,
  CatalogPlan,
  CoverageClaim,
  ReviewLevel,
  ServedCatalog,
} from "#lib/catalog.ts";

let pool: pg.Pool | undefined;
let cached: { readonly catalog: ServedCatalog; readonly wire: CatalogWire } | undefined;

interface PlanRow {
  id: string;
  version: number;
  title: string;
  creator: string;
  summary: string;
  suits: string;
  schedule: string;
  behaviors: string;
  reading_days: number;
  coverage: string;
  canon: string;
  books: string;
  limitations: string;
  instructions: string;
  source: string;
  rights: string;
  review: string;
  verses: number;
  unique_verses: number;
  repeats: string;
  omitted: string;
  whole_chapters: number;
  partial_chapters: number;
  words_minimum: number;
  words_median: number;
  words_maximum: number;
}

interface AssignmentRow {
  plan_id: string;
  id: number;
  reading: string;
  words: number;
}

/** The import's catalog in its wire form (src/lib/catalog.ts), as /catalog.json serves it. */
async function read(client: pg.Pool, importId: number): Promise<CatalogWire> {
  const [resources, plans, assignments, goalRows] = await Promise.all([
    client.query<{ name: string; content: string }>(
      "select name, content from app.scripture_resources where import_id = $1",
      [importId],
    ),
    client.query<PlanRow>(
      `select p.*, f.verses, f.unique_verses, f.repeats, f.omitted, f.whole_chapters,
              f.partial_chapters, f.words_minimum, f.words_median, f.words_maximum
         from app.catalog_import_plans i
         join app.plans p on p.id = i.plan_id and p.version = i.plan_version
         join app.plan_facts f on f.plan_id = p.id and f.plan_version = p.version
        where i.import_id = $1
        order by i.position`,
      [importId],
    ),
    client.query<AssignmentRow>(
      `select a.plan_id, a.id, a.reading, a.words
         from app.catalog_import_plans i
         join app.assignments a on a.plan_id = i.plan_id and a.plan_version = i.plan_version
        where i.import_id = $1
        order by a.plan_id, a.position`,
      [importId],
    ),
    client.query<{ goal: string; plan_id: string }>(
      "select goal, plan_id from app.catalog_goals where import_id = $1 order by goal, position",
      [importId],
    ),
  ]);
  const resource = (name: string) => {
    const found = resources.rows.find((row) => row.name === name);
    if (!found) throw new Error(`the catalog has no ${name}`);
    return found.content;
  };
  const goals: { goal: string; plans: string[] }[] = [];
  for (const row of goalRows.rows) {
    const goal = goals.find((entry) => entry.goal === row.goal);
    if (goal) goal.plans.push(row.plan_id);
    else goals.push({ goal: row.goal, plans: [row.plan_id] });
  }
  return {
    format: catalogFormat,
    importId,
    scripture: {
      books: resource("books.json"),
      versification: resource("versification/english.tsv"),
    },
    goals,
    plans: plans.rows.map((row) => {
      const facts: CatalogFacts = {
        verses: row.verses,
        uniqueVerses: row.unique_verses,
        repeats: row.repeats,
        omitted: row.omitted,
        wholeChapters: row.whole_chapters,
        partialChapters: row.partial_chapters,
        wordsMinimum: row.words_minimum,
        wordsMedian: row.words_median,
        wordsMaximum: row.words_maximum,
      };
      return {
        id: row.id,
        version: row.version,
        title: row.title,
        creator: row.creator,
        summary: row.summary,
        suits: row.suits,
        schedule: row.schedule,
        behaviors: row.behaviors.split(", "),
        readingDays: row.reading_days,
        coverage: row.coverage,
        canon: row.canon,
        books: row.books.split(", "),
        limitations: row.limitations,
        instructions: row.instructions,
        source: row.source,
        rights: row.rights,
        review: row.review,
        facts,
        assignments: assignments.rows
          .filter((assignment) => assignment.plan_id === row.id)
          .map((assignment) => [assignment.id, assignment.reading, assignment.words] as const),
      };
    }),
  };
}

/** The current import's catalog, read once per import; undefined without a database or an import. */
async function current(url: string | undefined): Promise<typeof cached> {
  if (url === undefined || url === "") return undefined;
  pool ??= new pg.Pool({
    connectionString: url,
    max: 4,
    connectionTimeoutMillis: 2_000,
    idleTimeoutMillis: 30_000,
  });
  const found = await pool.query<{ import_id: number }>(
    "select import_id from app.catalog_current limit 1",
  );
  const importId = found.rows[0]?.import_id;
  if (importId === undefined) return undefined;
  if (cached?.catalog.importId !== importId) {
    const wire = await read(pool, importId);
    cached = { catalog: catalogFromWire(wire), wire };
  }
  return cached;
}

/**
 * The catalog being served, or undefined when there is no database or no
 * import is current. Throws when the database cannot be reached.
 */
export async function servedCatalog(
  url: string | undefined = process.env["DATABASE_URL"],
): Promise<ServedCatalog | undefined> {
  return (await current(url))?.catalog;
}

/**
 * The catalog being served in its wire form, for /catalog.json (E67), or
 * undefined as `servedCatalog` is. Throws when the database cannot be reached.
 */
export async function servedCatalogWire(
  url: string | undefined = process.env["DATABASE_URL"],
): Promise<CatalogWire | undefined> {
  return (await current(url))?.wire;
}

/** Closes the pool and forgets the catalog, for tests and shutdown. */
export async function closeCatalog(): Promise<void> {
  await pool?.end();
  pool = undefined;
  cached = undefined;
}
