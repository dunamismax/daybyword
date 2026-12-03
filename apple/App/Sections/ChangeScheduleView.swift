import ReadingData
import ReadingEngine
import SwiftUI

/// **Change schedule** on a plan's History (BUILD.md P29.15b; docs/engine.md,
/// "Changing an enrollment"): the reading days, the schedule where the plan
/// permits more than one, the finish date and its limit, and the start date
/// while the plan has not begun. The engine's answer with the change is
/// shown beside its answer without, and nothing is recorded until the
/// reader applies it. One `changed` event, from today; history is untouched.
struct ChangeScheduleView: View {
    let enrollmentID: EventID

    @Environment(Library.self) private var library
    @Environment(\.dismiss) private var dismiss

    @State private var start = Date.now
    @State private var behavior = Plan.Behavior.pace
    @State private var readingDays: Set<Int> = []
    @State private var finish = Date.now
    @State private var limit = 2
    @State private var prepared = false
    @State private var failure: String?

    var body: some View {
        NavigationStack {
            Group {
                if let journal = library.journal,
                    let enrollment = journal.enrollments.first(where: { $0.id == enrollmentID }),
                    let plan = library.plan(of: enrollment)
                {
                    form(journal: journal, enrollment: enrollment, plan: plan)
                        .onAppear { prepare(enrollment) }
                } else {
                    StateMessage(kind: .empty(title: String(localized: "This plan isn't in your record."), message: ""))
                }
            }
            .background(Palette.background)
            .navigationTitle("Change schedule")
            .navigationBarTitleDisplayMode(.inline)
            .tint(Palette.accent)
        }
    }

    // MARK: - The change

    private var today: CivilDate { library.today }

    private func civil(_ date: Date) -> CivilDate { (try? CivilDate(date, in: .current)) ?? today }

    /// Whether the plan has not begun, so its start may still move.
    private func notBegun(_ enrollment: Enrollment) -> Bool { enrollment.start > today }

    /// The `changed` event the reader's choices make: only what differs
    /// from the plan's arrangement today, so an unchanged field is not
    /// recorded. Nil when nothing would change.
    private func change(_ enrollment: Enrollment, plan: Plan) -> JournalEvent.Changed? {
        let now = enrollment.arrangement(on: today)
        let isCalendar = plan.schedule == .dayOfMonth
        let days = readingDays.sorted()
        let newStart: CivilDate? =
            !isCalendar && notBegun(enrollment) && civil(start) != enrollment.start ? civil(start) : nil
        let newDays = days != now.readingDays ? days : nil
        let newBehavior = behavior != now.behavior ? behavior : nil
        var newFinish: CivilDate?
        var newLimit: Int?
        if behavior == .finishDate {
            if civil(finish) != enrollment.today(today).schedule?.finish || newBehavior != nil {
                newFinish = civil(finish)
            }
            if limit != now.limit || newBehavior != nil { newLimit = limit }
        }
        guard newStart != nil || newDays != nil || newBehavior != nil || newFinish != nil || newLimit != nil
        else { return nil }
        return enrollment.change(
            from: today, start: newStart, readingDays: newDays, behavior: newBehavior, finish: newFinish,
            limit: newLimit)
    }

    /// The plan as it would stand with the change, from the engine.
    private func after(_ journal: Journal, _ changed: JournalEvent.Changed) -> (Enrollment, inert: Bool)? {
        guard let candidate = journal.previewing(.changed(changed), in: enrollmentID),
            let enrollment = candidate.enrollments.first(where: { $0.id == enrollmentID }),
            let last = candidate.events.last
        else { return nil }
        return (enrollment, candidate.inert.contains { $0.event == last.id })
    }

    // MARK: - The form

