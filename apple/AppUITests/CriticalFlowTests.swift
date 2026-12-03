import XCTest

/// The app's critical flows that other UI tests do not already walk
/// (BUILD.md P17.10): choosing a plan from the questions, starting toward a
/// finish date, Today's other ways to mark, the welcome back after a gap,
/// deleting everything, and sharing a week as a PDF. LaunchTests covers
/// launching, the sections, links, export, the streak and History.
final class CriticalFlowTests: XCTestCase {
    @MainActor
    private func launch(today: String, fresh: Bool = true) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-today", today] + (fresh ? ["-freshJournal", "YES"] : [])
        app.launch()
        XCTAssertTrue(app.navigationBars["Today"].waitForExistence(timeout: 10))
        return app
    }

    /// Scrolls until the element can be tapped (a Form or list builds rows as
    /// they come into view).
    @MainActor
    private func reveal(_ element: XCUIElement, in app: XCUIApplication, up: Bool = true) {
        var swipes = 0
        while !(element.exists && element.isHittable), swipes < 10 {
            if up { app.swipeUp() } else { app.swipeDown() }
            swipes += 1
        }
    }

    /// Starts Gospels at your pace from its page, as a reader does.
    @MainActor
    private func startGospels(_ app: XCUIApplication) throws {
        app.open(try XCTUnwrap(URL(string: "daybyword://plans/gospels-at-your-pace")))
        let start = app.buttons["Start this plan"]
        XCTAssertTrue(start.waitForExistence(timeout: 10))
        start.tap()
        let confirm = app.buttons["Start"]
        XCTAssertTrue(confirm.waitForExistence(timeout: 10))
        confirm.tap()
        app.tabBars.buttons["Today"].tap()
        XCTAssertTrue(app.buttons["Mark read"].waitForExistence(timeout: 10))
    }

    @MainActor
    func testChoosingAPlanFromTheQuestions() throws {
        let app = launch(today: "2027-03-01")
        app.tabBars.buttons["Plans"].tap()
        XCTAssertTrue(app.navigationBars["Plans"].waitForExistence(timeout: 10))
        let question = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "What do you hope to read?"))
            .firstMatch
        reveal(question, in: app)
        question.tap()
        let gospels = app.buttons["The Gospels"]
        XCTAssertTrue(gospels.waitForExistence(timeout: 5))
        gospels.tap()

        // A few plans, each with its reason, and the first opens its page.
        let suggestion = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "Gospels at your pace"))
            .firstMatch
        XCTAssertTrue(suggestion.waitForExistence(timeout: 5), app.debugDescription)
        reveal(suggestion, in: app)
        suggestion.tap()
        XCTAssertTrue(app.buttons["Start this plan"].waitForExistence(timeout: 10))
    }

    @MainActor
    func testStartingTowardAFinishDate() throws {
        let app = launch(today: "2027-03-01")
        app.open(try XCTUnwrap(URL(string: "daybyword://plans/gospels-at-your-pace")))
        let start = app.buttons["Start this plan"]
        XCTAssertTrue(start.waitForExistence(timeout: 10))
        start.tap()
        let finishDate = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Work toward a finish date"))
            .firstMatch
        reveal(finishDate, in: app)
        finishDate.tap()
        // The finish date and its load are shown before anything starts.
        let finishBy = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Finish by"))
            .firstMatch
        reveal(finishBy, in: app)
        XCTAssertTrue(finishBy.exists, app.debugDescription)
        app.buttons["Start"].tap()
        app.tabBars.buttons["Today"].tap()
        XCTAssertTrue(app.buttons["Mark read"].waitForExistence(timeout: 10))
        XCTAssertTrue(
            app.staticTexts["Matthew, chapters 1 to 3"].exists || app.otherElements["Matthew, chapters 1 to 3"].exists)
    }

    @MainActor
    func testTodaysOtherWaysToMark() throws {
        let app = launch(today: "2027-03-01")
        try startGospels(app)

        // Part read, then taken back.
        app.buttons["More"].tap()
        app.buttons["Mark part read"].tap()
        let undo = app.buttons["Undo"].firstMatch
        XCTAssertTrue(undo.waitForExistence(timeout: 10))
        undo.tap()
        XCTAssertTrue(app.buttons["Mark read"].waitForExistence(timeout: 10))

        // Skip, confirmed: the next reading becomes today's, not marked read.
        app.buttons["More"].tap()
        app.buttons["Skip this reading…"].tap()
        let skip = app.buttons["Skip this reading"]
        XCTAssertTrue(skip.waitForExistence(timeout: 5))
        skip.tap()
        let next = app.descendants(matching: .any).matching(
            NSPredicate(format: "label == %@", "Matthew, chapters 4 to 5")
        ).firstMatch
        XCTAssertTrue(next.waitForExistence(timeout: 10), app.debugDescription)

        // Log an earlier day: kept on the day it was read.
        app.buttons["More"].tap()
        app.buttons["Log an earlier day…"].tap()
        let log = app.buttons["Log"]
        XCTAssertTrue(log.waitForExistence(timeout: 5))
        log.tap()
        XCTAssertTrue(app.buttons["Undo"].firstMatch.waitForExistence(timeout: 10), app.debugDescription)
    }

    @MainActor
    func testWelcomeBackAfterAGap() throws {
        var app = launch(today: "2027-03-01")
        try startGospels(app)
        app.buttons["Mark read"].tap()
        XCTAssertTrue(app.buttons["Undo"].firstMatch.waitForExistence(timeout: 10))
        app.terminate()

        // Ten days later: welcomed back, offered choices, each previewed.
        app = launch(today: "2027-03-11", fresh: false)
        XCTAssertTrue(app.staticTexts["Welcome back. Here's where you left off."].waitForExistence(timeout: 10))
        let carryOn = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Continue from where I left off"))
            .firstMatch
        XCTAssertTrue(carryOn.exists, app.debugDescription)
        carryOn.tap()
        let confirm = app.buttons["Confirm"]
        XCTAssertTrue(confirm.waitForExistence(timeout: 10))
        confirm.tap()
        // History is not rewritten: the next unread reading is today's.
        XCTAssertTrue(app.buttons["Mark read"].waitForExistence(timeout: 10))
        let next = app.descendants(matching: .any).matching(
            NSPredicate(format: "label == %@", "Matthew, chapters 4 to 5")
        ).firstMatch
        XCTAssertTrue(next.exists, app.debugDescription)
    }

    /// A plan that has not begun (BUILD.md P29.1): History opens and says
    /// when it starts, with no day to mark on. The app once stopped here,
    /// on a date range that ended before it began.
    @MainActor
    func testHistoryOfAPlanNotYetBegun() throws {
        // Started on the 8th; then the app is opened with the date a week
        // earlier, as when a plan is set to start next week or a clock is
        // set back.
        var app = launch(today: "2027-03-08")
        try startGospels(app)
        app.terminate()
        app = launch(today: "2027-03-01", fresh: false)
        let starts = NSPredicate(format: "label BEGINSWITH %@", "This plan starts on")
        XCTAssertTrue(
            app.descendants(matching: .any).matching(starts).firstMatch.waitForExistence(timeout: 10),
            app.debugDescription)

        app.tabBars.buttons["Progress"].tap()
        let history = app.buttons["History"].firstMatch
        reveal(history, in: app)
        history.tap()
        XCTAssertTrue(app.navigationBars["History"].waitForExistence(timeout: 10))
        XCTAssertTrue(
            app.staticTexts.matching(starts).firstMatch.waitForExistence(timeout: 10), app.debugDescription)
        XCTAssertFalse(app.datePickers.firstMatch.exists)
        XCTAssertTrue(app.staticTexts["Reading 1"].exists, app.debugDescription)
    }

    @MainActor
    func testDeletingEverything() throws {
        let app = launch(today: "2027-03-01")
        try startGospels(app)
        app.navigationBars["Today"].buttons["Settings"].tap()
        XCTAssertTrue(app.navigationBars["Settings"].waitForExistence(timeout: 10))
        let delete = app.buttons["Delete everything on this device"]
        reveal(delete, in: app)
        delete.tap()
        let confirm = app.buttons["Delete everything"]
        XCTAssertTrue(confirm.waitForExistence(timeout: 5))
        confirm.tap()
        app.navigationBars["Settings"].buttons["Done"].tap()
        XCTAssertTrue(app.staticTexts["Your next reading will appear here."].waitForExistence(timeout: 10))
    }

    @MainActor
    func testAWeekSharesAsAPDF() throws {
        let app = launch(today: "2027-03-01")
        app.open(try XCTUnwrap(URL(string: "daybyword://plans/gospels-at-your-pace/week")))
        XCTAssertTrue(app.navigationBars["Week"].waitForExistence(timeout: 10))
        app.navigationBars["Week"].buttons["Share as PDF"].tap()
        XCTAssertTrue(app.otherElements["ActivityListView"].waitForExistence(timeout: 10), app.debugDescription)
    }

    /// Import (P29.14b): export, Delete everything, import, and Today is as
    /// it was; importing the same file again adds nothing. In a Debug build
    /// `-recordFile` stands in for the system's picker, which runs outside
    /// the app; the picker itself is checked by hand.
    @MainActor
    func testExportDeleteAndImportAgain() throws {
        let path = NSTemporaryDirectory() + "dbw-record-\(UUID().uuidString).json"
        let app = XCUIApplication()
        app.launchArguments = ["-today", "2027-03-01", "-freshJournal", "YES", "-recordFile", path]
        app.launch()
        XCTAssertTrue(app.navigationBars["Today"].waitForExistence(timeout: 10))
        try startGospels(app)
        app.buttons["Mark read"].tap()
        XCTAssertTrue(app.buttons["Undo"].waitForExistence(timeout: 10))

        app.navigationBars["Today"].buttons["Settings"].tap()
        XCTAssertTrue(app.navigationBars["Settings"].waitForExistence(timeout: 10))
        let export = app.buttons["Export my reading record"]
        reveal(export, in: app)
        export.tap()
        let sheet = app.otherElements["ActivityListView"]
        XCTAssertTrue(sheet.waitForExistence(timeout: 10), app.debugDescription)
        // Close the share sheet without sharing.
        let close = sheet.buttons["Close"]
        if close.exists {
            close.tap()
        } else {
            app.navigationBars["Settings"].coordinate(withNormalizedOffset: .zero).tap()
        }
        XCTAssertTrue(FileManager.default.fileExists(atPath: path))

        let delete = app.buttons["Delete everything on this device"]
        reveal(delete, in: app)
        delete.tap()
        let confirmDelete = app.buttons["Delete everything"]
        XCTAssertTrue(confirmDelete.waitForExistence(timeout: 5))
        confirmDelete.tap()

        let importButton = app.buttons["Import a reading record"]
        reveal(importButton, in: app)
        importButton.tap()
        let preview = app.navigationBars["Import this record?"]
        let confirmImport = preview.buttons["Import"]
        XCTAssertTrue(confirmImport.waitForExistence(timeout: 10), app.debugDescription)
        XCTAssertTrue(
            app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "Gospels at your pace")).firstMatch
                .exists, app.debugDescription)
        confirmImport.tap()
        XCTAssertTrue(app.staticTexts["Your record was imported."].waitForExistence(timeout: 10))

        importButton.tap()
        let ok = preview.buttons["OK"]
        XCTAssertTrue(ok.waitForExistence(timeout: 10), app.debugDescription)
        XCTAssertFalse(preview.buttons["Import"].exists)
        XCTAssertTrue(app.staticTexts["Everything in this file is already on this device."].exists)
        ok.tap()

        app.navigationBars["Settings"].buttons["Done"].tap()
        // Today is as it was: the first reading marked, with its Undo.
        XCTAssertTrue(app.buttons["Undo"].waitForExistence(timeout: 10), app.debugDescription)
        try? FileManager.default.removeItem(atPath: path)
    }

    /// Change schedule (P29.15b): from a plan's History, Saturday added to
    /// the reading days, previewed, applied, and listed among its changes.
    @MainActor
    func testChangingTheSchedule() throws {
        let app = launch(today: "2027-03-01")
        try startGospels(app)
        app.tabBars.buttons["Progress"].tap()
        let history = app.buttons["History"].firstMatch
        reveal(history, in: app)
        history.tap()
        XCTAssertTrue(app.navigationBars["History"].waitForExistence(timeout: 10))
        let change = app.buttons["Change schedule…"]
        reveal(change, in: app)
        change.tap()
        XCTAssertTrue(app.navigationBars["Change schedule"].waitForExistence(timeout: 10))
        let apply = app.navigationBars["Change schedule"].buttons["Apply"]
        XCTAssertFalse(apply.isEnabled)

        let saturday = app.switches["Saturday"]
        reveal(saturday, in: app)
        saturday.switches.firstMatch.tap()
        let withChange = app.staticTexts["With this change"]
        reveal(withChange, in: app)
        XCTAssertTrue(withChange.waitForExistence(timeout: 5), app.debugDescription)
        XCTAssertTrue(apply.isEnabled)
        apply.tap()

        XCTAssertTrue(app.navigationBars["History"].waitForExistence(timeout: 10))
        let changed = NSPredicate(format: "label BEGINSWITH %@", "Changed the reading days from")
        let line = app.staticTexts.matching(changed).firstMatch
        reveal(line, in: app)
        XCTAssertTrue(line.waitForExistence(timeout: 10), app.debugDescription)
    }
}
