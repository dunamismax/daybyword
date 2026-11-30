// Importing a reading record (docs/engine.md, "Importing a record"; BUILD.md
// P29.14): the file the app and the web export, read and merged with the
// journal held now, with the same answers as Swift's RecordImport. Nothing
// is written here; the answer says what the import would add, for the
// reader to confirm, and the client keeps exactly `added`. An import never
// deletes or rewrites an event.
import type { EventID } from "./event-id.ts";
import type { PlanID } from "./ids.ts";
import {
  Journal,
  JournalError,
  type JournalEvent,
  parseJournalEvent,
  sameEvent,
} from "./journal.ts";
import type { PlanVersion } from "./plan.ts";

/** The largest file read, in bytes of UTF-8: the web's request limit (E62). */
export const recordByteLimit = 4_194_304;

export type RecordImportErrorKind =
  | "tooLarge"
  | "malformedFile"
  | "notARecord"
  | "newerVersion"
  | "malformedEvent"
  | "conflictingEvent";

/** Why a reading record is refused whole. */
export class RecordImportError extends Error {
  override name = "RecordImportError";
  readonly kind: RecordImportErrorKind;
  constructor(kind: RecordImportErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

/** An enrollment a record starts. */
export interface StartedPlan {
  readonly enrollment: EventID;
  readonly plan: PlanID;
  readonly version: number;
}

export interface RecordImport {
  /** The events the file adds, in journal order, each once. */
  readonly added: readonly JournalEvent[];
  /** How many of the file's distinct events the journal already holds. */
  readonly held: number;
  /** The enrollments the file starts that this catalog can follow. */
  readonly plans: readonly StartedPlan[];
  /** The enrollments the file starts for a plan version this catalog does not have: kept, inert, named. */
  readonly unknown: readonly StartedPlan[];
  /** How many added marking events are active after the merge. */
  readonly marks: number;
  /** How many added events are inert after the merge. */
  readonly inert: number;
  /** The journal held plus the added events, folded. */
  readonly journal: Journal;
}

const markKinds = new Set(["completed", "partlyCompleted", "skipped"]);

/** Reads `text` as a reading record against the journal held now. Throws `RecordImportError`. */
export function importRecord(
  text: string,
  held: readonly JournalEvent[],
  plans: readonly PlanVersion[],
  byteLimit: number = recordByteLimit,
): RecordImport {
  if (new TextEncoder().encode(text).length > byteLimit) {
    throw new RecordImportError("tooLarge", `the file is larger than ${byteLimit} bytes`);
  }
  const body = text.startsWith("﻿") ? text.slice(1) : text;
  let file: unknown;
  try {
    file = JSON.parse(body);
  } catch {
    file = undefined;
  }
  if (typeof file !== "object" || file === null || Array.isArray(file)) {
    throw new RecordImportError("malformedFile", "the file is not a JSON object");
  }
  const fields = file as Record<string, unknown>;
  if (fields["format"] !== "day-by-word-journal") {
    throw new RecordImportError("notARecord", "the file is not a Day by Word reading record");
  }
  const version = fields["version"];
  if (typeof version !== "number" || !Number.isSafeInteger(version) || version < 1) {
    throw new RecordImportError(
      "malformedFile",
      'the file\'s "version" is not a whole number from 1',
    );
  }
  if (version !== 1) {
    throw new RecordImportError(
      "newerVersion",
      `the file is version ${version}, and this version reads version 1`,
    );
  }
  const values = fields["events"];
  if (!Array.isArray(values)) {
    throw new RecordImportError("malformedFile", 'the file has no "events" list');
  }

  let given: JournalEvent[];
  try {
    given = values.map((value, index) => parseJournalEvent(value, index + 1));
  } catch (error) {
    if (error instanceof JournalError) throw new RecordImportError("malformedEvent", error.message);
    throw error;
  }

  // Merging by id: the same event is one event; a different one under a
  // held id, or two in the file, refuse it. The lowest such id is named.
  const heldByID = new Map<EventID, JournalEvent>();
  for (const event of held) if (!heldByID.has(event.id)) heldByID.set(event.id, event);
  const fromFile = new Map<EventID, JournalEvent>();
  const conflicts: EventID[] = [];
  for (const event of given) {
    const earlier = fromFile.get(event.id);
    if (earlier) {
      if (!sameEvent(earlier, event)) conflicts.push(event.id);
      continue;
    }
    fromFile.set(event.id, event);
    const kept = heldByID.get(event.id);
    if (kept && !sameEvent(kept, event)) conflicts.push(event.id);
  }
  if (conflicts.length > 0) {
    const lowest = conflicts.reduce((low, id) => (id < low ? id : low));
    throw new RecordImportError("conflictingEvent", `two different events have the id ${lowest}`);
  }

  const added = [...fromFile.values()]
    .filter((event) => !heldByID.has(event.id))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  // Held events are one journal already, and every conflict is checked above.
  const journal = new Journal([...held, ...added], plans);
  const reasons = new Map<EventID, string>();
  for (const entry of journal.inert)
    if (!reasons.has(entry.event)) reasons.set(entry.event, entry.reason);
  const started: StartedPlan[] = [];
  const unknown: StartedPlan[] = [];
  let marks = 0;
  for (const event of added) {
    if (event.kind === "enrolled") {
      const plan = { enrollment: event.enrollment, plan: event.plan, version: event.version };
      const reason = reasons.get(event.id);
      if (reason === undefined) started.push(plan);
      else if (reason === "unknownPlan") unknown.push(plan);
    } else if (markKinds.has(event.kind) && journal.isActive(event.id)) {
      marks += 1;
    }
  }
  return {
    added,
    held: fromFile.size - added.length,
    plans: started,
    unknown,
    marks,
    inert: added.filter((event) => reasons.has(event.id)).length,
    journal,
  };
}
