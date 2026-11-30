import Foundation
import Observation
import ReadingEngine
import UserNotifications

/// Keeps the device's pending reminders the ones the engine gives (BUILD.md
/// P8.8, docs/product.md "Reminders and notifications"): asked again after
/// every change to the journal, every change to a setting, whenever the app
/// becomes active, and when the time zone or the clock changes. iOS keeps at
/// most 64 pending requests, so the engine is asked for 60, and they are
/// refilled each time.
@MainActor
@Observable
final class ReminderScheduler {
    static let categoryIdentifier = ReminderRequests.categoryIdentifier
    static let prefix = ReminderRequests.prefix

    enum Action {
        static let markRead = "markRead"
        static let snooze = "snooze"
        static let open = "open"
    }

    /// The reminders' category: Mark read, Snooze, and Open, and the words
    /// shown when the device hides notification previews.
    static var category: UNNotificationCategory {
        UNNotificationCategory(
            identifier: categoryIdentifier,
            actions: [
                UNNotificationAction(identifier: Action.markRead, title: String(localized: "Mark read")),
                UNNotificationAction(identifier: Action.snooze, title: String(localized: "Snooze for an hour")),
                UNNotificationAction(identifier: Action.open, title: String(localized: "Open"), options: .foreground),
            ],
            intentIdentifiers: [],
            hiddenPreviewsBodyPlaceholder: String(localized: "A reading in your plan"))
    }

    /// Whether notifications are allowed for Day by Word, as last asked.
    private(set) var authorization: UNAuthorizationStatus = .notDetermined

    private let library: Library
    private let defaults: UserDefaults
    private var running: Task<Void, Never>?
    private var again = false

    init(library: Library, defaults: UserDefaults = .standard) {
        self.library = library
        self.defaults = defaults
    }

    // MARK: Scheduling

    /// The notification requests for the reminders the engine gives now.
    func requests(now: LocalDateTime) -> [UNNotificationRequest] {
        guard let journal = library.journal else { return [] }
        return ReminderRequests.make(
            journal: journal, plan: { library.plan(of: $0) }, formatter: library.formatter, now: now,
            defaults: defaults)
    }

    /// "Gospels at your pace: Mark 4:1–20.", or "Gospels at your pace." when
    /// the reader keeps passages off the Lock Screen.
    func text(plan: Plan, slot: Slot?, showsReading: Bool) -> String {
        ReminderRequests.text(plan: plan, slot: slot, showsReading: showsReading, formatter: library.formatter)
    }

    /// Asks for the reminders again, once any run already going has finished.
    func setNeedsReschedule() {
        if running != nil {
            again = true
            return
        }
        running = Task {
            repeat {
                again = false
                await reschedule()
            } while again
            running = nil
        }
    }

    /// Replaces the pending reminders with the engine's, and takes away
    /// delivered ones whose reading is no longer to read. The settings they
    /// are made from go to the App Group too, so a mark from a widget can
    /// ask again without the app (P29.3).
    func reschedule() async {
        pruneSnoozes()
        ReminderPreferences.share(from: defaults)
        authorization = await ReminderRequests.replace(
            with: requests(now: library.localNow), journal: library.journal)
    }

    /// Asks the reader to allow notifications, when they have just chosen a
    /// reminder; never at launch (docs/product.md).
    func askForPermission() async -> Bool {
        let center = UNUserNotificationCenter.current()
        let granted = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
        authorization = await center.notificationSettings().authorizationStatus
        setNeedsReschedule()
        return granted
    }

    /// Snoozes that have passed are forgotten.
    private func pruneSnoozes() {
        let now = library.localNow
        let kept = ReminderPreferences.storedSnoozes(defaults).filter { stored in
            guard let date = try? CivilDate(stored.date), let time = WallTime(stored.time) else { return false }
            return LocalDateTime(date: date, time: time) > now
        }
        ReminderPreferences.store(kept, defaults)
    }

    // MARK: Actions

    /// Whether the reading a reminder named is still unread in an enrollment
    /// that has not ended.
    func isStillToRead(_ payload: ReminderPayload) -> Bool {
        guard let (enrollment, slot) = find(payload) else { return false }
        return enrollment.state(of: slot) == .unread
    }

    /// Mark read, from a reminder: the reading it named, read today, if it is
    /// still unread. Returns whether anything was recorded.
    @discardableResult
    func markRead(_ payload: ReminderPayload) -> Bool {
        guard let (enrollment, slot) = find(payload), enrollment.state(of: slot) == .unread else { return false }
        let mark = JournalEvent.Marked(
            .completed, assignment: slot.assignment, date: library.today, appointed: slot.appointed)
        return (try? library.record(.marked(mark), enrollment: enrollment.id)) != nil
    }

    /// Snooze: the reminder again in an hour, while its reading is still to
    /// read today.
    func snooze(_ payload: ReminderPayload) {
        guard let (enrollment, _) = find(payload),
            let at = try? LocalDateTime(
                library.now.addingTimeInterval(ReminderPreferences.snooze), in: library.timeZone)
        else { return }
        var stored = ReminderPreferences.storedSnoozes(defaults)
        stored.append(
            .init(enrollment: enrollment.id.description, date: at.date.description, time: at.time.description))
        ReminderPreferences.store(stored, defaults)
        setNeedsReschedule()
    }

    private func find(_ payload: ReminderPayload) -> (Enrollment, Slot)? {
        ReminderRequests.find(payload, in: library.journal)
    }
}
