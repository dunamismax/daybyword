import Foundation

/// Importing a reading record (docs/engine.md, "Importing a record";
/// BUILD.md P29.14): the file the app and the web export, read and merged
/// with the journal held now. Nothing is written here; the answer says what
/// the import would add, for the reader to confirm, and the client keeps
/// exactly `added`. An import never deletes or rewrites an event.
public struct RecordImport: Sendable {
    /// The largest file read, in bytes of UTF-8: the web's request limit (E62).
    public static let byteLimit = 4_194_304

    /// An enrollment a record starts.
    public struct Started: Hashable, Sendable {
        public let enrollment: EventID
        public let plan: PlanID
        public let version: Int
    }

    /// The events the file adds, in journal order, each once.
    public let added: [JournalEvent]
    /// How many of the file's distinct events the journal already holds.
    public let held: Int
    /// The enrollments the file starts that this catalog can follow.
    public let plans: [Started]
    /// The enrollments the file starts for a plan version this catalog does
    /// not have: kept, inert, and named, never dropped.
    public let unknown: [Started]
    /// How many added marking events are active after the merge.
    public let marks: Int
    /// How many added events are inert after the merge.
    public let inert: Int
    /// The journal held plus the added events, folded.
    public let journal: Journal

    /// Reads `text` as a reading record against the journal held now.
    public init(
        text: String, held: [JournalEvent], plans versions: [PlanVersion], byteLimit: Int = Self.byteLimit
    ) throws(RecordImportError) {
        guard text.utf8.count <= byteLimit else { throw .tooLarge(byteLimit) }
        let body = text.hasPrefix("\u{FEFF}") ? String(text.dropFirst()) : text
        guard let value = try? JSONDecoder().decode(JSONValue.self, from: Data(body.utf8)),
            case .object(let file) = value
        else { throw .malformedFile("the file is not a JSON object") }
        guard case .string("day-by-word-journal") = file["format"] else { throw .notARecord }
        guard let version = file["version"]?.whole, version >= 1 else {
            throw .malformedFile("the file's \"version\" is not a whole number from 1")
        }
        guard version == 1 else { throw .newerVersion(version) }
        guard case .array(let values) = file["events"] else {
            throw .malformedFile("the file has no \"events\" list")
        }

        let given: [JournalEvent]
        do throws(JournalError) {
            given = try JournalEvent.events(wire: values)
        } catch {
            throw .malformedEvent(error.description)
        }

        // Merging by id: the same event is one event; a different one under
        // a held id, or two in the file, refuse it. The lowest such id is named.
        let heldByID = Dictionary(held.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        var fromFile: [EventID: JournalEvent] = [:]
        var conflicts: [EventID] = []
        for event in given {
            if let earlier = fromFile[event.id] {
                if earlier != event { conflicts.append(event.id) }
                continue
            }
            fromFile[event.id] = event
            if let kept = heldByID[event.id], kept != event { conflicts.append(event.id) }
        }
        if let lowest = conflicts.min() { throw .conflictingEvent(lowest) }

        let added = fromFile.values.filter { heldByID[$0.id] == nil }.sorted { $0.id < $1.id }
        let journal: Journal
        do throws(JournalError) {
            journal = try Journal(events: held + added, plans: versions)
        } catch {
            // Held events are one journal already, and every conflict is checked above.
            preconditionFailure("the merged journal was refused: \(error)")
        }
        let inertReasons = Dictionary(
            journal.inert.map { ($0.event, $0.reason) }, uniquingKeysWith: { first, _ in first })
        var plans: [Started] = []
        var unknown: [Started] = []
        var marks = 0
        for event in added {
            switch event.body {
            case .enrolled(let enrolled):
                let started = Started(enrollment: event.enrollment, plan: enrolled.plan, version: enrolled.version)
                switch inertReasons[event.id] {
                case nil: plans.append(started)
                case .unknownPlan: unknown.append(started)
                default: break
                }
            case .marked:
                if journal.isActive(event.id) { marks += 1 }
            default:
                break
            }
        }
        self.added = added
        self.held = fromFile.count - added.count
        self.plans = plans
        self.unknown = unknown
        self.marks = marks
        inert = added.filter { inertReasons[$0.id] != nil }.count
        self.journal = journal
    }
}

/// Why a reading record is refused whole (docs/engine.md, "Importing a record").
public enum RecordImportError: Error, Hashable, Sendable, CustomStringConvertible {
    case tooLarge(Int)
    case malformedFile(String)
    case notARecord
    case newerVersion(Int)
    case malformedEvent(String)
    case conflictingEvent(EventID)

    public var kind: String {
        switch self {
        case .tooLarge: "tooLarge"
        case .malformedFile: "malformedFile"
        case .notARecord: "notARecord"
        case .newerVersion: "newerVersion"
        case .malformedEvent: "malformedEvent"
        case .conflictingEvent: "conflictingEvent"
        }
    }

    public var description: String {
        switch self {
        case .tooLarge(let limit): "the file is larger than \(limit) bytes"
        case .malformedFile(let message): message
        case .notARecord: "the file is not a Day by Word reading record"
        case .newerVersion(let version): "the file is version \(version), and this version reads version 1"
        case .malformedEvent(let message): message
        case .conflictingEvent(let id): "two different events have the id \(id)"
        }
    }
}
