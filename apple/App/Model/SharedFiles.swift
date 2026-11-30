import Foundation

/// The files the app writes for the reader to share (the reading record, a
/// week's PDF, a plan's calendar file), all in one folder of the app's
/// temporary directory, so that each is removed when its share sheet closes
/// and Delete everything removes any left behind (BUILD.md P29.10).
enum SharedFiles {
    /// The folder, inside the app's own temporary directory.
    static var folder: URL {
        FileManager.default.temporaryDirectory.appending(path: "Shared", directoryHint: .isDirectory)
    }

    /// The address for a file named `name`, with the folder made if needed.
    static func url(named name: String) throws -> URL {
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder.appending(path: name)
    }

    /// The files in the folder now.
    static var present: [URL] {
        (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
    }

    /// Removes the folder and everything in it.
    static func removeAll() {
        try? FileManager.default.removeItem(at: folder)
    }
}
