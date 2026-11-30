import Foundation
import ReadingData
import ReadingEngine
import UserNotifications

/// The reader's reminder settings on this device (docs/engine.md,
/// "Reminders"; E44): whether a reminder names the reading, quiet hours, the
/// most a day, and snoozes. Each plan's reminder time is in the journal.
enum ReminderPreferences {
    /// Whether a reminder names the reading or only the plan; on by default.
    static let showReadingKey = "reminderShowsReading"
    static let quietHoursKey = "quietHours"
    /// Quiet hours' ends, as minutes after midnight.
    static let quietFromKey = "quietFrom"
    static let quietUntilKey = "quietUntil"
    /// The most reminders on one date; 0 for no limit.
    static let mostADayKey = "remindersADay"
    static let snoozesKey = "snoozes"
    /// How long Snooze waits.
    static let snooze: TimeInterval = 3600

    static let defaultQuietFrom = 22 * 60
    static let defaultQuietUntil = 7 * 60

    /// A snooze as it is kept in user defaults.
    struct StoredSnooze: Codable, Equatable {
        var enrollment: String
        var date: String
        var time: String
    }

    static func settings(_ defaults: UserDefaults = .standard) -> ReminderSettings {
        var settings = ReminderSettings()
        if defaults.bool(forKey: quietHoursKey) {
            let from = minutes(defaults, quietFromKey, defaultQuietFrom)
            let until = minutes(defaults, quietUntilKey, defaultQuietUntil)
            if let from = WallTime(hour: from / 60, minute: from % 60),
                let until = WallTime(hour: until / 60, minute: until % 60)
            {
                settings.quietHours = .init(from: from, until: until)
            }
        }
        let most = defaults.integer(forKey: mostADayKey)
        settings.mostADay = most > 0 ? most : nil
        settings.snoozes = storedSnoozes(defaults).compactMap { stored in
            guard let enrollment = EventID(stored.enrollment), let date = try? CivilDate(stored.date),
                let time = WallTime(stored.time)
            else { return nil }
            return .init(enrollment: enrollment, at: LocalDateTime(date: date, time: time))
        }
        return settings
    }

    static func showsReading(_ defaults: UserDefaults = .standard) -> Bool {
        defaults.object(forKey: showReadingKey) as? Bool ?? true
    }

    static func storedSnoozes(_ defaults: UserDefaults = .standard) -> [StoredSnooze] {
        guard let data = defaults.data(forKey: snoozesKey) else { return [] }
        return (try? JSONDecoder().decode([StoredSnooze].self, from: data)) ?? []
    }

    static func store(_ snoozes: [StoredSnooze], _ defaults: UserDefaults = .standard) {
        defaults.set(try? JSONEncoder().encode(snoozes), forKey: snoozesKey)
    }

    private static func minutes(_ defaults: UserDefaults, _ key: String, _ fallback: Int) -> Int {
        let value = defaults.object(forKey: key) as? Int ?? fallback
        return (0..<(24 * 60)).contains(value) ? value : fallback
    }
}

/// What a reminder is about, carried in its notification so its actions can
/// find the reading again.
struct ReminderPayload: Sendable, Equatable {
    let enrollment: String
    let assignment: Int
    let appointed: String?

    init(enrollment: String, assignment: Int, appointed: String?) {
        self.enrollment = enrollment
        self.assignment = assignment
        self.appointed = appointed
    }

    init?(_ userInfo: [AnyHashable: Any]) {
        guard let enrollment = userInfo["enrollment"] as? String, let assignment = userInfo["assignment"] as? Int
        else { return nil }
        self.init(enrollment: enrollment, assignment: assignment, appointed: userInfo["appointed"] as? String)
    }

    var userInfo: [String: Any] {
        var info: [String: Any] = ["enrollment": enrollment, "assignment": assignment]
        if let appointed { info["appointed"] = appointed }
        return info
    }
}

extension ReminderPreferences {
    /// Set in the App Group once the app has copied its settings there.
    static let sharedKey = "reminderSettingsShared"

    /// The settings the reminders are made from, copied to the App Group
    /// each time the app makes them, as "Name the reading" already was
    /// (BUILD.md P29.3): a mark from a widget asks the engine for the
    /// reminders again, outside the app, and needs the same quiet hours,
    /// the same most a day and the same snoozes.
    static func share(from defaults: UserDefaults, to shared: UserDefaults = SharedJournal.defaults) {
        for key in [showReadingKey, quietHoursKey, quietFromKey, quietUntilKey, mostADayKey, snoozesKey] {
            if let value = defaults.object(forKey: key) {
                shared.set(value, forKey: key)
            } else {
                shared.removeObject(forKey: key)
            }
        }
        shared.set(true, forKey: sharedKey)
    }

    /// Whether the app has shared its settings yet. Until it has, nothing
    /// outside the app makes reminders: it would not know the quiet hours.
    static func areShared(in shared: UserDefaults = SharedJournal.defaults) -> Bool {
        shared.bool(forKey: sharedKey)
    }
}

/// The reminders as notification requests (docs/engine.md, "Reminders";
/// BUILD.md P8.8), made the same way in the app and, after a mark from a
/// widget, in the widget extension (P29.3). The engine decides which
/// reminders there are; this puts each into words and hands them to iOS.
@MainActor
enum ReminderRequests {
    static let categoryIdentifier = "reading"
    static let prefix = "reminder."

