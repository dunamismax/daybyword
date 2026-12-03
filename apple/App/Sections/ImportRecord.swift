import ReadingEngine
import SwiftUI
import UniformTypeIdentifiers

/// **Import a reading record**, beside Export in Settings (BUILD.md
/// P29.14b): the system's file picker, then what the file would add, shown
/// and confirmed before anything is written (docs/engine.md, "Importing a
/// record"). No network: the file is read on the device.
struct ImportRecordRow: View {
    @Environment(Library.self) private var library
    @State private var picking = false
    @State private var pending: Pending?
    @State private var outcome: Outcome?

    /// A file read and checked, waiting for the reader's word.
    struct Pending: Identifiable {
        let id = UUID()
        let text: String
        let preview: RecordImport
    }

    /// What the last import did, or why it did nothing, in the interface's words.
    enum Outcome: Equatable {
        case done(String)
        case refused(String)
    }

    var body: some View {
        Button("Import a reading record") { choose() }
            .fileImporter(isPresented: $picking, allowedContentTypes: [.json, .plainText]) { result in
                switch result {
                case .success(let url): read(url)
                case .failure: break  // The reader closed the picker.
                }
            }
            .sheet(item: $pending) { pending in
                ImportPreviewSheet(
                    lines: summary(of: pending.preview), adds: !pending.preview.added.isEmpty,
                    onImport: { commit(pending) })
            }
        switch outcome {
        case .done(let words):
            Text(verbatim: words).foregroundStyle(Palette.textMuted)
        case .refused(let words):
            Text(verbatim: words).foregroundStyle(Palette.danger)
        case nil:
            EmptyView()
        }
    }

    private func choose() {
        outcome = nil
        #if DEBUG
            // UI tests read a record from a known file instead of the
            // system's picker, which runs outside the app (E14).
            if let path = UserDefaults.standard.string(forKey: "recordFile") {
                read(URL(fileURLWithPath: path))
                return
            }
        #endif
        picking = true
    }

    private func read(_ url: URL) {
        do {
            let text = try ReadingRecord.text(of: url)
            pending = Pending(text: text, preview: try library.previewImport(text))
        } catch let error as RecordImportError {
            outcome = .refused(Self.words(for: error))
        } catch {
            outcome = .refused(String(localized: "The file could not be opened, so nothing was imported."))
        }
    }

    private func commit(_ pending: Pending) {
        self.pending = nil
        do {
            let result = try library.importRecord(pending.text)
            outcome = .done(
                result.added.isEmpty
                    ? String(localized: "Everything in this file is already on this device.")
                    : String(localized: "Your record was imported."))
        } catch let error as RecordImportError {
            outcome = .refused(Self.words(for: error))
        } catch {
            outcome = .refused(String(localized: "Nothing was imported: \(String(describing: error))"))
        }
    }

    /// What the file would add, one fact a line.
    private func summary(of preview: RecordImport) -> [String] {
        guard !preview.added.isEmpty else {
            return [String(localized: "Everything in this file is already on this device.")]
        }
        var lines: [String] = []
        let titles = preview.plans.map { library.catalog?.plan($0.plan)?.title ?? $0.plan.rawValue }
        if !titles.isEmpty {
            lines.append(String(localized: "Plans to add: \(titles.formatted(.list(type: .and)))"))
        }
        lines.append(String(localized: "Marks to add: \(preview.marks)"))
        if preview.held > 0 {
            lines.append(String(localized: "Already on this device: \(preview.held)"))
        }
        if !preview.unknown.isEmpty {
            lines.append(
                String(
                    localized:
                        "Plans this version can't show: \(preview.unknown.count). They're kept in your record and go with your next export."
                ))
        }
        lines.append(String(localized: "Nothing on this device is changed or removed."))
        return lines
    }

    /// The interface's words for a refused file, keyed by its kind.
    static func words(for error: RecordImportError) -> String {
        switch error {
        case .tooLarge:
            String(localized: "This file is too large to be a reading record, so nothing was imported.")
        case .notARecord:
            String(localized: "This file isn't a Day by Word reading record, so nothing was imported.")
        case .newerVersion:
            String(
                localized:
                    "This record comes from a newer version of Day by Word. Update the app, then import it again.")
        case .malformedFile, .malformedEvent:
            String(localized: "Part of this file can't be read, so nothing was imported.")
        case .conflictingEvent:
            String(localized: "This record disagrees with the one on this device, so nothing was imported.")
        }
    }
}

/// What an import would add, shown before anything is written: Import
/// adds it, Cancel (or OK, when the file adds nothing) leaves the record
/// as it is.
private struct ImportPreviewSheet: View {
    let lines: [String]
    let adds: Bool
    let onImport: () -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    ForEach(lines, id: \.self) { line in
                        Text(verbatim: line).fixedSize(horizontal: false, vertical: true)
                    }
                }
                .listRowBackground(Palette.surface)
            }
            .scrollContentBackground(.hidden)
            .background(Palette.background)
            .navigationTitle("Import this record?")
            .navigationBarTitleDisplayMode(.inline)
            .tint(Palette.accent)
            .toolbar {
                if adds {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Cancel") { dismiss() }
                    }
                    ToolbarItem(placement: .confirmationAction) {
                        Button("Import") { onImport() }
                    }
                } else {
                    ToolbarItem(placement: .confirmationAction) {
                        Button("OK") { dismiss() }
                    }
                }
            }
        }
        .presentationDetents([.medium, .large])
    }
}