    private func form(journal: Journal, enrollment: Enrollment, plan: Plan) -> some View {
        let isCalendar = plan.schedule == .dayOfMonth
        let changed = readingDays.isEmpty ? nil : change(enrollment, plan: plan)
        let preview = changed.flatMap { after(journal, $0) }
        let schedule = preview?.0.today(today).schedule
        let fits = behavior != .finishDate || (schedule.map { $0.most <= limit } ?? false)
        let canApply = changed != nil && preview?.inert == false && fits
        return Form {
            Section {
                Text(verbatim: plan.title)
                    .typeStyle(TypeScale.body)
                    .fontWeight(.semibold)
                    .foregroundStyle(Palette.text)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityAddTraits(.isHeader)
            } footer: {
                Text("A change applies from today. Your readings and marks so far stay as they are.")
                    .sectionNote()
            }
            .listRowBackground(Palette.surface)

            if !isCalendar, notBegun(enrollment) {
                Section {
                    DatePicker(
                        "Start on", selection: $start, in: today.start(in: .current)...,
                        displayedComponents: .date)
                } header: {
                    Text("When").sectionNote()
                }
                .listRowBackground(Palette.surface)
            }

            if !isCalendar, plan.behaviors.count > 1 {
                Section {
                    Picker("Schedule", selection: $behavior) {
                        ForEach(plan.behaviors, id: \.self) { Text(verbatim: $0.name).tag($0) }
                    }
                    .pickerStyle(.inline)
                    .labelsHidden()
                } header: {
                    Text("Schedule").sectionNote()
                } footer: {
                    Text(verbatim: behavior.about).sectionNote()
                }
                .listRowBackground(Palette.surface)
            }

            if behavior == .finishDate {
                finishSection(schedule: schedule)
            }

            Section {
                ForEach(1...7, id: \.self) { day in
                    Toggle(
                        PlanPresentation.weekdayName(day),
                        isOn: Binding(
                            get: { readingDays.contains(day) },
                            set: { on in if on { readingDays.insert(day) } else { readingDays.remove(day) } }))
                }
            } header: {
                Text("Reading days").sectionNote()
            } footer: {
                Group {
                    if readingDays.isEmpty {
                        Text("Choose at least one day.").foregroundStyle(Palette.danger)
                    } else if isCalendar {
                        Text("Each date still has its reading. Your reading days decide reminders and nothing else.")
                    } else {
                        Text("Other days are rest days.")
                    }
                }
                .sectionNote()
            }
            .listRowBackground(Palette.surface)

            Section {
                LabeledContent("Now", value: Self.outlook(enrollment, on: today))
                if let preview, !preview.inert {
                    LabeledContent("With this change", value: Self.outlook(preview.0, on: today))
                } else if changed == nil {
                    Text("Nothing is changed yet.").foregroundStyle(Palette.textMuted)
                }
                if let failure {
                    Text(verbatim: failure).foregroundStyle(Palette.danger)
                }
            } header: {
                Text("Before you apply it").sectionNote()
            }
            .listRowBackground(Palette.surface)
        }
        .scrollContentBackground(.hidden)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button("Cancel") { dismiss() }
            }
            ToolbarItem(placement: .confirmationAction) {
                Button("Apply") {
                    if let changed { apply(changed) }
                }
                .disabled(!canApply)
            }
        }
    }

    private func finishSection(schedule: Today.Schedule?) -> some View {
        Section {
            DatePicker("Finish by", selection: $finish, in: today.start(in: .current)..., displayedComponents: .date)
            Stepper(value: $limit, in: 1...10) {
                Text(limit == 1 ? "At most 1 reading a day" : "At most \(limit) readings a day")
            }
            if let schedule {
                if let later = schedule.finishWithinLimit, schedule.most > limit {
                    Text(
                        "To finish by \(PlanPresentation.dayText(civil(finish))) you'd read up to \(schedule.most) readings a day. At \(limit) a day you'd finish on \(PlanPresentation.dayText(later))."
                    )
                    Button("Finish on \(PlanPresentation.dayText(later)) instead") {
                        finish = later.start(in: .current)
                    }
                } else {
                    Text(
                        schedule.least != schedule.most
                            ? "\(schedule.least) to \(schedule.most) readings a day, on \(schedule.scheduledDays) reading days."
                            : schedule.most == 1
                                ? "1 reading a day, on \(schedule.scheduledDays) reading days."
                                : "\(schedule.most) readings a day, on \(schedule.scheduledDays) reading days."
                    )
                }
            }
        } header: {
            Text("Finish date").sectionNote()
        }
        .listRowBackground(Palette.surface)
    }

    /// Where the plan is heading, in a few words: its finish, or the next
    /// reading's day for a calendar plan.
    static func outlook(_ enrollment: Enrollment, on date: CivilDate) -> String {
        let today = enrollment.today(date)
        if let schedule = today.schedule {
            return String(localized: "Finish by \(PlanPresentation.dayText(schedule.finish))")
        }
        if let finish = today.projection?.plan {
            return String(localized: "Finish about \(PlanPresentation.dayText(finish))")
        }
        if today.status == .finished { return String(localized: "Finished") }
        let days = enrollment.arrangement(on: date).readingDays.map { PlanPresentation.weekdayName($0) }
        return days.formatted(.list(type: .and))
    }

    // MARK: - Acting

    private func prepare(_ enrollment: Enrollment) {
        guard !prepared else { return }
        prepared = true
        let now = enrollment.arrangement(on: today)
        start = enrollment.start.start(in: .current)
        behavior = now.behavior
        readingDays = Set(now.readingDays)
        limit = now.limit ?? 2
        let unread = enrollment.plan.assignments.count { enrollment.state(of: Slot(assignment: $0.id)) == .unread }
        let fallback = enrollment.readingDay(max(unread, 1), from: max(today, enrollment.start)) ?? today
        finish = (enrollment.today(today).schedule?.finish ?? fallback).start(in: .current)
    }

    private func apply(_ changed: JournalEvent.Changed) {
        do {
            try library.record(.changed(changed), enrollment: enrollmentID)
            dismiss()
        } catch {
            failure = String(localized: "That wasn't saved: \(String(describing: error))")
        }
    }
}