    /// The notification requests for the reminders the engine gives now.
    static func make(
        journal: Journal, plan: (Enrollment) -> Plan?, formatter: ReferenceFormatter?, now: LocalDateTime,
        defaults: UserDefaults
    ) -> [UNNotificationRequest] {
        let settings = ReminderPreferences.settings(defaults)
        let showsReading = ReminderPreferences.showsReading(defaults)
        return journal.reminders(now: now, settings: settings).compactMap { reminder in
            guard let enrollment = journal.enrollments.first(where: { $0.id == reminder.enrollment }),
                let plan = plan(enrollment)
            else { return nil }
            let content = UNMutableNotificationContent()
            content.body = text(plan: plan, slot: reminder.slot, showsReading: showsReading, formatter: formatter)
            content.threadIdentifier = enrollment.id.description
            content.categoryIdentifier = categoryIdentifier
            content.sound = .default
            if let slot = reminder.slot {
                content.userInfo =
                    ReminderPayload(
                        enrollment: enrollment.id.description, assignment: slot.assignment,
                        appointed: slot.appointed?.description
                    ).userInfo
            }
            let identifier =
                "\(prefix)\(enrollment.id).\(reminder.at.date)T\(reminder.at.time)"
                + (reminder.isSnooze ? ".snooze" : "")
            return UNNotificationRequest(
                identifier: identifier, content: content,
                trigger: UNCalendarNotificationTrigger(dateMatching: reminder.at.components, repeats: false))
        }
    }

    /// "Gospels at your pace: Mark 4:1–20.", or "Gospels at your pace." when
    /// the reader keeps passages off the Lock Screen. Never a missed day, a
    /// count, or the streak (docs/engine.md, "Reminders", rule 7).
    static func text(plan: Plan, slot: Slot?, showsReading: Bool, formatter: ReferenceFormatter?) -> String {
        guard showsReading, let slot, let formatter,
            let reading = plan.assignments.first(where: { $0.id == slot.assignment })?.reading
        else { return String(localized: "\(plan.title).") }
        return String(localized: "\(plan.title): \(formatter.string(for: reading)).")
    }

    /// Replaces the pending reminders with `wanted`, where notifications
    /// are allowed, and takes away delivered ones whose reading is no
    /// longer to read. Returns whether notifications are allowed, as iOS
    /// says now.
    @discardableResult
    static func replace(
        with wanted: [UNNotificationRequest], journal: Journal?,
        in center: UNUserNotificationCenter = .current()
    ) async -> UNAuthorizationStatus {
        let authorization = await center.notificationSettings().authorizationStatus
        let pending = await center.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix(prefix) }
        center.removePendingNotificationRequests(withIdentifiers: pending)
        if authorization == .authorized || authorization == .provisional || authorization == .ephemeral {
            for request in wanted { try? await center.add(request) }
        }
        let delivered = await center.deliveredNotifications()
        let stale = delivered.filter { notification in
            guard let payload = ReminderPayload(notification.request.content.userInfo) else { return false }
            return !isStillToRead(payload, in: journal)
        }
        center.removeDeliveredNotifications(withIdentifiers: stale.map(\.request.identifier))
        return authorization
    }

    /// The enrollment and reading a reminder named, if the plan is still
    /// followed.
    static func find(_ payload: ReminderPayload, in journal: Journal?) -> (Enrollment, Slot)? {
        guard let id = EventID(payload.enrollment),
            let enrollment = journal?.enrollments.first(where: { $0.id == id }), enrollment.ended == nil
        else { return nil }
        var appointed: CivilDate?
        if let text = payload.appointed {
            guard let date = try? CivilDate(text) else { return nil }
            appointed = date
        }
        return (enrollment, Slot(assignment: payload.assignment, appointed: appointed))
    }

    /// Whether the reading a reminder named is still unread in a plan that
    /// has not ended.
    static func isStillToRead(_ payload: ReminderPayload, in journal: Journal?) -> Bool {
        guard let (enrollment, slot) = find(payload, in: journal) else { return false }
        return enrollment.state(of: slot) == .unread
    }

    /// Asks the engine for the reminders again from outside the app, after
    /// a mark from a widget (BUILD.md P29.3): every pending reminder names
    /// its plan's next unread reading, so after a mark each one is out of
    /// date, and today's should not arrive at all. Does nothing until the
    /// app has shared its settings (`ReminderPreferences.share`); the app
    /// itself asks again whenever it comes forward.
    static func refresh(
        journal: Journal, catalog: Catalog, now: Date, zone: TimeZone = .current,
        shared: UserDefaults = SharedJournal.defaults
    ) async {
        guard ReminderPreferences.areShared(in: shared), let local = try? LocalDateTime(now, in: zone) else { return }
        let convention = NamingConvention(rawValue: shared.string(forKey: "bookNames") ?? "") ?? .common
        let formatter = ReferenceFormatter(
            registry: catalog.registry, versification: catalog.versification, convention: convention)
        let wanted = make(
            journal: journal, plan: { catalog.plan($0.plan.id) }, formatter: formatter, now: local, defaults: shared)
        await replace(with: wanted, journal: journal)
    }
}
