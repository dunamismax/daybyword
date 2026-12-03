import Foundation
import ReadingData
import ReadingEngine

/// The reader's data, theirs to take and to remove (docs/product.md,
/// "Privacy by design"; BUILD.md P8.13).
extension Library {
    /// Every event in the journal, as a JSON file the reader can keep: the
    /// same wire form the engine reads, so nothing is lost or reworded.
    func export() throws -> ReadingRecord {
        let events = (journal?.events ?? []).map(\.wire)
        let file = JSONValue.object([
            "format": .string("day-by-word-journal"),
            "version": .number(1),
            "exported": .string(Date.now.formatted(.iso8601)),
            "events": .array(events),
        ])
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]
        return ReadingRecord(data: try encoder.encode(file))
    }
}

/// An exported reading record.
struct ReadingRecord {
    let data: Data

    /// Writes the record to a file among the app's shared files, for the
    /// share sheet, and returns its address. Written only when the reader
    /// asks for the export (BUILD.md P29.10).
    func file() throws -> URL {
        let url = try SharedFiles.url(named: "Day by Word reading record.json")
        try data.write(to: url, options: [.atomic, .completeFileProtection])
        return url
    }
}

/// Bringing a reading record back (BUILD.md P29.14b): the engine reads the
/// file against the journal held now (docs/engine.md, "Importing a record"),
/// the reader sees what it would add, and only then is anything written.
extension Library {
    /// What importing `text` would add to this device's record. Writes nothing.
    func previewImport(_ text: String) throws -> RecordImport {
        guard let catalog, let store = journalStore else { throw LibraryError.unavailable }
        return try RecordImport(text: text, held: try store.events(), plans: catalog.versions)
    }

    /// Adds the record's new events, all or none, read again against the
    /// journal as it is now (a widget may have marked since the preview).
    /// The journal is folded again, so the reminders and widgets follow.
    @discardableResult
    func importRecord(_ text: String) throws -> RecordImport {
        guard let store = journalStore else { throw LibraryError.unavailable }
        let result = try previewImport(text)
        if !result.added.isEmpty {
            try store.append(result.added)
            reloadJournal()
        }
        return result
    }
}

extension ReadingRecord {
    /// The text of a record file the reader picked, refused as too large
    /// before it is read whole, and as damaged if it is not UTF-8.
    static func text(of url: URL) throws -> String {
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        let size = try url.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
        guard size <= RecordImport.byteLimit else { throw RecordImportError.tooLarge(RecordImport.byteLimit) }
        let data = try Data(contentsOf: url)
        guard let text = String(data: data, encoding: .utf8) else {
            throw RecordImportError.malformedFile("the file is not UTF-8 text")
        }
        return text
    }
}
