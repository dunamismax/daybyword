// The catalog the web serves, in the one shape the server and the browser
// both read (docs/catalog-format.md, "The server catalog"; docs/decisions.md
// E67). The server reads it from PostgreSQL (src/lib/server/catalog/read.ts)
// and serves it as /catalog.json in its wire form; the browser's bundle
// reads that file. Both build the same `ServedCatalog` from it here, with the
// domain module's own readers, so the browser's record is folded with
// exactly the catalog the server would have used.
import {
  BookRegistry,
  goals as goalOrder,
  isGoal,
  isPlanID,
  parseReading,
  Versification,
  type Behavior,
  type BookID,
  type Goal,
  type PlanID,
  type PlanVersion,
  type ScheduleKind,
} from "#lib/domain/index.ts";

export type CoverageClaim = "whole-bible" | "books" | "selection";
export type ReviewLevel = "checked" | "reviewed" | "expert";

/** What the compiler computed from a plan's schedule (docs/catalog-format.md, "What the compiler adds"). */
export interface CatalogFacts {
  readonly verses: number;
  readonly uniqueVerses: number;
  /** Passages in plan-file writing, joined by "; "; empty when there are none. */
  readonly repeats: string;
  readonly omitted: string;
  readonly wholeChapters: number;
  readonly partialChapters: number;
  readonly wordsMinimum: number;
  readonly wordsMedian: number;
  readonly wordsMaximum: number;
}

/** One plan version as the catalog holds it. */
export interface CatalogPlan {
  readonly id: PlanID;
  readonly version: number;
  readonly title: string;
  readonly creator: string;
  readonly summary: string;
  readonly suits: string;
  readonly coverage: CoverageClaim;
  readonly canon: string;
  readonly books: readonly BookID[];
  readonly limitations: string;
  readonly instructions: string;
  readonly source: string;
  /** Its entry in catalog/SOURCES.md. */
  readonly rights: string;
  readonly review: ReviewLevel;
  readonly facts: CatalogFacts;
  /** The plan as the reading rules take it. */
  readonly plan: PlanVersion;
}

/** A goal and its plans, in the order the plan list shows them (catalog/goals.json). */
export interface CatalogGoal {
  readonly goal: Goal;
  readonly plans: readonly PlanID[];
}

/** A work the book registry cites (catalog/scripture/books.json). */
export interface BookSource {
  readonly title: string;
  readonly publisher: string;
  readonly url: string;
  readonly usedFor: string;
}

export interface ServedCatalog {
  readonly importId: number;
  /** In the compiler's order. */
  readonly plans: readonly CatalogPlan[];
  /** In the engine's order; an import from before goals has none. */
  readonly goals: readonly CatalogGoal[];
  readonly registry: BookRegistry;
  readonly versification: Versification;
  /** What the book registry's names and orders were checked against (books.json's sources). */
  readonly bookSources: readonly BookSource[];
}

/** The wire form's version; a reader refuses any other. */
export const catalogFormat = 1;

/** One plan in the wire form: its catalog fields, and its assignments as `[id, reading, words]`. */
export interface CatalogPlanWire {
  readonly id: string;
  readonly version: number;
  readonly title: string;
  readonly creator: string;
  readonly summary: string;
  readonly suits: string;
  readonly schedule: string;
  readonly behaviors: readonly string[];
  readonly readingDays: number;
  readonly coverage: string;
  readonly canon: string;
  readonly books: readonly string[];
  readonly limitations: string;
  readonly instructions: string;
  readonly source: string;
  readonly rights: string;
  readonly review: string;
  readonly facts: CatalogFacts;
  /** Each assignment's id, its reading as plan files write it, and its word count. */
  readonly assignments: readonly (readonly [number, string, number])[];
}

/**
 * The catalog as /catalog.json carries it: the import's plans, goals and
 * scripture files, as the import stored them. Public data only.
 */
export interface CatalogWire {
  readonly format: typeof catalogFormat;
  readonly importId: number;
  /** `books.json` and `versification/english.tsv`, as text. */
  readonly scripture: { readonly books: string; readonly versification: string };
  readonly goals: readonly { readonly goal: string; readonly plans: readonly string[] }[];
  readonly plans: readonly CatalogPlanWire[];
}

/** Thrown when a catalog's wire form is not one this code reads. */
export class CatalogFormatError extends Error {
  override name = "CatalogFormatError";
}

/** The catalog a wire form describes; throws `CatalogFormatError` for any other format. */
export function catalogFromWire(wire: CatalogWire): ServedCatalog {
  if (wire?.format !== catalogFormat) {
    throw new CatalogFormatError(`the catalog's format is ${String(wire?.format)}`);
  }
  const registry = new BookRegistry(wire.scripture.books);
  const cited = (JSON.parse(wire.scripture.books) as { sources?: BookSource[] }).sources ?? [];
  const bookSources = cited.map(({ title, publisher, url, usedFor }) => ({
    title,
    publisher,
    url,
    usedFor,
  }));
  const versification = new Versification("english", wire.scripture.versification);

  const stray = wire.goals.find((row) => !isGoal(row.goal));
  if (stray) throw new Error(`the catalog has a goal named ${stray.goal}`);
  const goals: CatalogGoal[] = goalOrder.flatMap((goal) => {
    const own = wire.goals.find((row) => row.goal === goal)?.plans ?? [];
    return own.length === 0 ? [] : [{ goal, plans: own.filter(isPlanID) }];
  });

  return {
    importId: wire.importId,
    registry,
    versification,
    bookSources,
    goals,
    plans: wire.plans.map((row) => {
      if (!isPlanID(row.id)) throw new Error(`the catalog has a plan with the id ${row.id}`);
      return {
        id: row.id,
        version: row.version,
        title: row.title,
        creator: row.creator,
        summary: row.summary,
        suits: row.suits,
        coverage: row.coverage as CoverageClaim,
        canon: row.canon,
        books: row.books as BookID[],
        limitations: row.limitations,
        instructions: row.instructions,
        source: row.source,
        rights: row.rights,
        review: row.review as ReviewLevel,
        facts: row.facts,
        plan: {
          id: row.id,
          version: row.version,
          schedule: row.schedule as ScheduleKind,
          behaviors: row.behaviors as Behavior[],
          readingDays: row.readingDays,
          assignments: row.assignments.map(([id, reading]) => ({
            id,
            reading: parseReading(reading, versification),
          })),
          words: new Map(row.assignments.map(([id, , words]) => [id, words])),
        },
      };
    }),
  };
}
