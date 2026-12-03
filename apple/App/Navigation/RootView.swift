import SwiftUI

/// The app's shell: Today, Plans, and Progress as tabs, each with its own
/// navigation stack, and Settings from a toolbar button on each tab's root
/// (docs/product.md, Navigation).
struct RootView: View {
    @State private var navigation = AppNavigation()
    @Environment(Library.self) private var library
    @Environment(ReminderScheduler.self) private var reminders
    @Environment(PendingRoute.self) private var routes
    @Environment(\.scenePhase) private var scenePhase
    @SceneStorage("navigation") private var savedNavigation = Data()
    @State private var restored = false
    @AppStorage(Appearance.storageKey) private var appearance = Appearance.automatic
    @AppStorage(ReferenceSize.storageKey) private var referenceSize = ReferenceSize.standard

    var body: some View {
        @Bindable var navigation = navigation
        TabView(selection: $navigation.selectedTab) {
            Tab("Today", systemImage: "sun.horizon", value: AppTab.today) {
                SectionStack(path: $navigation.todayPath) { TodayView() }
            }
            Tab("Plans", systemImage: "books.vertical", value: AppTab.plans) {
                SectionStack(path: $navigation.plansPath) { PlansView() }
            }
            Tab("Progress", systemImage: "calendar", value: AppTab.progress) {
                SectionStack(path: $navigation.progressPath) { ProgressSectionView() }
            }
        }
        // On iPad the tabs can open into a sidebar; an iPhone keeps the
        // tab bar (P12.6).
        .tabViewStyle(.sidebarAdaptable)
        .tint(Palette.accent)
        .sheet(isPresented: $navigation.showingSettings) {
            SettingsView()
                .preferredColorScheme(appearance.colorScheme)
                .environment(library)
                .environment(reminders)
                .environment(navigation)
        }
        .environment(\.referenceScale, referenceSize.scale)
        .preferredColorScheme(appearance.colorScheme)
        .environment(navigation)
        .environment(library)
        .onChange(of: scenePhase) { _, phase in
            // Today, and the reminders, are worked out again whenever the
            // app comes back (E7, P8.8).
            if phase == .active {
                // The widget may have marked a reading meanwhile (P8.9).
                library.reloadJournal()
                library.refreshToday()
                reminders.setNeedsReschedule()
            }
        }
        .onChange(of: routes.route) { _, route in
            // A reminder's Open (P8.8).
            guard let route else { return }
            navigation.open(route)
            routes.route = nil
        }
        .onAppear {
            guard !restored else { return }
            restored = true
            #if DEBUG
                // A test that starts from an empty record starts from Today
                // too, whatever an earlier run left open (E14).
                let fresh = UserDefaults.standard.bool(forKey: "freshJournal")
            #else
                let fresh = false
            #endif
            if !fresh { navigation.restore(from: savedNavigation) }
            if let route = routes.route {
                navigation.open(route)
                routes.route = nil
            }
        }
        .onChange(of: navigation.saved) {
            savedNavigation = navigation.encoded
        }
        .onOpenURL { url in
            navigation.open(url)
        }
    }
}

/// One section's navigation stack, with the Settings button on its root.
private struct SectionStack<Root: View>: View {
    @Binding var path: [Destination]
    @ViewBuilder let root: Root
    @Environment(AppNavigation.self) private var navigation

    var body: some View {
        NavigationStack(path: $path) {
            root
                .toolbar {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button("Settings", systemImage: "gearshape") {
                            navigation.showingSettings = true
                        }
                    }
                }
                .navigationDestination(for: Destination.self) { destination in
                    switch destination {
                    case .plan(let id): PlanView(id: id)
                    case .planWeek(let id, let start): PlanWeekView(id: id, start: start)
                    case .history(let enrollment): PlanHistoryView(enrollmentID: enrollment)
                    }
                }
        }
    }
}
