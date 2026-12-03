// The reader's journal in this browser (BUILD.md P8.10c; docs/decisions.md
// E52). Every event the reader makes is kept here, in IndexedDB, and
// nowhere else. To show Today or to make a new event, this script sends the
// journal to daybyword.com's compute endpoints, which answer with the domain
// module and keep nothing; it never works out a reading rule itself. The
// words it shows come from the page's data attributes, never from here.

const database = "day-by-word";
const store = "events";

/** Marks made offline, waiting to be sent (P8.11, E53). */
const pendingStore = "pending";

/** Opens the journal's database, creating its stores the first time. */
function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: "id" });
      if (!db.objectStoreNames.contains(pendingStore)) {
        db.createObjectStore(pendingStore, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Runs `work` in a transaction on a store (the events, unless named) and resolves when it commits. */
async function transact(mode, work, name = store) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(name, mode);
    const result = work(transaction.objectStore(name));
    transaction.oncomplete = () => {
      db.close();
      resolve(result.result ?? result);
    };
    transaction.onerror = () => reject(transaction.error);
  });
}

/** Every event, in id order (journal order). */
async function events() {
  const all = await transact("readonly", (events) => events.getAll());
  return all.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Adds events; one already kept, by id, is left as it is. */
function keep(added) {
  return transact("readwrite", (events) => {
    for (const event of added) events.put(event);
    return {};
  });
}

/** The reader's own date, `YYYY-MM-DD`, resolved here once (E7); `?today=` pins it for tests (E14). */
function today() {
  const pinned = new URLSearchParams(location.search).get("today");
  if (pinned && /^\d{4}-\d{2}-\d{2}$/.test(pinned)) return pinned;
  const now = new Date();
  const two = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** Posts JSON to a compute endpoint and returns its JSON answer. */
async function post(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    // The status goes with the error: a mark kept offline that the server
    // refuses is told apart from one it could not be asked about.
    const error = new Error(`${path} answered ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

// MARK: Arriving without a jolt (P29.11)

const root = document.documentElement;

/** Whether theme.js found, before the page painted, that this browser holds a record. */
const holdsRecord = () => root.dataset.record !== undefined;

/** The mark was stale (the record is gone): the empty state shows again. */
function forgetRecord() {
  delete root.dataset.record;
  try {
    localStorage.removeItem("dbw.today-ahead");
  } catch {
    // Nothing kept there.
  }
}

/**
 * Says what an action did in the page's one status line, which a screen
 * reader announces; the views themselves are replaced after each action and
 * are not live regions, so the whole card is not read out again.
 */
function say(sentence) {
  const status = document.querySelector("[data-said]");
  if (!status || !sentence) return;
  status.textContent = "";
  requestAnimationFrame(() => {
    status.textContent = sentence;
  });
}

/** Asks for the events an action makes, and keeps them. */
async function act(action) {
  const answer = await post("/api/v1/events", {
    events: await events(),
    today: today(),
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    action,
  });
  await keep(answer.events);
  if (action.kind === "enroll") keepStorage();
  // This browser now holds a record: Today and Progress show their loading
  // words, not the empty state, until Today's cards are kept (theme.js).
  try {
    if (!localStorage.getItem("dbw.today-ahead")) localStorage.setItem("dbw.today-ahead", "{}");
  } catch {
    // Without storage the empty state may show for a moment.
  }
  // The last thing done in this tab, so Today can offer to take it back
  // (the app's Undo banner); it lasts only as long as the tab.
  try {
    sessionStorage.setItem("dbw.last-action", answer.events.at(-1)?.id ?? "");
  } catch {
    // Without session storage, Undo is offered for today's marks only.
  }
}

/**
 * Asks the browser to keep this site's storage, so a record is not cleared
 * after a time without a visit (docs/decisions.md E66): only where the
 * browser answers without asking the reader. Firefox would show a prompt,
 * which reports as "prompt", so it is not asked; Safari has no such
 * permission to query and decides by itself, without a prompt.
 */
async function keepStorage() {
  if (!navigator.storage?.persist) return;
  try {
    if (await navigator.storage.persisted()) return;
    let state = "unknown";
    try {
      state = (await navigator.permissions.query({ name: "persistent-storage" })).state;
    } catch {
      // No such permission to ask about (Safari): the browser decides quietly.
    }
    if (state !== "prompt") await navigator.storage.persist();
  } catch {
    // The browser keeps the storage as it chooses; export remains the backup.
  }
}

// MARK: Offline (P8.11, E53)

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/service-worker.js", { type: "module" }).catch(() => {
    // No offline copy of the site in this browser; everything else works.
  });
}

const two = (byte) => byte.toString(16).padStart(2, "0");

/**
 * A new event id made here, for a mark made offline: a UUIDv7 laid out as
 * the domain module's makeEventID lays it out (the server refuses any other
 * shape), later than every event of its plan.
 */
function newEventID(enrollment, journal) {
  const ms = (id) => Number.parseInt(id.slice(0, 8) + id.slice(9, 13), 16);
  const latest = journal
    .filter((event) => event.enrollment === enrollment)
    .reduce((most, event) => Math.max(most, ms(event.id)), ms(enrollment));
  const time = Math.max(Date.now(), latest + 1)
    .toString(16)
    .padStart(12, "0");
  const r = [...crypto.getRandomValues(new Uint8Array(10))];
  const tail = r.slice(3).map(two).join("");
  return [
    time.slice(0, 8),
    time.slice(8),
    two(0x70 | (r[0] & 0x0f)) + two(r[1]),
    two(0x80 | (r[2] & 0x3f)) + tail.slice(0, 2),
    tail.slice(2),
  ].join("-");
}

/** Keeps today's cards and the coming days' for when there is no connection. */
function keepAhead(answer) {
  try {
    const days = { [today()]: answer.html };
    for (const day of answer.ahead ?? []) days[day.date] = day.html;
    localStorage.setItem("dbw.today-ahead", JSON.stringify(days));
  } catch {
    // Without storage there is no offline copy of Today.
  }
}

/** The cards kept for a date, if any. */
function keptFor(date) {
  try {
    return JSON.parse(localStorage.getItem("dbw.today-ahead") ?? "{}")[date];
  } catch {
    return undefined;
  }
}

/** The marks made offline that are still waiting to be sent. */
function waitingMarks() {
  return transact("readonly", (s) => s.getAll(), pendingStore);
}

/** Whether a waiting mark is for the reading a button names. */
function isFor(item, data) {
  return (
    item.action.enrollment === data.enrollment &&
    item.action.assignment === Number(data.assignment) &&
    (item.action.appointed ?? "") === (data.appointed ?? "")
  );
}

/**
 * Sends the marks made offline, oldest first, and keeps what comes back.
 * A mark the server reads and refuses (400, 422: its plan was stopped
 * meanwhile in another tab, say, so the mark would mean nothing) can never
 * be sent, so it is dropped and the rest go on (BUILD.md P29.5): left in
 * place, it would hold back every later mark for good. Any other failure,
 * no connection or a busy server, leaves the marks waiting.
 */
async function sendPending() {
  const pending = await waitingMarks();
  for (const item of pending.sort((a, b) => (a.id < b.id ? -1 : 1))) {
    let answer;
    try {
      answer = await post("/api/v1/events", {
        events: await events(),
        today: today(),
        zone: item.zone,
        action: { ...item.action, id: item.id, date: item.date },
      });
    } catch (error) {
      if (error.status !== 400 && error.status !== 422) throw error;
      await transact("readwrite", (s) => s.delete(item.id), pendingStore);
      continue;
    }
    await keep(answer.events);
    await transact("readwrite", (s) => s.delete(item.id), pendingStore);
    try {
      sessionStorage.setItem("dbw.last-action", item.id);
    } catch {
      // Undo is then offered for today's marks only.
    }
  }
  return pending.length;
}

function show(element, message) {
  if (!element) return;
  element.textContent = message;
  element.hidden = !message;
}

/**
 * Keeps keyboard focus in the reader's place when a view's buttons are
 * replaced (BUILD.md P15.4). The view's HTML is new after every action, so
 * the button pressed is gone and focus would fall back to the top of the
 * page. If that button had focus, the first of `wanted` (selectors, tried
 * in order) for the same plan and reading takes it instead: Undo after Mark
 * read, Mark read after Undo; failing those, the plan's first button.
 */
function keepFocus(view, pressed, wanted) {
  if (!pressed.focused || pressed.button.isConnected) return;
  const plan = `[data-enrollment="${CSS.escape(pressed.button.dataset.enrollment ?? "")}"]`;
  const { assignment, appointed } = pressed.button.dataset;
  const reading = assignment
    ? `[data-assignment="${CSS.escape(assignment)}"]` +
      (appointed ? `[data-appointed="${CSS.escape(appointed)}"]` : "")
    : "";
  const tries = [...wanted.flatMap((selector) => [selector + plan + reading, selector + plan])];
  for (const selector of [...tries, "button" + plan]) {
    const found = view.querySelector(selector);
    if (found instanceof HTMLElement && !found.hidden && !found.disabled) {
      found.focus();
      return;
    }
  }
}

/** Where focus belongs after an action from `button` (keepFocus). */
function pressedNow(button) {
  return { button, focused: document.activeElement === button };
}

// MARK: Today

const todayView = document.getElementById("today");
const todayProblem = document.querySelector("[data-today-problem]");
const offlineNotice = document.querySelector("[data-today-offline]");

/** A setting from this browser's storage (settings.js keeps them), or nothing. */
function setting(key) {
  try {
    return localStorage.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

/** Today from the server, or, without a connection, the cards kept for today. */
async function showToday() {
  try {
    await showTodayOnline();
    if (offlineNotice) offlineNotice.hidden = true;
  } catch (error) {
    const kept = keptFor(today());
    if (!kept) {
      todayView.querySelector("[data-loading]")?.setAttribute("hidden", "");
      throw error;
    }
    todayView.innerHTML = kept;
    if (offlineNotice) offlineNotice.hidden = false;
  }
  await showWaiting();
}

/**
 * Shows each reading with a mark waiting to be sent as waiting (P29.5): its
 * mark buttons are off, so it cannot be marked twice, and a line under them
 * says so in the page's words. The kept cards were made before the mark, so
 * without this a reload offline would offer Mark read again. Copy reference
 * and the link to the reader's Bible stay as they are.
 */
async function showWaiting() {
  const waiting = await waitingMarks().catch(() => []);
  if (waiting.length === 0) return;
  for (const button of todayView.querySelectorAll("button[data-mark]")) {
    if (!waiting.some((item) => isFor(item, button.dataset))) continue;
    button.disabled = true;
    const actions = button.closest(".actions");
    if (!actions || actions.nextElementSibling?.hasAttribute("data-mark-waiting")) continue;
    const note = document.createElement("p");
    note.className = "mb-0 text-caption text-text-muted";
    note.setAttribute("role", "status");
    note.setAttribute("data-mark-waiting", "");
    note.textContent = todayView.dataset.markWaiting ?? "";
    actions.after(note);
  }
}

async function showTodayOnline() {
  const journal = await events();
  if (journal.length === 0) {
    if (holdsRecord()) {
      forgetRecord();
      todayView.innerHTML = sentToday;
    }
    return;
  }
  const answer = await post("/api/v1/today", {
    events: journal,
    today: today(),
    names: setting("dbw.book-names"),
    way: setting("dbw.way-to-read"),
    translation: setting("dbw.translation"),
    lastAction: (() => {
      try {
        return sessionStorage.getItem("dbw.last-action") || undefined;
      } catch {
        return undefined;
      }
    })(),
  });
  if (answer.html) todayView.innerHTML = answer.html;
  keepAhead(answer);
}

/** Today as the server sent it: the empty state, and the loading words. */
const sentToday = todayView?.innerHTML ?? "";

if (todayView) {
  // A browser holding a record shows today's kept cards at once, if it has
  // them, rather than the loading words (P29.11).
  const keptToday = holdsRecord() ? keptFor(today()) : undefined;
  if (keptToday) {
    todayView.innerHTML = keptToday;
    showWaiting().catch(() => {});
  }
  sendPending()
    .catch(() => 0)
    .then(() => showToday())
    .catch(() => show(todayProblem, todayView.dataset.notSaved));
  addEventListener("online", () => {
    sendPending()
      .then(() => showToday())
      .catch(() => {});
  });

  // A page left open past midnight, or brought back after a day away or a
  // flight, shows the new day's readings (P17.4): when the reader returns
  // to the tab, and at midnight for a page left showing.
  let shownFor = today();
  const showIfTheDayTurned = () => {
    if (today() === shownFor) return;
    shownFor = today();
    showToday().catch(() => {});
  };
  addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") showIfTheDayTurned();
  });
  addEventListener("focus", showIfTheDayTurned);
  const atMidnight = () => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    setTimeout(() => {
      showIfTheDayTurned();
      atMidnight();
    }, next.getTime() - now.getTime());
  };
  atMidnight();

  todayView.addEventListener("click", async (event) => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (!button || (!button.dataset.mark && !button.dataset.undo && !button.dataset.return)) {
      return;
    }
    if (button.dataset.confirm && !window.confirm(button.dataset.confirm)) return;
    const pressed = pressedNow(button);
    button.disabled = true;
    try {
      if (button.dataset.return) {
        // A welcome's choice, previewed on the card and confirmed here.
        await act({
          kind: "return",
          enrollment: button.dataset.enrollment,
          choice: button.dataset.return,
        });
      } else if (button.dataset.undo) {
        await act({
          kind: "undo",
          enrollment: button.dataset.enrollment,
          target: button.dataset.undo,
        });
      } else {
        // "Log an earlier day" sends the date the reader chose beside it.
        const earlier = button.hasAttribute("data-earlier-for")
          ? button.parentElement?.querySelector("input[data-earlier]")?.value
          : undefined;
        if (button.hasAttribute("data-earlier-for") && !earlier) {
          button.disabled = false;
          return;
        }
        await act({
          kind: "mark",
          mark: button.dataset.mark,
          enrollment: button.dataset.enrollment,
          assignment: Number(button.dataset.assignment),
          ...(button.dataset.appointed ? { appointed: button.dataset.appointed } : {}),
          ...(earlier ? { date: earlier } : {}),
        });
      }
      show(todayProblem, "");
      await showToday();
      say(
        document
          .getElementById(`last-mark-${button.dataset.enrollment ?? ""}`)
          ?.textContent?.trim(),
      );
      keepFocus(
        todayView,
        pressed,
        button.dataset.mark && !button.hasAttribute("data-earlier-for")
          ? ["button[data-undo]"]
          : ['button[data-mark="completed"]:not([data-earlier-for])'],
      );
    } catch (error) {
      // Without a connection, a mark is kept here with the id and date it
      // was made with, and sent when the browser is back online; the card
      // says so under the reading (an undo or a welcome's answer waits for
      // a connection). fetch fails with a TypeError when the network does;
      // an answer the server refuses is not kept. One reading keeps one
      // mark: the server would take a second as a second event, and History
      // would show the reading marked twice (P29.5).
      if (button.dataset.mark && (error instanceof TypeError || !navigator.onLine)) {
        const journal = await events();
        const earlier = button.hasAttribute("data-earlier-for")
          ? button.parentElement?.querySelector("input[data-earlier]")?.value
          : undefined;
        if (!(await waitingMarks()).some((item) => isFor(item, button.dataset))) {
          await transact(
            "readwrite",
            (s) =>
              s.put({
                id: newEventID(button.dataset.enrollment, journal),
                date: earlier || today(),
                zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                action: {
                  kind: "mark",
                  mark: button.dataset.mark,
                  enrollment: button.dataset.enrollment,
                  assignment: Number(button.dataset.assignment),
                  ...(button.dataset.appointed ? { appointed: button.dataset.appointed } : {}),
                },
              }),
            pendingStore,
          );
        }
        button.disabled = false;
        await showWaiting();
        say(todayView.dataset.markWaiting);
        if (offlineNotice) offlineNotice.hidden = false;
        return;
      }
      button.disabled = false;
      show(todayProblem, todayView.dataset.notSaved);
    }
  });
}

// MARK: Progress

const progressView = document.getElementById("progress");

/** Shows Progress for the record in this browser, keeping open any History the reader opened. */
async function showProgress() {
  const journal = await events();
  if (journal.length === 0) {
    if (holdsRecord()) forgetRecord();
    return;
  }
  const open = [...progressView.querySelectorAll("details[data-history][open]")].map(
    (details) => details.dataset.history,
  );
  const answer = await post("/api/v1/progress", {
    events: journal,
    today: today(),
    names: setting("dbw.book-names"),
    streak: setting("dbw.streak"),
  });
  if (!answer.html) return;
  progressView.innerHTML = answer.html;
  for (const details of progressView.querySelectorAll("details[data-history]")) {
    if (open.includes(details.dataset.history)) details.open = true;
  }
}

if (progressView) {
  showProgress().catch(() => {
    // Without an answer, a browser holding a record says it is offline in
    // place of the loading words; one without keeps the empty state.
    if (!holdsRecord()) return;
    progressView.querySelector("[data-loading]")?.setAttribute("hidden", "");
    const offline = document.querySelector("[data-progress-offline]");
    if (offline) offline.hidden = false;
  });

  // History (P11.5): mark a reading read on the date chosen above it, take
  // back a reading's last mark, or pause, resume, stop following or follow
  // again the plan itself. These need a connection.
  progressView.addEventListener("click", async (event) => {
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (button?.dataset.calendar) {
      await saveCalendar(button);
      return;
    }
    if (!button || (!button.dataset.mark && !button.dataset.undo && !button.dataset.action)) {
      return;
    }
    if (button.dataset.confirm && !window.confirm(button.dataset.confirm)) return;
    const pressed = pressedNow(button);
    button.disabled = true;
    try {
      if (button.dataset.action) {
        // Pause, resume or stop following the plan, from today.
        await act({ kind: button.dataset.action, enrollment: button.dataset.enrollment });
      } else if (button.dataset.undo) {
        await act({
          kind: "undo",
          enrollment: button.dataset.enrollment,
          target: button.dataset.undo,
        });
      } else {
        const date = button.closest("details")?.querySelector("input[data-history-date]")?.value;
        await act({
          kind: "mark",
          mark: button.dataset.mark,
          enrollment: button.dataset.enrollment,
          assignment: Number(button.dataset.assignment),
          ...(button.dataset.appointed ? { appointed: button.dataset.appointed } : {}),
          ...(date ? { date } : {}),
        });
      }
      await showProgress();
      // The plan's newest change says what was done ("Paused from …").
      say(
        progressView
          .querySelector(
            `details[data-history="${CSS.escape(button.dataset.enrollment ?? "")}"] [data-changes] li`,
          )
          ?.textContent?.trim(),
      );
      keepFocus(
        progressView,
        pressed,
        button.dataset.action
          ? ["button[data-action]", "button[data-undo]"]
          : button.dataset.mark
            ? ["button[data-undo]"]
            : ["button[data-mark]", "button[data-action]"],
      );
    } catch {
      button.disabled = false;
    }
  });
}

// MARK: Changing a plan's schedule (P29.15c)

/**
 * The change a History form describes: only what differs from the plan's
 * arrangement today (its data-was attributes), so an unchanged field is
 * not sent. A change to a finish date sends the finish and the limit.
 */
function changeActionOf(form) {
  const action = { kind: "change", enrollment: form.dataset.change };
  const start = form.querySelector('input[name="start"]');
  if (start?.value && start.value !== start.dataset.was) action.start = start.value;
  const chosen = form.querySelector('input[name="behavior"]:checked')?.value;
  const behavior = chosen ?? form.dataset.behavior;
  if (chosen && chosen !== form.dataset.behavior) action.behavior = chosen;
  const days = [...form.querySelectorAll('input[name="day"]:checked')].map((day) =>
    Number(day.value),
  );
  if (days.join(",") !== form.querySelector("fieldset[data-was]")?.dataset.was) {
    action.readingDays = days;
  }
  if (behavior === "finish-date") {
    const finish = form.querySelector('input[name="finish"]');
    const limit = form.querySelector('input[name="limit"]');
    if (action.behavior || finish.value !== finish.dataset.was) action.finish = finish.value;
    if (action.behavior || limit.value !== limit.dataset.was) action.limit = Number(limit.value);
  }
  return action;
}

/** Shows what the form's change would do, from the engine on the server, and allows Apply when it fits. */
async function previewChange(form) {
  const action = changeActionOf(form);
  const behavior = action.behavior ?? form.dataset.behavior;
  const finishDate = form.querySelector("[data-finish-date]");
  if (finishDate) finishDate.hidden = behavior !== "finish-date";
  const preview = form.querySelector("[data-change-preview]");
  const apply = form.querySelector("[data-change-apply]");
  const useLater = form.querySelector("[data-use-later]");
  apply.disabled = true;
  useLater.hidden = true;
  delete form.dataset.later;
  const asks = Object.keys(action).length > 2;
  if (!asks || action.readingDays?.length === 0) {
    preview.textContent = preview.dataset.nothing ?? preview.textContent;
    return;
  }
  try {
    const answer = await post("/api/v1/preview", {
      events: await events(),
      today: today(),
      action,
    });
    preview.textContent = answer.text ?? "";
    apply.disabled = !answer.fits;
    if (answer.later) {
      form.dataset.later = answer.later;
      useLater.hidden = false;
    }
  } catch {
    preview.textContent = form.dataset.changeProblemText ?? "";
  }
}

if (progressView) {
  progressView.addEventListener("change", (event) => {
    const form = event.target instanceof Element ? event.target.closest("form[data-change]") : null;
    if (form) previewChange(form);
  });
  progressView.addEventListener("click", (event) => {
    const button =
      event.target instanceof Element ? event.target.closest("[data-use-later]") : null;
    const form = button?.closest("form[data-change]");
    if (!form?.dataset.later) return;
    form.querySelector('input[name="finish"]').value = form.dataset.later;
    previewChange(form);
  });
  progressView.addEventListener("submit", async (event) => {
    const form = event.target instanceof Element ? event.target.closest("form[data-change]") : null;
    if (!form) return;
    event.preventDefault();
    const apply = form.querySelector("[data-change-apply]");
    const problem = form.querySelector("[data-change-problem]");
    apply.disabled = true;
    try {
      await act(changeActionOf(form));
      const enrollment = form.dataset.change;
      await showProgress();
      // The plan's newest change says what was done ("Changed the reading days from …").
      say(
        progressView
          .querySelector(`details[data-history="${CSS.escape(enrollment)}"] [data-changes] li`)
          ?.textContent?.trim(),
      );
    } catch {
      show(problem, form.dataset.changeProblemText);
      apply.disabled = false;
    }
  });
}

/**
 * The next four weeks of a plan as a calendar file (P13.4): the engine's
 * days ahead from the server, saved as a download. Nothing is kept there.
 */
async function saveCalendar(button) {
  button.disabled = true;
  try {
    const response = await fetch("/api/v1/calendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        events: await events(),
        today: today(),
        enrollment: button.dataset.calendar,
        names: setting("dbw.book-names"),
      }),
    });
    if (!response.ok) throw new Error(`/api/v1/calendar answered ${response.status}`);
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = button.dataset.filename || "day-by-word.ics";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Nothing is saved without a connection; the button can be tried again.
  } finally {
    button.disabled = false;
  }
}

// MARK: Starting a plan

const startForm = document.getElementById("start-plan");

if (startForm) {
  const start = startForm.querySelector('input[name="start"]');
  if (start && !start.value) start.value = today();
  const finishDate = startForm.querySelector("[data-finish-date]");
  const behaviorChosen = () =>
    startForm.querySelector('input[name="behavior"]:checked')?.value ??
    startForm.querySelector('input[name="behavior"]')?.value;
  const showFinish = () => {
    if (finishDate) finishDate.hidden = behaviorChosen() !== "finish-date";
  };
  showFinish();

  /** The start action the form describes now. */
  const startAction = () => {
    const behavior = behaviorChosen();
    const action = {
      kind: "enroll",
      plan: startForm.dataset.plan,
      behavior,
      start: start?.value || today(),
      readingDays: [...startForm.querySelectorAll('input[name="day"]:checked')].map((day) =>
        Number(day.value),
      ),
    };
    if (behavior === "finish-date") {
      action.finish = startForm.querySelector('input[name="finish"]').value;
      action.limit = Number(startForm.querySelector('input[name="limit"]').value);
    }
    return action;
  };

  // A finish date's load, from the engine on the server, before starting.
  const preview = startForm.querySelector("[data-finish-preview]");
  const useLater = startForm.querySelector("[data-use-later]");
  let later;
  const showPreview = async () => {
    const action = startAction();
    if (action.behavior !== "finish-date" || !action.finish || action.readingDays.length === 0) {
      show(preview, "");
      if (useLater) useLater.hidden = true;
      return;
    }
    try {
      const answer = await post("/api/v1/preview", {
        events: await events(),
        today: today(),
        action,
      });
      show(preview, answer.text ?? "");
      later = answer.later;
      if (useLater) useLater.hidden = !later;
    } catch {
      show(preview, "");
      if (useLater) useLater.hidden = true;
    }
  };
  useLater?.addEventListener("click", () => {
    if (later) startForm.querySelector('input[name="finish"]').value = later;
    showPreview();
  });
  startForm.addEventListener("change", () => {
    showFinish();
    showPreview();
  });

  startForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const problem = startForm.querySelector("[data-start-problem]");
    try {
      await act(startAction());
      location.href = "/today";
    } catch {
      show(problem, startForm.dataset.notStarted);
    }
  });
}

// MARK: Your data

const yourData = document.getElementById("your-data-section");

if (yourData) {
  const status = yourData.querySelector("[data-data-status]");

  yourData.querySelector("[data-export]")?.addEventListener("click", async () => {
    // The same file the app exports: every event in its wire form.
    const file = {
      events: await events(),
      exported: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      format: "day-by-word-journal",
      version: 1,
    };
    const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Day by Word reading record.json";
    link.click();
    URL.revokeObjectURL(link.href);
  });

  // Import (P29.14c): the file is checked by the engine on the server,
  // which keeps nothing; its answer is shown, and only once the reader
  // confirms are the added events kept here.
  const importFile = yourData.querySelector("[data-import-file]");
  const importPreview = yourData.querySelector("[data-import-preview]");
  const importFacts = yourData.querySelector("[data-import-facts]");
  const importConfirm = yourData.querySelector("[data-import-confirm]");
  let waitingImport;

  const refusalWords = {
    tooLarge: yourData.dataset.importTooLarge,
    notARecord: yourData.dataset.importNotARecord,
    newerVersion: yourData.dataset.importNewer,
    conflictingEvent: yourData.dataset.importConflict,
  };
  const closeImport = () => {
    waitingImport = undefined;
    importPreview.hidden = true;
    importFile.value = "";
  };
  const refuseImport = (words) => {
    closeImport();
    show(status, words);
  };

  yourData.querySelector("[data-import]")?.addEventListener("click", () => {
    show(status, "");
    importFile.click();
  });

  importFile?.addEventListener("change", async () => {
    const file = importFile.files?.[0];
    if (!file) return;
    // The engine's own limit (docs/engine.md, "Importing a record"), checked
    // here too so a large file is never sent.
    if (file.size > 4_194_304) return refuseImport(refusalWords.tooLarge);
    let answer;
    try {
      const response = await fetch("/api/v1/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: await events(), record: await file.text() }),
      });
      if (response.status === 413) return refuseImport(refusalWords.tooLarge);
      if (response.status === 422) {
        const { error } = await response.json();
        return refuseImport(refusalWords[error] ?? yourData.dataset.importUnreadable);
      }
      if (!response.ok) return refuseImport(yourData.dataset.importOffline);
      answer = await response.json();
    } catch {
      return refuseImport(yourData.dataset.importOffline);
    }
    importFacts.replaceChildren(
      ...answer.lines.map((line) => {
        const item = document.createElement("li");
        item.textContent = line;
        return item;
      }),
    );
    waitingImport = answer;
    importConfirm.hidden = answer.added.length === 0;
    importPreview.hidden = false;
    importPreview.querySelector("#import-title")?.focus();
  });

  yourData.querySelector("[data-import-cancel]")?.addEventListener("click", () => {
    closeImport();
    yourData.querySelector("[data-import]")?.focus();
  });

  importConfirm?.addEventListener("click", async () => {
    const answer = waitingImport;
    if (!answer) return;
    await keep(answer.added);
    // Today's kept cards were made from the record before; they are made
    // again on the next visit online, and the page knows it holds a record.
    try {
      localStorage.setItem("dbw.today-ahead", "{}");
    } catch {
      // Without storage the empty state may show for a moment.
    }
    root.dataset.record = "";
    keepStorage();
    closeImport();
    show(status, yourData.dataset.imported);
    yourData.querySelector("[data-import]")?.focus();
  });

  yourData.querySelector("[data-delete-everything]")?.addEventListener("click", async () => {
    if (!window.confirm(yourData.dataset.deleteConfirm)) return;
    await transact("readwrite", (events) => events.clear());
    await transact("readwrite", (pending) => pending.clear(), pendingStore);
    delete root.dataset.record;
    try {
      localStorage.removeItem("dbw.today-ahead");
      sessionStorage.removeItem("dbw.last-action");
    } catch {
      // Nothing kept there.
    }
    show(status, yourData.dataset.deleted);
  });
}
