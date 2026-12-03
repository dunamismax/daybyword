# BUILD.md: The Build Plan

This is the master plan for **Day by Word**, a Bible reading companion: a
native iPhone and iPad app built in SwiftUI, and a SvelteKit web version at
[daybyword.com](https://daybyword.com) with PostgreSQL 18/Drizzle on the
owner's own machine behind Caddy. **D42 is the stack.** SvelteKit in `web/`
serves every page at daybyword.com and is the only server. AI agent
sessions build Day by Word step by step, working under
[AGENTS.md](AGENTS.md).

> **Day by Word.** Your Bible reading companion.
> *Find your plan. Read your Bible. Keep your place.*

## Now

*Replaced whenever an item is ticked or the state changes; read it first.*

| | |
|---|---|
| **Phase** | M3 Version 1.0 under way: daybyword.com serves 8a7c88d (2026-11-30), with Parts A and B; TestFlight build 165 (0.1.0, b825a2f), uploaded 2026-11-30 with Phase 29's app fixes (P29.1 to P29.3, P29.10). Phases M, 0–11, 13 and 16 are finished (in BUILD-HISTORY.md; 6 moved to the roadmap). Phase 12: 2 of 4 (P12.1, P12.4; P12.2a, P12.6a done). Phase 15: 4 of 5. Phase 29 (D43): 12 of 15: Parts A and B are done but for P29.13 (release day); in Part C, P29.14a is done. |
| **Next item** | Part C during the beta: **P29.14b** (Import in the app's Settings), P29.14c (on the web), and P29.15 (change a plan's schedule). **P18.3**, the beta, which the owner starts (D36); P18.4 with the owner's go-ahead; P18.5, P18.7 and P29.13 on release day. Waiting on a device or the owner: P12.2b, P12.6b, P15.1b, P17.1b, P17.9 |
| **Also open** | [GATE DEMO] is open since P8.14; nothing in this file waits on it (D38's letters come with their plans, after 1.0) |
| **Waiting on the owner** | **Safari's driver**: check Safari → Settings → Advanced/Developer that "Allow remote automation" is still on (its session times out). **P17.9**: run a TestFlight build for a week with reminders on two plans, quiet hours on and "Reminders a day" at 1, and say which reminders arrived and when. **P17.1b**: listen to the app with VoiceOver on the iPhone and iPad (TestFlight), and to daybyword.com with VoiceOver in Safari, and say what reads badly; or allow an agent to drive the Mac's VoiceOver. **P12.2b**: say whether the Lock Screen widgets show and Mark read works there. **P12.6b**: install a TestFlight build on the Mac through TestFlight for Mac (or allow registering this Mac). **P15.1b**: install daybyword.com from Chrome on an Android phone, or allow an Android emulator download. **P18.3**: start the beta |
| **Live** | https://daybyword.com, in development (noindex, robots blocked), serves 8a7c88d (deployed 2026-11-30): Phase 29's web fixes, Parts A and B. TestFlight has build 165 (b825a2f), with P29.1 to P29.3 and P29.10, once App Store Connect has processed it. |
| **Last updated** | 2026-11-30 |

**Name:** **Day by Word** (owner decision D1). The canonical domain is
**daybyword.com**, registered by the owner at Cloudflare on 2026-10-30. The
repository is `dunamismax/daybyword` (public, all rights reserved, D4). The
support address is **support@daybyword.com** (D28). Another party runs an
unrelated Bible reading plan site called "DayByWord" at daybyword.org; the
owner has chosen to keep the name (D2).

**What it is.** Day by Word helps Christians choose a Bible reading plan,
know what to read today, and keep a trustworthy record of their reading.
People keep reading in their own physical Bible, preferred Bible app, or
audio service. Day by Word supplies the structure: a curated plan catalog,
personal scheduling, reminders, progress, and a welcoming way to resume
after an interruption. It never shows Bible text itself (D13). The central
problem it solves is decision fatigue: someone who struggles to choose a
passage may struggle just as much with a catalog of 500 plans. So Day by
Word recommends a few suitable plans, explains the differences, and makes
the first reading easy to begin. The catalog supports that experience; it
never becomes the experience.

**First audiences.** People who already want to read Scripture but find
planning and consistency hard, above all readers of physical Bibles and
readers drawn to historic prayer-book patterns. Churches, families, and
Christians of every tradition come after the core experience works.

**The founding brief.** This plan comes from the owner's concept document
(*Bible Reading Companion Concept*, 2026-10-30) and from the owner's answers
to every open decision on the same day. It carries the brief's substance:
the product, the three schedule behaviors, the catalog standard, the
permissions research, and the first release. Where the owner decided
differently from the brief (for example, building straight to version 1.0
without interviews or a pilot, D25), the decision says so. Where this file
and the brief differ, this file is current.

**No denominational affiliation.** Day by Word is an independent Christian
project. It serves readers of every tradition, describes each tradition's
plans in neutral language, and speaks for no church, denomination, ministry,
or publisher. It has no SOUL.md and takes no side on questions Christians
dispute (AGENTS.md §3).

---

## How agents use this file

1. Read AGENTS.md first. Then read **Now**, and this whole file once per
   session. It holds only the plan to version 1.0 (D39); the research findings are in
   [docs/research/findings.md](docs/research/findings.md), the feature map
   in [docs/research/competitors.md](docs/research/competitors.md), and the
   work after 1.0 in [docs/roadmap.md](docs/roadmap.md). Read those only
   when an item points there.
2. Work the **first open `- [ ]` item in the earliest incomplete phase**,
   skipping items whose gate is still closed and items marked [OWNER] that
   are waiting on the owner personally (AGENTS.md §4). Items marked
   *(parallel-safe)* may be done in any order within their phase, and Phase
   10 (the launch catalog) may run alongside Phases 9–17.
3. Build the smallest thing that meets the item well. If an item asks for
   more than 1.0 needs, rewrite it smaller and move the rest to
   docs/roadmap.md's Phase 28 with a note, rather than building it now.
4. A feature that exists on both the app and the web lands on both within
   the same milestone (D37, as D39 revised it).
5. Inspect the code before trusting a checkbox. Fix drift in either
   direction.
6. Tick a box only when AGENTS.md §7 (definition of done) is met. Commit the
   tick with the work, with the step id in the subject (for example
   `P5.5: ...`); related items may share a commit.
7. Complete as many items as you can in a session. Before stopping, run
   `make check`, update **Now** and the **Build status** table, push, and
   replace the **Handoff notes** at the bottom. Run `make check-full` at
   each milestone and before every TestFlight build or deploy.
8. If an item is wrong, too large, or out of order, do not silently skip or
   delete it. Split it, rewrite it, or move it to the roadmap with a note,
   and say what you changed in the Handoff notes.
9. Record history briefly where the next agent will look for it: a short,
   dated *Note* or *Result* line under the item, a decision entry only for a
   real choice, evidence in `catalog/SOURCES.md`, and the current state in
   the Handoff notes. Git keeps the rest.
10. When every item in a phase is ticked, move the whole phase to
   [BUILD-HISTORY.md](BUILD-HISTORY.md) in the same commit, leaving its
   heading and a one-line pointer here (AGENTS.md §8).

Agents do every item themselves (D3). The markers describe the kind of work:

- **[OWNER]**: a step only the owner can take: signing in to the owner's own
  accounts (Cloudflare, Codeberg, payments), the owner's own review or
  choice, supplying images, or confirming a message sent in the owner's
  name. Agents prepare everything around it.
- **[GATE Dn]**: depends on decision Dn opening later (D6 for Android, D11
  for paid features).
- **[RIGHTS]**: needs cleared entries in `catalog/SOURCES.md`.
- **[REVIEW]**: editorial or expert review of plan content, or of anything
  describing a tradition (`docs/editorial.md`).
- **[GATE DEMO]**: begins once the first usable build is on TestFlight and
  at daybyword.com (P8.14).

---

## Build status

Update the **Done** column whenever you tick or untick a box. "Items" counts
top-level items; sub-items roll up into their parent. D39 (2026-11-01)
trimmed the path to 1.0 from 148 open items to 103.

| Phase | Name | Milestone | Items | Done |
|---|---|---|---|---|
| M | SvelteKit/PostgreSQL alignment | M0 Stack alignment | 10 | 10 |
| 0 | Owner foundations | — | 6 | 6 |
| 1 | Repository and toolchain | M1 Foundation | 13 | 13 |
| 2 | Product, design system, and shells | M1 Foundation | 12 | 12 |
| 3 | Scripture references | M1 Foundation | 8 | 8 |
| 4 | The catalog | M1 Foundation | 8 | 8 |
| 5 | The reading engine | M1 Foundation | 11 | 11 |
| 6 | Church calendars and lectionaries | after 1.0 (roadmap) | — | — |
| 7 | Hosting at daybyword.com | M1 Foundation | 6 | 6 |
| 8 | First light | M2 First light | 14 | 14 |
| 9 | Choosing a plan | M3 Version 1.0 | 5 | 5 |
| 10 | The launch catalog | M3 Version 1.0 | 9 | 9 |
| 11 | Progress and history | M3 Version 1.0 | 5 | 5 |
| 12 | Widgets and Apple integration | M3 Version 1.0 | 4 | 2 |
| 13 | Paper and calendars | M3 Version 1.0 | 3 | 3 |
| 14 | Accounts, backup, and sync | after 1.0 (roadmap) | — | — |
| 15 | The web app: install and offline | M3 Version 1.0 | 5 | 4 |
| 16 | Public pages, legal, and App Store readiness | M3 Version 1.0 | 9 | 9 |
| 17 | Quality hardening | M3 Version 1.0 | 9 | 7 |
| 18 | Version 1.0 launch | M3 Version 1.0 | 9 | 3 |
| 29 | Review fixes and two additions (before Phase 18's open items) | M3 Version 1.0 | 15 | 14 |
| 19–28, 30 | After 1.0 | roadmap | — | — |

**Now**, at the top of this file, holds the current state and the next item.

---

## The finished product

This section defines what "complete" means. Version 1.0 delivers it with
Day by Word's own plans, kept on the device and in the browser (D39); the
paragraphs marked *after 1.0* come later, from [docs/roadmap.md](docs/roadmap.md).
When the whole plan is done, Day by Word is:

**A plan you chose with confidence.** A few practical questions come first:
what you hope to read, how much time feels realistic, which days you expect
to read, and whether you want to follow a church calendar. Tradition and
Bible edition are optional, with "not sure" always an answer. Three suitable
plans follow, each with a concrete reason, a sample week, and an honest
workload, side by side. Someone who already knows their plan can search and
start in seconds. No account is needed.

**Today, at a glance.** One screen holds the next reading and its plan
("Gospels at your pace — Reading 12"), the passage references set large
enough to read from across a desk, and three controls: **Open in my Bible
app**, **Copy reference**, and **Mark read**. Marking takes one deliberate
tap, and undoing it takes one more. The same reading appears on the Lock
Screen, on the Home Screen, in the reminder itself, and on the web.

**Your Bible, not ours.** Day by Word never shows Bible text. Paper Bibles
are first-class: a physical Bible mode, weekly printable checklists, and
large print. Digital readers go straight to the passage in tested Bible
apps and websites (YouVersion at launch, more after, D26), and every reading
has a copy-reference fallback. Day by Word never treats opening a link as
proof that a passage was read; the reader confirms.

**Schedules that understand the plan.** There are three behaviors, *Continue
at my pace*, *Work toward a finish date*, and *Follow the calendar*, each
explained in plain words and suited to the plans it fits. They are never
confused with one another: an ordinary 365-reading sequence moves forward
after a holiday, and Easter readings stay at Easter.

**Coming back is normal.** After missed days the reader is welcomed back and
offered real choices: continue from the next unread passage, spread the
outstanding readings within a limit they set, or rejoin today's calendar.
Each choice is previewed before anything changes. History is never
rewritten, and a skip is a scheduling decision, not a reading.

**A catalog people can trust.** Every plan gives its exact title and
edition, creator or source, a sample week, a realistic workload, and
precisely stated coverage: the whole Bible, selected books, or a recurring
cycle, with repeats, optional passages, and omissions shown. Limitations sit
beside advantages, and each plan has a readable source note. The selection
criteria are published, and every item has a permissions record. *After
1.0:* historic plans and prayer-book lectionaries, computed correctly from
their own rules, edition by edition, with the rule behind today's readings
shown.

**Honest progress.** The reader sees assignments completed, recent reading
days, books explored, and the next reading. Plan completion is kept apart
from Bible coverage. A streak is available for those who want one and is
never in charge. Returning after a gap, finishing a book, and keeping a
rhythm you chose are each celebrated quietly.

**Private and yours.** There are no ads, analytics, tracking, or AI features
(D12, D23). On the phone everything works without an account and offline,
the web keeps progress in the reader's browser, and export and deletion are
available at any time. *After 1.0:* optional backup and sync between the
app and the web, with passkeys.

**Quiet, readable, accessible.** Text is generous, Dynamic Type works up to
the largest sizes, and VoiceOver, dark mode, and keyboard use on the web are
all supported, to WCAG 2.2 AA. There is no feed, no ranking, and no
dashboard that reads like a performance review. Success can mean opening the
app for ten seconds and spending twenty minutes in the Bible.

**After 1.0.** Further work adds church calendars and historic plans;
accounts, backup, and sync; more Bible apps and websites to open
readings in; companion plans (for example a psalm beside the main plan),
with overlaps handled deliberately; reading logged outside any plan; church
and family plans joined by link or QR code, which encourage without
surveillance; a plan builder and private import; and more traditions and
languages as editorial expertise and rights allow.

---

## Product principles

`docs/product.md` (P2.1) expands these into rules for every screen.

1. **Choose with confidence.** Recommend a few suitable plans with reasons,
   and never lead with a wall of 500 plans.
2. **Read your own Bible.** Day by Word supplies structure and never shows
   Bible text; Scripture is read in the reader's Bible, app, or audio.
   Opening a link does not prove a reading; the reader confirms it.
3. **Returning is normal.** No guilt mechanics: no shaming, countdowns,
   leaderboards, or "you broke your streak" messages. A missed day is
   simply a day.
4. **The right schedule for the plan.** Sequential plans move, calendar
   plans keep their dates, and the difference is explained plainly.
5. **Honest records.** Completed, partial, skipped, and unread are distinct.
   Plan completion is not Bible coverage, and reading records describe
   activity; they cannot measure faithfulness, spiritual maturity, or
   understanding.
6. **Trustworthy content.** Every plan has a traceable source, verified
   references, transparent coverage, a realistic workload, clear
   instructions, a documented basis for reuse, and its limitations stated.
7. **Quiet and readable.** No social feed, no competitive rankings, no
   performance dashboard. Generous text, accessible controls, dark mode.
8. **Private by default.** Reading history and religious preferences are
   private, exportable, and deletable. Day by Word never advertises,
   tracks, or sells or shares data, and has no AI features.
9. **Works offline.** Active schedules and local progress are always
   available, and the app says clearly when backup is unavailable.
10. **Welcome every tradition.** Neutral, precise labels; no denominational
    affiliation; canon and calendar differences explained without ranking.
11. **Success is time in Scripture, not time in the app.** Never optimize
    for minutes spent in Day by Word.

### Information architecture

There are three destinations, the same on iOS and on the web, with
preferences in a secondary area (`docs/product.md`, P2.1).

| Section | Holds |
|---|---|
| **Today** | The next reading in each active plan, by session (morning and evening where a plan has them); its plan label; the references, large; Open in my Bible app, Copy reference, Mark read, and Undo; the welcome-back choices after a gap; rest days named as rest days |
| **Plans** | Recommendations; the catalog organized by goal (begin reading, the whole Bible, the New Testament, the Gospels, the Psalms, the church year, reading with a group) with filters (pace, length, reading days, morning and evening sessions, books included); search; plan pages; my plans (active, paused, finished) |
| **Progress** | Assignments completed, recent reading days, books explored, the next reading, history with late logging and undo, and an optional streak (D17) |

**Settings** (from a toolbar button in the app and the header on the web)
holds reminders, the preferred way to read and translation, book-name
convention (D29), appearance and text size, backup and sync, export and
deletion, sources and permissions, and about.

### The three schedule behaviors

Each plan declares which behaviors it permits. The reader chooses among
them, and the app explains them in ordinary language.

| Behavior | Suitable plans | What happens after missed days |
|---|---|---|
| **Continue at my pace** | Numbered or sequential plans | The next unread assignment stays next, and the projected finish date can move |
| **Work toward a finish date** | Flexible plans with a chosen deadline | Offer redistribution within a workload limit the reader sets, or a later finish date |
| **Follow the calendar** | Civil-date and liturgical schedules | Today's appointment stays on its proper date, and missed readings stay available in history |

**The rule that prevents the serious mistake:** moving an ordinary
365-reading sequence forward after a holiday is useful, but automatically
moving Easter readings to an unrelated week changes the nature of a
liturgical plan. A calendar plan may offer an optional personal adaptation
where its permissions allow, and the app always labels it as one.

**When a reader returns:** they are welcomed back and offered the relevant
choices: continue from the next unread passage, redistribute the
outstanding sequential readings, or rejoin today's calendar. The effect of
each choice is shown before it is applied. Rejoining a calendar never marks
older readings complete. Late logging, undo, and changes to reading days
never delete history. Pausing reminders on a calendar plan does not pause
the church calendar. Five-day plans make their rest days intentional. A
deadline plan shows its approximate workload before the reader accepts a
demanding target; if the target is unrealistic at the chosen pace, the app
offers a later date or a narrower plan and never hides the tradeoff by
quietly omitting readings.

---

## Owner decisions

The owner answered D1–D38 on 2026-10-30 in an interactive session; later
rows carry their own dates. Under D3, agents may later record new
decisions, or revise an answered one only with strong evidence, as `(agent, date)` with their reasons. They never
reverse an owner's answer on product direction without asking.
Engineering consequences go in `docs/decisions.md`.

| ID | Question | Decision |
|---|---|---|
| D1 | Name and identifiers | **Day by Word** at daybyword.com, tagline "Your Bible reading companion", line "Find your plan. Read your Bible. Keep your place." Bundle ID **`com.daybyword.app`**, with extensions under it (for example `com.daybyword.app.widgets`) and the App Group `group.com.daybyword.app`. Xcode project and scheme `DayByWord`; URL scheme `daybyword://`; legacy server product `DayByWordServer` (owner, 2026-10-30; replaced by SvelteKit under D42). |
| D2 | The name, given daybyword.org (Research finding 2) | **Keep Day by Word, with no trademark search or legal review**; the owner accepts the risk (owner, 2026-10-30). Agents never contact daybyword.org's operators, and any claim that arrives goes to the owner. |
| D3 | Who builds and decides | **Agents, autonomously** (owner, 2026-10-30), as Beautiful Corner's D21: agents build everything, decide every open question (recorded as `(agent, date)` with reasons), and do every item, including server work (D34), deploys, TestFlight, and App Store Connect. The only limits are the host's safety rules (the owner's credentials, payments, and messages sent in the owner's name still need the owner) and honesty. Agents may install the developer tools the work needs on the owner's Mac (Homebrew formulae and casks, Swift toolchains through swiftly, user-local tools), but never use `sudo` or change system settings. |
| D4 | Repository visibility and license | **Public, all rights reserved** (owner, 2026-10-30): a `LICENSE` file says so (P1.2), and plans, data, and fonts keep their own rights. Every push publishes, so beta feedback stays anonymized and letter drafts stay generic. |
| D5 | Platforms and stack | Original SwiftUI/Hummingbird/SQLite choice (owner, 2026-10-30), now superseded in its web/server details by **D42** (which replaced D41). Keep the existing Swift Apple app; migrate web to SvelteKit and server data to PostgreSQL 18/Drizzle. |
| D6 | Android | Installable web app for now (owner, 2026-10-30). Native Android remains after 1.0 and requires a new platform decision; D41 does not authorize Expo, Kotlin or a new native target. |
| D7 | Minimum iOS version | **iOS and iPadOS 26**, built with Xcode 27 and the iOS 27 SDK (owner, 2026-10-30). |
| D8 | Accounts | **Optional, with passkeys and one-time recovery codes**: no passwords, no email, and no third-party sign-in. The free core never needs an account (owner, 2026-10-30). On the web, adding a passkey turns a browser profile (D10) into an account. |
| D9 | Outbound email | **None at version 1.0** (owner, 2026-10-30). Support mail arrives through Cloudflare Email Routing (D28). |
| D10 | Where personal data lives | **On the device by default; on the server only after explicit, separate consent** ("Keep my plans and progress on daybyword.com"), because reading data can reveal religious belief (Research finding 11). This covers web browser profiles and sync (owner, 2026-10-30). A browser profile is keyed by a random secret in a first-party cookie, holds no name or email, and is deleted after 18 months without use, with notice on the page beforehand. Export and deletion are available at any time. No analytics, advertising, or tracking; nothing sold or shared; no third-party processors. Encrypted off-server backups (P7.5) expire on a published schedule. *Revised by D39 (owner, 2026-11-01): at 1.0 the web keeps progress in the reader's own browser and the server stores none; browser profiles on the server (P28.8) come with accounts after 1.0.* |
| D11 | Sustainability and pricing | **A free core forever, plus voluntary donations** (owner, 2026-10-30). Free means a useful plan selection, reading progress, ordinary reminders, backup and sync, and personal data export. Paid extras (family organization, advanced personal planning, church administration) are considered only after launch, if readers show they value them, and tested against the supporter model. No ads, ever; no lifetime price. |
| D12 | Measurement | **No analytics, ever** (owner, 2026-10-30). With no pilot (D25), learning comes from the beta (D36), support mail, the aggregate data Apple provides, and opt-in surveys (P18.9). |
| D13 | Bible text in the product | **Never** (owner, 2026-10-30): Day by Word never shows Bible text, now or later. It shows references and opens the reader's own Bible. Word counts from a public-domain text are used internally for workload estimates only. |
| D14 | The launch catalog | **All twelve plans** (owner, 2026-10-30), each subject to editorial and rights review (Phase 10): Gospels at your pace; the Bible in a year (canonical, balanced by reading time); the Bible in a year, five days a week; the New Testament in a year, five days a week; the Story of Scripture (about 50 readings introducing the biblical narrative); a psalm a day; Proverbs through the month; Paul's letters; the deuterocanonical books (for Bibles that include them); M'Cheyne's Calendar for Daily Readings (1842); the 1979 Daily Office Lectionary; and the 1662 Table of Lessons with its monthly Psalter. Not at launch: a chronological plan, contemporary ministry plans, the RCL, and the 2019 Daily Office (Phase 23). Never copy a contemporary publisher's version of a familiar plan because its underlying idea is old. The catalog must stay useful if any requested publisher declines. *Revised by D39 (owner, 2026-11-01): 1.0 launches with the eight original plans; M'Cheyne, the 1979 and 1662 plans, and the deuterocanonical books follow after 1.0.* |
| D15 | Prayer-book plans and their reviewers | **The owner reviews the 1979 and 1662 plans now, as reviewer of record, and a second reviewer who uses each book is sought when possible** (owner, 2026-10-30). Until the owner's review is recorded, those plans are marked "in review" and stay out of release builds. Each is labeled with its exact edition and calendar rule and kept apart from Sunday and Communion lectionaries. The later English tables (1871, 1922, 1961) are separate plans, never merged under 1662. *Revised by D39 (owner, 2026-11-01): the prayer-book plans come after 1.0, and their reviews with them.* |
| D16 | Territories | **The US App Store first; other storefronts after a rights review of every plan served there** (owner, 2026-10-30). The website serves everyone, and the 1662 UK question goes to Cambridge University Press (D38) before any UK storefront. No geo-blocking unless the rights research requires it; every plan page states its rights basis. |
| D17 | Streaks | **Opt-in, against the reader's own rhythm** (owner, 2026-10-30): off by default, counted against the reader's reading days (rest days never break it), shown small, never in notifications, and never with loss language. |
| D18 | Visual identity | **Chosen in a design session** (owner, 2026-10-30) from three directions agents draw (P2.3): **Bookmark** (paper, ink, a single ribbon color for "next", references in a book face), **Morning** (light and open, a modern sans, one dawn accent), and **Desk** (near-monochrome, very large references readable from across a desk). The owner picks or mixes them, and the choice is recorded here. The session is a hard stop: nothing further is built until the owner says the design is final (owner, 2026-10-30). **Chosen: Morning** (owner, 2026-11-01): the owner preferred it to Bookmark and Desk and asked for building to continue. `docs/design.md` and `design/tokens.json` record it. |
| D19 | Images and icons | **The owner supplies them** (owner, 2026-10-30). Agents never draw, redraw, or generate images or icons. They write prompts in `design/image-prompts.md`, the owner generates the files, and agents resize, export, and register them. **Batch exception (owner, 2026-11-01):** the owner requested creation and registration of the images in that brief. The delivered Morning assets are inventoried in `design/images/README.md`; future image work retains the standing workflow unless the owner requests otherwise. |
| D20 | Calendar and lectionary facts | **Facts only** (dates, names, ranks, references), never prose, each cited and cross-checked against two independent sources with every difference listed (owner, 2026-10-30). |
| D21 | Rights research downloads | **Agents may download** candidate scans and data (Internet Archive, HathiTrust, Google Books, eBible.org, CCEL, STEPBible-Data, first-party church and publisher sites) into the gitignored `research/` folder, and nothing there ships until it is cleared (owner, 2026-10-30). |
| D22 | Reuse from the owner's other repositories | **None: everything here is written fresh** (owner, 2026-10-30). No code, scripts, or content come from `prayerbook-atlas`, `beautiful-corner`, or any other repository of the owner's. Agents may read Prayerbook Atlas's public `docs/deploy.md` to learn the server's conventions (Research finding 14), so this site fits beside the others, but they copy nothing. A SOUL.md or statement of faith is never brought in. |
| D23 | Artificial intelligence | **No AI features, ever** (owner, 2026-10-30): no generative models, chat, or AI recommendations anywhere in the product. One exception, confirmed by the owner: private photo import may use Apple's on-device text recognition (Vision), which is not generative, runs only on the device, and shows every reference for the reader to confirm (P22.3). |
| D24 | Groups | **After version 1.0, private by default** (owner, 2026-10-30): churches publish a permitted plan with a join link or QR code; readers join the group's current day or start at the beginning where the plan allows; individual completion and notes are never visible to leaders by default. |
| D25 | Validation | **No interviews or pilot; build straight to version 1.0 and learn after launch** (owner, 2026-10-30). The brief had recommended 15–20 interviews and a four-week pilot. A short beta for bugs comes before release (D36), and the after-launch learning loop is P18.9. |
| D26 | Ways to read at launch | **Paper Bible mode, YouVersion and Bible.com, and Copy reference everywhere** (owner, 2026-10-30). Bible Gateway, ESV.org, Olive Tree, Logos, Blue Letter Bible, and audio services come after launch (Phase 19), each tested on a device first. Automatic sync with another app is promised only where a supported integration has been verified. |
| D27 | Hosting | **D41, as D42 revised it:** self-host the SvelteKit adapter-node server with PostgreSQL 18 behind the existing Ubuntu Caddy (owner-managed DNS-only Cloudflare records; Caddy's own certificates), using Docker Compose; private project DB and nightly encrypted off-server pg_dump/restore checks. Supersedes the Swift server/no-Docker/server-SQLite choice. D34 isolation rules remain. *Owner, 2026-11-21: the host's web platform contract replaces Compose here: a native systemd service on the host's Node and PostgreSQL 18 cluster, fix-forward deploys (E46).* |
| D28 | Support email | **support@daybyword.com**, a Cloudflare Email Routing catch-all to the owner's inbox, receive-only (owner, 2026-10-30). |
| D29 | Book names, canon, and tradition labels | **Reader's choice** (owner, 2026-10-30). Book ids are USFM codes. Display names default to common English (Song of Songs, Sirach), and a setting offers other traditions' names (for example Song of Solomon, Canticle of Canticles, Ecclesiasticus). Every plan states the canon it assumes and the books it includes. Tradition labels are neutral and precise. Psalms show the plan's own numbering, with the other numbering beside it where they differ. |
| D30 | Web browsers | **Modern browsers only** (owner, 2026-10-30): the web app requires JavaScript and targets the current and previous major versions of Safari, Chrome, Firefox, and Edge, on desktop and mobile, and older browsers get a plain notice. Pages stay semantic and accessible (WCAG 2.2 AA), and public plan pages are rendered on the server so they can be found and shared. |
| D31 | Continuous integration | **Manual dispatch only** (owner, 2026-10-30); the local `make check` is the gate before every commit. |
| D32 | Codeberg mirror | **Yes** (owner, 2026-10-30): the owner creates `dunamismax/daybyword` on Codeberg and adds its push URL to `origin`, so one push updates both (P0.5). |
| D33 | Apple Developer account | **The owner's existing individual membership** (owner, 2026-10-30). The App Store shows the owner's own name as the seller. |
| D34 | Server access | **Standing permission** (owner, 2026-10-30): agents may SSH as root to `ubuntu-vm` to provision, deploy, back up, and maintain daybyword.com, provided they archive `/etc/caddy` before changing it, add only daybyword.com's own Caddy site file and edit no other, touch no other site or service, run deploys inside the server's shared deploy lock, and check the owner's other sites before and after every server change. *(Agent's reading, 2026-10-30, for the owner to correct if wrong: this also covers adding daybyword.com's own entry to `ubuntu-vm-backup` for off-server backups, and nothing else in that repository.)* |
| D35 | When daybyword.com starts serving | **Early, marked in development** (owner, 2026-10-30): deployed from Phase 7 on, with a quiet "in development" notice, `noindex`, and a `robots.txt` block until launch (P18.5). |
| D36 | A beta before release | **A short beta for bugs** (owner, 2026-10-30): a few weeks on TestFlight and the web with readers the owner invites, as a quality check, not a validation study (P18.3). |
| D37 | Build order | **The app and the web together** (owner, 2026-10-30): each feature lands on both in the same phase. *Revised by D39 (owner, 2026-11-01): a feature on both lands on both within the same milestone, not necessarily the same commit.* |
| D38 | Outside permissions | **Pursue all four once a usable build exists** ([GATE DEMO]; owner, 2026-10-30): Cambridge University Press (the 1662 tables in the UK), Anglican House (the 2019 Daily Office as a references-only schedule), the Consultation on Common Texts (the RCL and its daily readings), and partnership inquiries to ministries whose plans readers ask for (for example BibleProject and the Navigators), with no suggestion of existing agreement. Agents draft each letter, and the owner confirms it before it is sent in the owner's name. *Revised by D39 (owner, 2026-11-01): the letters concern plans that now come after 1.0, so they wait until those plans are being built (P8.15 and P8.16 moved to the roadmap).* |
| D39 | A leaner path to version 1.0 | **Approved by the owner in full, 2026-11-01**, after an agent's review found the plan sized for a larger product than 1.0 needs. (1) **First light** ships three original plans: Gospels at your pace, the Bible in a year, and Proverbs through the month (which exercises *Follow the calendar* by day of the month without church-year rules). (2) **The 1.0 catalog is Day by Word's own eight original plans** (P10.1–P10.7, P10.11). M'Cheyne, the 1979 and 1662 prayer-book plans, the deuterocanonical books, the church-year engine (Phase 6), and the D38 letters and D15 reviews they need follow after 1.0. (3) **Scripture work covers what those plans need**: English (KJV) versification, one strict reference format for plan files, verse sets, and word counts. Other canons' orders, other versifications, Psalm renumbering, and a parser for every citation style come later. (4) **The web at 1.0** renders public plan pages on the server and keeps each reader's progress in their own browser; the server computes with the engine from what the browser sends and stores nothing. Accounts, passkeys, backup, and sync (Phase 14) come after 1.0. (5) **The app and the web** stay one product, but a web counterpart may land later in the same milestone (D37). (6) **Two independent sources** (D20) are required for calendar and lectionary facts, as D20 says, and not for other facts such as book names. (7) **Process**: this file holds only the work to 1.0 (findings, the feature map, and later phases moved to `docs/`); `make check` is the per-commit gate and `make check-full` (the web and app tours, light and dark, and Linux) runs at milestones and before releases; related items may share a commit; and decision entries record real choices only (AGENTS.md §7, §8). |
| D40 | Previous unified stack | Next.js/PostgreSQL/Expo migration plan (owner, 2026-11-02); **withdrawn and superseded by D41 before implementation**. Its PM.1–PM.11 items are retired, never reused; Git retains their text. |
| D41 | Final stack, with only needed languages | *Web details superseded by D42 (owner, 2026-11-20); the rest stands.* **Owner, 2026-11-02:** Astro web, PostgreSQL with Drizzle (not server SQLite); React islands/Tailwind/shadcn only where useful. Swift and Python exist only where the project needs or requests them. The existing iPhone/iPad app justifies retaining SwiftUI; no Expo/Tauri or new native targets. Python is optional tooling, using uv/ruff if introduced, not a required rewrite. Astro APIs are the network boundary; clients never connect to Postgres. Better Auth remains deferred to Phase 14; no AI SDK/features under D23. Preserve Morning, offline/no-account privacy, app identity, catalog rights and 1.0 scope. Phase M aligns the foundation first; this session only updates docs. E33 records engine and data boundaries. |
| D42 | The stack | **SvelteKit 3 · Svelte 5 · TypeScript · Tailwind CSS 4 · PostgreSQL 18 + Drizzle ORM · Node (adapter-node) · Caddy** (owner, 2026-11-20). Replaces D41's Astro web choice and its optional React islands and shadcn: pages, form actions and `/api/v1` endpoints are SvelteKit routes, interaction is Svelte 5 components, styling is Tailwind CSS 4 with Morning's tokens, and the server is adapter-node's standalone Node build behind the existing host Caddy. PostgreSQL moves from 17 to 18. Everything else in D41 stands: the native SwiftUI app and its packages, the Swift catalog compiler as the rights gate, one engine specification with Swift and TypeScript runtimes held to the same fixtures (E33), no server SQLite, no AI, offline/no-account privacy, Morning, the app's identity, and the 1.0 scope. Better Auth (Phase 14) runs inside SvelteKit. E36 records the engineering. |
| D43 | A code review's findings | **Added to this plan as Phase 29** (owner, 2026-11-30): the owner asked that the findings and recommendations of a review of the whole repository be checked against the code and written here for agents to carry out. Placement (agent, 2026-11-30): the fixes come before the beta's readers are invited and the polish before submission; two additions for readers join the path, importing a reading record and changing an active plan's schedule, worked during the beta without holding the submission; working out the web's Today in the browser comes after 1.0 (roadmap Phase 30), since D39 (4) stands for 1.0. One suggestion was checked and left out, with its reason (WAL for the shared journal). |

---

## Engineering foundations

`docs/decisions.md` records each with its reasons (E1–E17 and after), and
README.md has the architecture and layout.

1. **One repository, one gate**: `make check` before every commit, and
   `make check-full` at milestones (D39).
2. **The plan, the enrollment, and the record are separate**: plans are
   versioned, enrollments record the version, and the journal records what
   the reader did (E2).
3. **An append-only event journal** with UUIDv7 ids, folded
   deterministically into state; undo is an event (E3).
4. **One engine specification and shared cases**: keep Swift ReadingEngine
   for Apple clients; SvelteKit uses a TypeScript domain module checked
   against the same fixtures. E33 records the deliberate cross-language boundary;
   never copy rules into views, endpoints or SQL.
5. **Calendars computed once, at compile time**, when church calendars
   arrive after 1.0 (E5).
6. **A compiled, versioned catalog** that refuses unverified references,
   false claims, and uncleared sources (E6).
7. **Civil dates, not instants**; "today" is resolved once, at the edge
   (E7).
8. **Local-first**: the app works offline without an account, and at 1.0
   the web keeps progress in the browser (E8, D39).
9. **PostgreSQL 18/Drizzle on the server**; local Apple SQLite remains
   justified for offline reading. Clients reach the server only by HTTPS.
10. **Dependencies only when needed**: SvelteKit/Svelte/Tailwind/Drizzle
    on Node; native Swift retained; Python tooling optional (E33, E36).
11. **Modern browsers, server-rendered pages, a strict CSP** (E11, E19).
12. **Shared design tokens** for the app and the web (E12, E23).
13. **Our own simple formats**: `key: value` front matter, tab-separated
    schedules, JSON registries (E13).
14. **A date override for tests**: `-today YYYY-MM-DD` and `?today=` (E14).
15. **Internationalized from the start** (E15, E25).

### Milestones

- **M0 Stack alignment** (Phase M, finished 2026-11-20): the web on
  SvelteKit/PostgreSQL, the Swift server retired, and the native app kept.
- **M1 Foundation** (Phases 1–7): the app and the server run in the chosen
  design; references, the catalog, and the engine are correct and tested;
  daybyword.com is deployed and marked as in development.
- **M2 First light** (Phase 8): Today, marking, reminders, the return flow,
  and three original plans, on TestFlight and at daybyword.com. This opens
  [GATE DEMO].
- **M3 Version 1.0** (Phases 9–18 and 29): choosing a plan, the eight-plan
  launch catalog, progress, widgets, print, the installable web app, legal
  pages, hardening, the review's fixes (Phase 29), the beta, and launch.
- **After 1.0** ([docs/roadmap.md](docs/roadmap.md)): church calendars and
  historic plans, accounts and sync, more ways to read, companion plans,
  groups, the plan builder, more traditions and languages, the Watch, Mac,
  and Android, sustainability, and operations.

---

## Phase M: Align with the final stack

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 0: Owner foundations

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 1: Repository and toolchain

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 2: Product, design system, and shells

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 3: Scripture references

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 4: The catalog

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 5: The reading engine

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 6: Church calendars and lectionaries

Moved to after 1.0 by D39 (2026-11-01); its items are in
[docs/roadmap.md](docs/roadmap.md).

## Phase 7: Hosting at daybyword.com

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 8: First light

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 9: Choosing a plan

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 10: The launch catalog

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 11: Progress and history

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 12: Widgets and Apple integration

- [x] **P12.1** The App Group and the capabilities the extensions need, registered through Xcode's automatic signing on the owner's account (D33).
  - *Result (agent, 2026-11-22):* with Xcode signed in again, `make check-signing` was ready and `make archive` (with `-allowProvisioningUpdates`) registered the App Group: in build 126's archive both `com.daybyword.app` and `com.daybyword.app.widgets` are signed for team D9QMP3LP8H with `group.com.daybyword.app`, and the App Store export and upload succeeded.
  - *Note (agent, 2026-11-22):* the app and widget carry `group.com.daybyword.app` (P8.9). `make archive` (with `-allowProvisioningUpdates`) failed: Xcode has no account signed in ("No Accounts"), so the wildcard profile lacks the App Groups capability. Waits on the owner's Xcode sign-in.
- [ ] **P12.2** Widgets: small (the next reading), medium (today's readings), and Lock Screen accessories, each with interactive **Mark read** and the hide-passage option honored. *(Rewritten by D39; the large widget is P28.6.)*
  - *Note (agent, 2026-11-22):* split in two: the Home Screen widgets were seen working in the iOS Simulator; the Lock Screen's new accessories were not, since its editor would not open there. Mark read stays only where the reading is named: an inline accessory cannot hold a button, and the circular one names no reading, so it opens Today.
  - [x] **P12.2a** The Home Screen: small (the next reading) and medium (today's reading in each plan, up to three, each with Mark read).
    - *Result (agent, 2026-11-22):* one provider gives today's readings across plans; the medium widget lists them with Mark read (`MarkReadIntent`). Seen in the iOS Simulator (iPhone 18 Pro): added from the widget gallery, it showed Psalm 1 and Proverbs 22; Mark read recorded each in the shared journal and the widget redrew (once only after the app opened: the Simulator held the first reload).
  - [ ] **P12.2b** The Lock Screen: the rectangular accessory (the next reading, Mark read), an inline line and a circular symbol that opens Today, and with "Name the reading in reminders and on the Lock Screen" off (mirrored into the App Group by `Library` and the setting), the plan and "Reading 12" instead of the passage. Built with P12.2a; *not seen yet*: the Simulator's Lock Screen editor did not open from Customize. See them on a Lock Screen (a device, or a Simulator whose editor opens) and tick.
    - *Owner (2026-11-22):* tested build 143 and found it works fully, but did not mention the Lock Screen widgets, so this stays open.
- [x] **P12.4** App Intents and App Shortcuts: "What's my reading today?", "Mark today's reading read", and "Open my plan", working with Siri, Spotlight, and the Action button.
  - *Result (agent, 2026-11-22):* three intents in the app (`apple/App/Intents/`, E58) on the app's own library, with App Shortcut phrases (`AppShortcuts.xcstrings`). Mark read names the reading and asks first. Seen in the iPad simulator's Shortcuts app: all three listed; Mark read asked "Mark Matthew 1–3 read, in Gospels at your pace?" and recorded it (Today then offered Undo); Today's Reading answered "That's today's reading"; Open Plan brought the app forward on Today. Siri's voice and the Action button were not tried (the Simulator has neither); they run the same App Shortcuts.
  - *Owner (2026-11-22):* tested build 143 on a device: Siri, the iPad sidebar, Share this plan, the Settings › About links, Share as PDF and the calendar all work fully.
- [ ] **P12.6** iPad: a sidebar layout and readable widths. Check that it runs on a Mac with Apple silicon as an iPad app. *(Rewritten by D39: comparison is P9.6.)*
  - *Note (agent, 2026-11-22):* split: the iPad work is done; running on a Mac waits for a device registration or a TestFlight build.
  - [x] **P12.6a** The sidebar (`.sidebarAdaptable`, the tab bar on iPhone) and every screen held to a readable 720-point column (`ReadableWidth`, and `readableRows()` for History's Form). Seen on the iPad Air 11-inch simulator in portrait and landscape, light and dark.
  - [ ] **P12.6b** Run it on a Mac with Apple silicon as an iPad app. Building for "My Mac (Designed for iPad)" stops at signing: this Mac is not a registered device on the owner's account. Either the owner allows registering it (Xcode does it with `-allowProvisioningDeviceRegistration`), or the owner installs the next TestFlight build on the Mac through TestFlight for Mac, which needs no registration. See it run and tick.
    - *Owner (2026-11-22):* not mentioned in the owner's report on build 143; stays open.

## Phase 13: Paper and calendars

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 14: Accounts, backup, and sync

Moved to after 1.0 by D39 (2026-11-01); its items are in
[docs/roadmap.md](docs/roadmap.md). At 1.0 the app keeps everything on the
device (included in the device's own backups), the web keeps progress in
the browser, and both offer export and deletion (P8.10, P8.13). Better Auth inside
SvelteKit with Drizzle/PostgreSQL supplies optional accounts later (D42).

## Phase 15: The web app: install and offline

- [ ] **P15.1** An installable web app: the manifest (name, icons from the owner's files, colors from the tokens), checked through Add to Home Screen on iPhone and installation on Android.
  - *Note (agent, 2026-11-22):* split: the manifest and the iPhone are done; no Android emulator image is installed on the owner's Mac.
  - [x] **P15.1a** The manifest and the iPhone. `/manifest.webmanifest` from the tokens and the owner's icons (docs/web.md), the head's links and `theme-color`, and production tests. Seen in the iOS Simulator (iPhone 18 Pro, Safari): Add to Home Screen offered "Day by Word" with the owner's icon and "Open as Web App"; the icon opened Today standalone, without Safari's bar.
  - [ ] **P15.1b** Installation on Android: Chrome's install prompt and the installed app opening on Today. Needs an Android phone, or an emulator image (a download of a few gigabytes, which an agent makes only with the owner's OK). Check it then, or with P15.6's browser checks.
    - *Owner (2026-11-22):* not mentioned in the owner's report on build 143; stays open.
- [x] **P15.2** The web offline, finished: SvelteKit's service worker (`src/service-worker.ts`) keeps the assets and the active plans' coming weeks, queues marks, and never caches another reader's data.
  - *Result (agent, 2026-11-22):* P8.11's worker (E53: a week of Today, marks queued offline, nothing from `/api/` kept) now also keeps the home page, Plans and a new `/offline` page with each release, shows `/offline` for a page never kept instead of the browser's error, and keeps the `/_app/` files the pages link to (the build listed none, so a kept page opened unstyled after an update until one more online visit); asset paths are absolute (`paths.relative: false`). Seen in the browser pane with the server stopped: Plans and Today (with "You're offline" and its kept cards) opened styled, and an unopened week showed the offline page. Production tests; routes.json version 5.
- [x] **P15.4** Keyboard use throughout, and sharing through the Web Share API with a copy-link fallback. *(Rewritten by D39.)*
  - *Result (agent, 2026-11-22):* **Share this plan** on each plan's page (`ShareButton.svelte`, `share.js`): the Web Share API where the browser has it, else the link copied, else shown selected in a labelled field; hidden without JavaScript. The app's plan page has a ShareLink to the same daybyword.com address (`AppRoute.webURL`). Keyboard: a Tab walk of every page in the browser pane found every control reachable with a visible ring; the gap was Today and History, whose buttons vanish when their HTML is replaced, so `reading.js` now puts focus on the plan's Undo after Mark read and on Mark read after Undo (Undo is described by its "Marked … read"). The web tour presses Tab and Enter for Share, Today and History in Firefox (335 checks); the fallback was seen at 375 px in the browser pane and the share sheet in the iOS Simulator. A real phone's Web Share sheet is not seen yet (P15.6).
- [x] **P15.5** Write `docs/browsers.md`: the support matrix (D30) and what was tested in each browser.
  - *Result (agent, 2026-11-22):* docs/browsers.md: the matrix, what the web app needs (the features `support.js` checks, IndexedDB, the service worker, the CSP), features that depend on the browser (Share, Copy, install, offline, print), a table of every browser test run with its version and date, what is not tested yet, and the by-hand pass at each release. Linked from README.md and docs/web.md.
- [x] **P15.6** Browser tests for every web flow at phone and desktop widths in Safari and Chrome, with Firefox and Edge checked by hand at each release.
  - *Note (agent, 2026-11-22):* split: Chrome (and Firefox, automated too) are done; Safari's driver refuses a session until "Allow remote automation" is on, which is the owner's setting.
  - [x] **P15.6a** Chrome and Firefox. `scripts/webtour.swift` drives Chrome through its DevTools protocol (no chromedriver: Homebrew's fails Gatekeeper; E60) at 1280, 375 and 320 px, and Firefox at 1280 and 500 px, in light and dark, and both run every web flow at the desktop and the narrowest width: choosing, starting toward a finish date, Copy, part read, Skip, Undo, the welcome back, pause, resume, stop and follow again, the calendar file, the export, and Delete everything. `make tour-web` runs both: 505 checks in Chrome 157, 343 in Firefox 160.
  - [x] **P15.6b** Safari, on the Mac and in the iOS Simulator: `DBW_WEBDRIVER=safari swift scripts/webtour.swift` once the owner turns on Safari's Settings › Advanced › "Show features for web developers", then Developer › "Allow remote automation" (or runs `safaridriver --enable`, which asks for the Mac's password). Edge, which shares Chrome's engine and is not installed here, stays a check by hand at each release (docs/browsers.md).
    - *Owner (2026-11-22):* Safari's "Allow remote automation" is now on.
    - *Result (agent, 2026-11-22):* the tour passes in Safari 27.2 (550 checks, twice) and `make tour-web` now runs it after Firefox and Chrome, in a visible window at 1280 and 500 px. Its Tab walk presses Option-Tab, as Safari's keyboard readers do, and re-keys the window before each press (an unfocused Safari window moves focus but fires no focus events). It found that Safari's Tab enters a date field with no `focusin` and the field never matches `:focus-visible`, so it showed no ring: date fields now draw it on `:focus`. Not in Safari: printing (safaridriver has no Print command; by hand at release). iOS Safari in the simulator by touch: start, Mark read, Undo, Redo (its Settings app drew blank, so no driver there). docs/browsers.md updated.

## Phase 16: Public pages, legal, and App Store readiness

Finished; its items and notes are in [BUILD-HISTORY.md](BUILD-HISTORY.md).

## Phase 17: Quality hardening

- [ ] **P17.1** VoiceOver on every screen (labels, traits, reading order, references read naturally) and screen readers on the web (VoiceOver, and NVDA where available).
  - *Note (agent, 2026-11-22):* split: what can be checked by machine is done; a person listening with a screen reader is not, since the Simulator has no VoiceOver and letting an agent drive the Mac's VoiceOver is the owner's setting.
  - [x] **P17.1a** Apple's accessibility audit on every app screen, and the web's structure for screen readers. `AccessibilityAuditTests` (in `make tour-app`) audits Today (empty, a reading, marked), Plans, a plan's page, starting a plan, Progress, History, Settings and a week in light, dark and AX5, with a real record; its six narrow exemptions are argued in docs/accessibility.md. It found and the app fixes: Form headers and footers and a reminder's time in the system's 3.4:1 grey (now `textMuted`, 6.1:1), Settings' menu pickers cut short at AX5 (now a row that opens the choices), the start sheet's title cut short (now "Start this plan", the plan named in the form), and Progress's days with 8-point focus frames (now full columns). The web tour now checks every page's landmarks, one first-level heading, no skipped levels and `lang` in Firefox, Chrome and Safari, and in Chrome a name for every control in the browser's accessibility tree (637 and 937 checks). The accessibility statement says so.
  - [ ] **P17.1b** A person listening: VoiceOver on an iPhone and an iPad (TestFlight) through every screen, VoiceOver with Safari on a Mac, and NVDA on Windows where available. Needs the owner (or a beta reader) with the devices, or the owner's leave to drive the Mac's VoiceOver.
- [x] **P17.2** Dynamic Type at AX5 on every screen; Bold Text, Reduce Motion, Reduce Transparency, and Increase Contrast; contrast in both appearances.
  - *Result (agent, 2026-11-22):* the accessibility audit (P17.1a) runs every screen at AX5 and in dark with Bold Text and Increase Contrast (Debug arguments that set the scene's traits), and passes; the AX5 screens were looked at. Bold Text now steps each type style one weight heavier (`Typography.swift`: a font with its own weight ignored the setting). Increase Contrast and the web's `prefers-contrast: more` use new high-contrast values for `textMuted`, `accent` and `line` (design/tokens.json, docs/design.md; the token check refuses a weaker pair), seen in the Simulator and checked in Chrome's tour (941 checks). With Reduce Motion, Today's Undo note fades instead of sliding; the web already stops transitions. Reduce Transparency: the app draws no material of its own. Contrast in both appearances: the token pairs and the audit in light and dark.
- [x] **P17.3** The web at 200% text and 400% zoom (320 CSS pixels) without loss; forced colors; keyboard alone with visible focus and a skip link.
  - *Result (agent, 2026-11-22):* the web tour now doubles the root font size on every page at the desktop and the narrowest width (Firefox, Chrome, Safari) and fails on sideways scroll or clipped text; it found the privacy page's storage list 231 px too wide at 320 px, now fixed (the label column shrinks, long names break). In Chrome's forced colors, buttons now keep an edge and the current section is underlined (`app.css`), checked on every page. 400% zoom is the 320 px width already toured in Chrome; keyboard alone, visible focus and the skip link first were already checked on every page (P15.4, P16.6). Not yet: a real Windows contrast theme. Firefox 697, Chrome 1038, Safari 670 checks.
- [x] **P17.4** Time: daylight saving changes, travel across zones and the date line, midnight, leap days, and a device clock set wrong, all tested end to end for Today and reminders.
  - *Result (agent, 2026-11-22):* the engine's edges were already tested (civil dates, leap years, `LocalDateTime` across both clock changes and travel; the reminder and today fixtures). End to end, `Library` now takes its time zone as it takes its clock (the device's by default), and `apple/AppTests/TimeTests.swift` drives the library and the reminder scheduler through midnight in New York, Honolulu to Auckland and back (today moves a day, the mark stays, the 07:00 reminder keeps its wall-clock time and skips the passed one), New York's spring-forward and fall-back nights (one reminder each, at its wall-clock time with no zone of its own), Proverbs through the month on 28 and 29 February and 1 March 2028, and a clock a year fast put right (Undo still follows the mark). The web's Today now works out the date again when its tab comes back or gains focus and at midnight; seen in the browser pane with the page's clock moved a day ahead (Sunday's rest day became Monday's Matthew 1–3, console clean). Reminders firing on a device across a real clock change are P17.9's field test.
- [x] **P17.5** An airplane-mode test of every offline feature, in the app and on the web.
  - *Result (agent, 2026-11-22):* the app makes no network requests of its own, so every feature (Today, marking, reminders, widgets, Siri, export, the calendar and print) works in airplane mode by construction; `scripts/check-imports.sh` (in `make check`) now refuses any networking API in the app, widgets and shared code, so it stays true. The Simulator cannot turn on airplane mode, so this was proved by code, not by a device. The web tour now stops its own server mid-run, as a lost connection: Today opens with its kept card and the offline note, Mark read is kept and sent when the server is back (then shown read), Plans opens, and a page never opened shows the offline page, in Firefox and Chrome (700 and 1041 checks). Safari's driver leaves the worker installing after the flows, so Safari offline stays a check by hand at release (docs/browsers.md). The tour also found Safari's driver reading the old page after a form posted under the worker; its clicks now let the navigation begin.
- [x] **P17.7** Security: server-only Drizzle/Postgres imports and private DB networking; SvelteKit form-action/API validation, origin checks and adapter-node `BODY_SIZE_LIMIT`; a strict CSP with no `unsafe-*`, rate limits on every form and API call, request-size limits, secure cookies, dependency updates reviewed for advisories, no secrets in the app binary, Keychain for tokens, and suitable file-protection classes.
  - *Result (agent, 2026-11-22):* E62 goes through each part. New: a limit of 240 POSTs a minute per client in `server.ts` (429 with `Retry-After`; the client salted, hashed, kept in memory a minute, never logged), production tests for it and for the compute endpoints' refusals (415, 400, 422, a cross-site form 403, and 413 `tooLarge`, which the endpoint had reported as 400), `BODY_SIZE_LIMIT` raised to 4M (1M was about 4,400 events), and `make audit-web` (`pnpm audit --prod`) in `make check-full`: no production advisories; one moderate one in a development-only path through drizzle-kit, reviewed. Already true and checked: server-only data access, the loopback database and read-only role, the strict CSP, no cookies, no secrets in the app (by `strings`), no tokens for the Keychain at 1.0, and file protection suited to Lock Screen actions. Not live until the next deploy.
- [ ] **P17.9** Reminders, field-tested: a week of real reminders on a device across settings, with misses investigated.
  - *Note (agent, 2026-11-22):* needs a week on a real iPhone (the Simulator's reminders are not a field test). The scheduling rules are tested end to end (P17.4, RemindersTests); what remains is the owner running a TestFlight build for a week with a reminder on two plans, quiet hours on, and "Reminders a day" at 1, and saying which reminders arrived, which did not, and when.
- [x] **P17.10** UI and browser tests for every critical flow in M2 and M3.
  - *Result (agent, 2026-11-22):* the web tour already walked every web flow in Firefox, Chrome and Safari (P15.6) and now also goes offline (P17.5). For the app, `CriticalFlowTests` adds what LaunchTests did not walk: choosing a plan from the questions, starting toward a finish date, part read, Skip (confirmed) and Log an earlier day on Today, the welcome back after ten days (Continue, previewed and confirmed), Delete everything, and a week's Share as PDF. `make tour-app` (in `make check-full`) now runs every app UI test: the tour, the accessibility audit, LaunchTests and these. Not automated: the widgets' Mark read and Siri, which run outside the app (exercised by hand, P12.2a, P12.4, and by the owner on build 143).
- [x] **P17.11** A full review of every reader-facing string against AGENTS.md §3 (tone, neutrality, no guilt, no spiritual claims about records).
  - *Note (agent, 2026-11-22):* begun: a scan of both string tables for guilt, urgency and spiritual claims found one app string the web's voice test would refuse ("The readings you missed stay in your history."), now "Earlier readings stay in your history." as on the web, and `scripts/strings.swift check` now refuses the web test's words (and "!") in the app's catalog too. The full read of every string remains.
  - *Result (agent, 2026-11-22):* every string read: the app's 426 interface keys, its three Siri phrases, and the web's whole table (pages, legal pages, Support, the criteria). No guilt, urgency, ranking, spiritual claim about a record, or tradition-specific word; "miss a day" appears only as reassurance. One sentence was untrue and is fixed: Settings on the web said its choices were "never sent to daybyword.com", but book names, how you read, the translation and reading days in a row go with the record when Today and Progress are worked out (as the privacy policy says); it now says so, and its test checks the new wording.

## Phase 29: Review fixes and two additions

Added 2026-11-30 (D43) from a code review of the whole repository. Every finding below was checked against the code first, and where the check found more, the item says so. **Part A comes before the beta's readers are invited (P18.3), and Parts A and B before P18.4.** Part C is worked during the beta and does not hold P18.4: whatever of it is unfinished when 1.0 is submitted ships in the first update. Items within a part are *(parallel-safe)*. Every fix lands with a test that fails without it, and a fix a reader can see is seen working where it runs (AGENTS.md §7). Beta readers have an app fix only after a new TestFlight build, and a web fix only after a deploy.

### Part A: before the beta

- [x] **P29.1** History opens for a plan that has not begun. `PlanHistoryView.history` (`apple/App/Sections/PlanHistoryView.swift`) builds the "Read on" picker's range as `enrollment.start…today`, and Swift stops the app on a range whose start is after its end. A plan may start on any later date (`StartPlanView`'s "Start on"), Today handles such a plan (`.upcoming`), and Progress links every plan to its History, so opening History for one crashes; so does a device clock set back to before the start. Show the picker only when the start is not after today, and say plainly when the plan begins (no countdown). Look for the same mistake in the app's other date ranges. A UI test starts a plan a week ahead (`-today`) and opens its History; a unit test covers the clock set back. On the web the date field's `min` after `max` does no harm, but read History there for the same plan and fix anything that reads oddly.
  - *Result (agent, 2026-11-30):* `PlanPresentation.pickerDays` makes every date picker's range and gives none when the first day is after the last; History then says "This plan starts on …" in place of the picker and offers nothing to mark, and Today's "Log an earlier day" uses the same function. `CriticalFlowTests.testHistoryOfAPlanNotYetBegun` starts a plan on the 8th and opens its History with the date a week earlier: run against the old code it failed with "com.daybyword.app crashed", and it passes now; unit tests cover the range and the clock set back. On the web, History hides its date field before the plan begins (`ProgressView.svelte`; checked by svelte-check only, no test of its own).
- [x] **P29.2** The widgets refresh at the day's end across clock changes. `getTimeline` (`apple/Widgets/Widgets.swift`) takes the next midnight to be the start of the day 24 hours from now. On a 25-hour day, a timeline made in the first hour is given today's own midnight, already past, so each reload asks for another at once until 01:00. Found in checking: on the evening before a 23-hour day, a timeline made after 23:00 skips a whole day, and the widget shows yesterday's reading until something else reloads it. Use the calendar instead (the start of today plus one day, `Calendar.date(byAdding: .day, …)`), in a function that takes the calendar and the time, with a unit test through a spring change, an autumn change and an ordinary night. Check every widget's provider.
  - *Result (agent, 2026-11-30):* `SharedJournal.dayAfter` (the start of today plus one day, by the calendar) replaces the 24-hour sum in the widgets' one provider. Checked first in a script: at 00:30 on New York's 25-hour day the old sum gave that day's own midnight, and at 23:30 on the eve of the 23-hour day it gave the day after next. Unit tests (`TimeTests`) run both nights, an ordinary one, and a zone where the clocks skip midnight.
- [x] **P29.3** Mark read from a widget settles that reading's reminder. `MarkReadIntent` (`apple/Shared/MarkReadIntent.swift`) records the mark and reloads the widgets, but only the app reschedules reminders, when it next comes forward (`RootView`, `ReminderScheduler.reschedule`). A reader who marks from the Home or Lock Screen before the reminder's time is still reminded of a reading already read, and a reminder already delivered stays on the Lock Screen. After a widget's mark, with the app not opened, that reading's pending reminder must not arrive and a delivered one must go. First find out, from Apple's current documentation and in the Simulator, which process runs the widget's intent and whether it can reach the app's pending and delivered notifications. Then choose and record (docs/decisions.md): remove that reading's requests by identifier from the intent, right only where the engine's reminder rules give the same answer (docs/engine.md, "Reminders": the daily limit may let another plan's reminder through); or have the app's own scheduler run. A full reschedule outside the app needs the reminder preferences (`ReminderPreferences`: quiet hours, the daily limit, snoozes, now in `UserDefaults.standard`) in the App Group's defaults with a one-time copy, as "Name the reading" already is; move them only if the chosen way needs it. Check the Siri and Shortcuts mark (`apple/App/Intents/`) for the same gap. Seen in the Simulator: a reminder two minutes ahead, the reading marked from the widget, and no reminder arrives. The app still makes no network request (`scripts/check-imports.sh`).
  - *Result (agent, 2026-11-30):* E64. Found in the Simulator: the widget's intent runs in the widget extension, and the notification center there is the app's own. So the intent now asks the engine for the reminders again after its mark (`apple/Shared/ReminderRequests.swift`, which the app's scheduler uses too), with the settings the app copies to the App Group each time it makes them. Seen in the iOS Simulator (iPhone 18 Pro, iOS 27.2), the app not opened: before the fix a mark from the Home Screen widget left all sixty reminders, today's 07:00 among them, naming Matthew 1–3; after it, 59 remained, the first for the next day, each naming Matthew 4–5, and 07:00 passed with no reminder. A unit test folds a widget's mark and checks the requests. Siri's mark runs in the app and needed nothing. *Not verified:* iOS 26 (no simulator here), and a Lock Screen widget on a device (P12.2b).
- [x] **P29.4** A release's scripts reach the reader with the release. The eight scripts in `web/static/assets/` are linked by fixed names (`web/src/app.html`) and served with `max-age=3600` (`web/server.ts`). (a) The service worker's `keepRelease` fills each release's cache with `cache.addAll`, which reads through the browser's HTTP cache, so after a deploy the new worker can keep the previous release's `/assets/reading.js` and then serve it, cache first, for as long as that release lasts. Fetch every kept file and page past the HTTP cache (`new Request(url, { cache: "reload" })`). (b) Without a worker, a browser runs a script up to an hour old against new pages and endpoints. Give these scripts addresses that change with their contents (through Vite's build, or a content hash the build writes into the address), keeping `script-src 'self'` and E38; make the worker's match (`files.includes(url.pathname)`) and the tests that read these files by name follow; record the choice as a decision that revises E38's hour for them. Production tests: kept files are requested with `cache: "reload"`; a changed script changes its address and an unchanged one keeps it. Update AGENTS.md §11's service-worker pitfall if its advice changes.
  - *Result (agent, 2026-11-30):* E63. The eight scripts moved to `web/src/browser/`; the layout imports each by address, so the build serves it at `/_app/immutable/assets/<name>.<hash>.js`, byte for byte, for a year (`assetsInlineLimit: 0`, so none becomes a `data:` address). The service worker fetches each release's files and pages with `cache: "reload"` and answers `/_app/immutable/` from its kept copy. Production tests: every page links the eight at hashed addresses and nothing at a fixed name, each is the source's bytes and immutable, `/assets/reading.js` is gone, and the worker asks with `reload`. routes.json no longer lists the scripts. The web tour passes on the new build in Firefox (700 checks) and Chrome (1041). Safari's tour did not pass on 2026-11-30, and did not pass on the commit before these changes either, run the same hour under a load average near 100: it stopped at a different step of the narrow Today flow each time, so Safari stays to be rerun on a quiet Mac.
- [x] **P29.5** Marks made offline on the web (`web/static/assets/reading.js`). When a mark is kept for later: (a) every button in the card is disabled, **Copy reference** among them: disable the mark buttons only. (b) The comment says "the card says so", but only the page's offline note shows: say on the card itself, in words from the string table, that the mark is waiting. (c) The kept copy of Today (`dbw.today-ahead`) still shows the reading unread, so reloading Today offline offers Mark read again and queues a second mark for the same reading: show a reading with a waiting mark as waiting whenever kept cards are shown, and never queue two marks for one reading. (d) Found in checking, and corrected on 2026-11-30: `sendPending` stops at the first mark the server refuses (a 422) and never removes it, so that mark blocks every later offline mark for good. The server does not refuse a second mark for a reading already read, as this item first said: it takes it as another event. It refuses a mark that can mean nothing, such as one for a plan stopped meanwhile in another tab. A queued mark the server refuses (a 4xx, not a network failure or a 5xx) is dropped and the rest are sent. The web tour's offline run covers each: Copy while offline, the reload, two marks then online, and a refused mark followed by a good one.
  - *Result (agent, 2026-11-30):* in `reading.js` (now `web/src/browser/`): a reading with a mark waiting has only its mark buttons off and says "Marked. It will be sent when you're back online." under them (`today.mark-waiting`), whenever Today is shown, kept cards included; a second mark for the same reading is not queued; and a waiting mark the server answers with 400 or 422 is dropped and the rest are sent. A unit test pins what the server takes and refuses (`reading.test.ts`). The web tour's offline run checks the note, Copy while a mark waits, the reload offline, and a refused mark followed by one that is taken; the last step failed on the first run for the reason above, and was not run again without the fix.
- [x] **P29.6** README.md says what is true. Its Status still reads "nothing is ready to read with yet (2026-11-21)", "A plan cannot be started there yet", "the catalog's first three plans", "not yet on the App Store or in a beta" and "Next: first light"; its Technology table says "a placeholder widget", "scheduling is specified and being built (Phase 5)" and "No plans yet". The repository is public (D4), so a visitor reads this first. Rewrite both from **Now** and the Build status table (eight plans, Today, Progress, widgets, Siri, the installable web app, TestFlight), read the rest of README for the same drift, and add README's Status to AGENTS.md §2 step 6's end-of-session list so it stays current.
  - *Result (agent, 2026-11-30):* README's Status, Technology table, milestones, layout line and quick start say what exists (eight plans, Today, Progress, widgets, Siri, the installable web app, TestFlight, not yet on the App Store), and AGENTS.md §2 step 6 now names README's Status in the end-of-session list.
- [x] **P29.7** The manual CI workflow runs what the Makefile now is (D31). In `.github/workflows/check.yml` the `web-linux` job runs `make smoke-web`, which now needs the catalog export (the Swift compiler) and a PostgreSQL 18 (`scripts/with-catalog.sh`); the job installs neither, and its own comment says "without the catalog compiler". The `macos` job runs `make tour-web`, which now drives Chrome and Safari after Firefox, and installs only Firefox. Install what each job needs, or give the jobs targets that need no more than they have (for example a choice of browsers for the tour), leaving `make check` and `make tour-web` as they are locally. Dispatch the workflow once, read every job's result and record it here; if it cannot be dispatched (the runner's label, minutes), say so instead of ticking.
  - *Note (agent, 2026-11-30):* done in the files, not yet proved by a run. `make tour-web` takes `TOUR_BROWSERS` (default `firefox chrome safari`); the `macos` job installs Chrome as well and tours Firefox and Chrome (Safari's driver needs the owner's setting and a visible window, so it stays on the owner's Mac); the `web-linux` job runs `lint-web types-web test-web build-web db-drift`, which need neither Swift nor PostgreSQL. Left to do: dispatch the workflow, read each job, record it here, and tick.
  - *Result (agent, 2026-11-30):* dispatched on ff40d53 (run 46420807491) and every job passed: `web-linux` (lint, types, unit tests, build, schema drift) in under a minute; `linux` (`make test-linux`, 98, 12 and 40 package tests) in 2 minutes; `macos` (`make check` on Xcode 27.2, then the tour: 700 checks in Firefox, 1041 in Chrome) in 11 minutes.
- [x] **P29.8 [OWNER]** The privacy policy names the POST limit. To limit POSTs (P17.7, E62) the server keeps a salted hash of the sender's address in memory for a minute, while the policy's "What reaches daybyword.com" says the server "keeps nothing". Draft one plain sentence for `docs/legal/privacy.md` and the page's string-table text (in memory only, for a minute, to stop floods; never in a log, a file or the database) for the owner to approve, as P16.3 was; publish only then. In the same commit correct the comment in `web/src/hooks.server.ts`: a reader's record does reach the server to be worked out, and is not kept. This settles the question left in the 2026-11-22 handoff.
  - *Draft for the owner (agent, 2026-11-30), not published:* a new point under "What reaches daybyword.com, and what it keeps", after "Working out Today and Progress": "**A limit on requests.** So that no one can flood the site, the server counts how many times one internet address sends it something within a minute. The count is held in memory only, for that minute, against a one-way code made from the address rather than the address itself, and is never written to a log, a file, or the database." When the owner approves it (or gives other words), add it to `docs/legal/privacy.md` and the page's strings, and move the effective date. The comment in `web/src/hooks.server.ts` is already corrected.
  - *Owner (2026-11-30):* approved the sentence as drafted.
  - *Result (agent, 2026-11-30):* added as drafted to `docs/legal/privacy.md` and to `/privacy` (`privacy.limit`, `privacy.limit-text`), after "Working out Today and Progress"; the policy's effective date is now 30 November 2026, and the production test looks for the new point.

### Part B: before 1.0 is submitted

- [x] **P29.9** The POST limit, hardened (`web/server.ts`). (a) A `DBW_POST_LIMIT` that is not a positive whole number silently turns the limit off (`count > NaN` is never true): refuse to start instead. (b) The table of clients can grow without bound inside its minute: cap it, and say in a comment what happens at the cap. (c) The client is taken from the first address in `X-Forwarded-For`. Caddy on the host is believed to send only the address it saw (confirm it there), but behind any further proxy the first entry is the sender's own claim: take the address Caddy itself attests (the last entry, or a header set with `header_up` in `deploy/caddy/daybyword.com.caddy`, applied with `caddy-apply`), and count an IPv6 client by its /64, so one network cannot use a new address for each request. (d) On SIGINT and SIGTERM, close the database pool (`closeCatalog`, `web/src/lib/server/catalog/read.ts`) if the wrapper can reach it without loading a second copy of the module, for example a process event the hooks listen for; if it cannot, leave it and say why in E62. Production tests for (a) to (c).
  - *Result (agent, 2026-11-30):* E62's addendum. (a) `DBW_POST_LIMIT` and the new `DBW_POST_CLIENTS` must be positive whole numbers or the server stops at start. (b) At most 100,000 clients a minute; while full, a new client is served uncounted (memory bounded; readers not refused for another's flood). (c) The client is the last `X-Forwarded-For` entry; on the host Caddy 2.11.9 has no `trusted_proxies`, so it replaces any header a client sends (checked there; no site-file change). IPv6 counts by /64, an IPv4-mapped address as its IPv4. (d) `server.ts` emits adapter-node's own `sveltekit:shutdown` once the last request is answered, and the hooks close both pools (the catalog's and `/up`'s, which the test found holding the process open). Production tests for each, (d) included: SIGTERM ends the process at once with code 0.
- [x] **P29.10** The export is written when the reader asks for it. `SettingsView` writes the whole record to the temporary folder each time Settings opens (`.task { exportFile = … }`), whether or not Export is pressed; the file has complete protection, but nothing removes it. Write it when **Export my reading record** is pressed, remove it when the share sheet closes, and have **Delete everything** remove the app's own temporary files (the record, a week's PDF, a calendar file: `Library+Data.swift`, `WeekChecklist.swift`, `CalendarFile.swift`). Unit tests: opening Settings writes no file, and after Delete everything none remain.
  - *Result (agent, 2026-11-30):* `SharedFiles` (`apple/App/Model/SharedFiles.swift`) is one folder in the app's temporary directory for the record, a week's PDF and a calendar file. Settings writes the record only when Export is pressed; `ShareSheet` removes the file when its sheet closes, shared or not; Delete everything removes the folder. `openingSettingsWritesNoFile` hosts Settings in a window and finds no file (run against the old `.task`, it failed); `deletingEverythingRemovesTheSharedFiles` passes. The UI test `testExportOpensTheShareSheet` still opens the share sheet with the record in the Simulator.
- [x] **P29.11** Today and Progress on the web arrive without a jolt. (a) Both pages are sent with the empty state ("Choose a plan") and `reading.js` replaces it when the endpoint answers, so a reader with a plan sees the empty card first on every visit; `data-loading` sits on `#today` and nothing uses it. In a browser that holds a record, never show the empty state: show today's kept cards (`dbw.today-ahead`) at once, or the loading words where none are kept, then the answer. A browser with no record sees the empty state as now, without waiting. The check runs before first paint with no inline script (the strict CSP; `theme.js` shows how). (b) `aria-live="polite"` is on the whole of `#today` and `#progress`, so a screen reader is offered everything again after each action. Move the live region to one small status element that says what happened in a sentence from the string table ("Marked Matthew 1–3 read."), keeping P15.4's focus handling. Tour checks for both; P17.1b's listening pass then hears it.
  - *Result (agent, 2026-11-30):* (a) `theme.js` marks the page (`data-record`) before it paints when this browser keeps Today's cards (`dbw.today-ahead`; starting a plan now keeps an empty set of them, so the item the privacy policy lists covers it), and `app.css` then hides the empty state and shows "Loading…"; `reading.js` puts today's kept cards in at once, then the answer. A stale mark (no events after all) is dropped and the empty state shown; Progress offline with a record says "You're offline". (b) `aria-live` is gone from `#today` and `#progress`; one visually hidden `role="status"` line (`[data-said]`) says the card's own sentence after an action ("Marked Matthew 1–3 read.", "Undone."), a History action's newest change, or that a mark waits. Focus handling unchanged. The tour checks the empty state without a record, never with one (Today and Progress, and Progress offline), no other live region, and the status line after Mark read: Firefox 706, Chrome 1047 checks. Not yet: Safari's tour (the Mac's load was over 200) and a person listening (P17.1b).
- [x] **P29.12** Canonical addresses and link previews, before P18.5. Add `<link rel="canonical">` to every public page (`siteOrigin` and the page's path, never a query such as `?today=`) in `web/src/routes/+layout.svelte`, and a `twitter:card` beside the `og:` tags (`summary_large_image` if `share.image`'s size suits it). Production tests; docs/urls.md updated.
  - *Result (agent, 2026-11-30):* the layout writes `<link rel="canonical">` from the page's `share.path` (so never a query) and `twitter:card` (`summary_large_image` for an image at least 300 px wide and 1.5 times its height, as every delivered one is). A production test reads both on every sitemap page asked with `?today=`, and none on Today, Progress or Settings; the link checks and `web-smoke.sh` treat the canonical link as naming an address, not loading one. docs/urls.md updated.
- [ ] **P29.13** On release day, with P18.5: one quiet line on the home page saying that Day by Word is also an iPhone and iPad app, with what the app adds (reminders, widgets, Siri), as a text link to its App Store page. No badge or image unless the owner supplies one (D19), no banner over the page, no tracking in the link, and nothing before the app is really there. Needs the App Store address from P18.4.

### Part C: two additions, during the beta

- [x] **P29.14** **Import a reading record.** The app and the web export the same file (`format: day-by-word-journal`, version 1) and neither can read it back, so Export is not yet a backup. A browser may clear a site's storage after a time without a visit (Safari does, for a site not on the Home Screen), and a reader moving between the web and the app, or to a new browser, starts again. Until accounts (Phase 14) this is the only way to carry a record, and P14.4's joining of histories will reuse it.
  - [x] **P29.14a** The rules first, in docs/engine.md ("Importing a record"), with cases in `tests/fixtures/` passed by both runtimes (E33): what a valid file is (the format and version, every event's wire form and id, a size limit); merging by event id (an event already held is left as it is; the same id with different contents is refused); events for a plan or plan version this catalog does not hold (decide: refuse the file, or leave those plans out and say so; never drop anything silently); what the fold makes of the merged journal (an event that then means nothing is inert, as the engine already defines, and is kept); and the preview's facts (plans added, marks added, events already held, anything left out). An import never deletes or rewrites an event. Hostile and messy files are among the cases.
    - *Result (agent, 2026-11-30):* docs/engine.md "Importing a record": a 4 MiB limit (`tooLarge`), one leading BOM ignored, then `malformedFile`, `notARecord`, `newerVersion`, `malformedEvent` (counting the file's events) and `conflictingEvent` (same id, any field different, against the journal or within the file); the preview gives the added ids, how many are held, the plans started, those this catalog lacks (`unknown`: kept inert and named, E65), active marks added and inert events added. 39 cases in `tests/fixtures/import.json` (not JSON, a list, versions as text and 0, a 65-character device, a path for an id, markup, the byte limit) pass in Swift (`RecordImport`) and TypeScript (`importRecord`), and a property test re-imports every journal case split anywhere. No interface yet: P29.14b and P29.14c.
  - [x] **P29.14b** The app: **Import a reading record** in Settings beside Export, through the system's file picker, the preview shown and confirmed before anything is written, in one transaction, with reminders rescheduled and widgets reloaded after. No network. A UI test: export, Delete everything, import, and Today is as it was; importing the same file again adds nothing.
    - *Result (agent, 2026-12-02):* `ImportRecordRow` (`apple/App/Sections/ImportRecord.swift`): the file picker, the file refused over 4 MiB or not UTF-8 before it is read whole, then a sheet of what it would add (plans by title, marks, events already here, plans this version can't show) with Import and Cancel, or OK when it adds nothing; refusals in words by kind. `Library.importRecord` reads the file again against the journal as it is now and appends in one transaction; the fold's `onChange` reschedules reminders and reloads the widgets. Unit tests: export, delete, import gives the same journal and a second import adds nothing; a refused file writes nothing; the web's fixture record imports. `CriticalFlowTests.testExportDeleteAndImportAgain` passes in the Simulator (a Debug `-recordFile` stands in for the system picker, which runs outside the app).
  - [x] **P29.14c** The web: the same, in Settings under "Your data". A compute endpoint checks the file with the engine, as every other action is checked (E52), and keeps nothing; the browser adds the answered events to IndexedDB. Check the privacy policy's wording and `storage.ts` still cover it ([OWNER] approval if the policy's text changes), and decide, with a recorded reason, whether to ask the browser to keep the site's storage (`navigator.storage.persist()`) when a plan is started. The tour: export, then import into a fresh profile; and a file from the app imports on the web and the reverse (a fixture of each).
    - *Result (agent, 2026-12-02):* `POST /api/v1/import` (`importAnswer`, `web/src/lib/server/reading.ts`) checks the file with `importRecord` against the journal the browser sends and answers what it would add, with the preview in the string table's words; a refusal is a 422 with its kind; nothing is kept. Settings' "Import a reading record" sends the chosen file, shows the preview with Import and Cancel, and keeps the added events in IndexedDB only on Import. The owner approved the privacy policy's new words (2026-12-02; effective date moved). E66: `persist()` is asked when a plan is started or a record imported, except where the browser would prompt (Firefox). Unit and production tests (the app's fixture record, `tests/fixtures/records/`); the web tour deletes, imports the exported record, finds Today again, and imports it once more to see nothing added.
- [x] **P29.15** **Change a plan's schedule without starting over.** The journal's `changed` event already carries reading days, the behavior, the finish date's basis and limit, and a start (`JournalEvent.Changed`, docs/engine.md), both History views already show such changes, and this file's rules say "changes to reading days never delete history"; but the only editor is the reminder's time (`RemindersSection`), so a reader who finds they want weekdays only, or no longer wants a finish date, must stop the plan and begin again.
  - [x] **P29.15a** Check that the specification covers each change a reader may make from today on: reading days; between *Continue at my pace* and *Work toward a finish date* where the plan permits both; a finish date and its limit, with the workload shown before it is accepted and a later date offered, as when starting; and a start date only while the plan has not begun. Add the missing cases in both runtimes, and say what a calendar plan may change.
    - *Result (agent, 2026-12-02):* `tests/fixtures/changing.json`'s 21 cases (both runtimes) already cover each change, the load and the earliest finish within the limit; docs/engine.md now says what a reader may change from the interface and from when, and that a calendar plan changes only its reading days. No new engine rule, so no new cases.
  - [x] **P29.15b** The app: **Change schedule** on the plan's History, where pause and stop are (E57), reusing the start sheet's controls, with the effect previewed before it is applied.
    - *Result (agent, 2026-12-02):* `ChangeScheduleView`: the start (before the plan begins), the schedule where the plan permits both, a finish date and its limit with the load and "Finish on … instead", and the reading days; "Now" and "With this change" from the engine's preview, Apply only for a change that is not inert and fits the limit; one `changed` event from today with only what differs. `CriticalFlowTests.testChangingTheSchedule` passes in the Simulator.
  - [x] **P29.15c** The web: the same, with a `change` action in `/api/v1/events` and its preview from `/api/v1/preview`. UI and tour tests on both; docs/product.md updated.
    - *Result (agent, 2026-12-02):* a `change` action in `/api/v1/events` (only the fields sent, the start only before the plan begins and never before today, a finish beyond the limit refused) and its preview from `/api/v1/preview`; History's "Change schedule" form on each plan being read. Unit tests for the action and preview; the web tour adds Saturday, takes the later finish the page offers when the change is beyond the limit, applies it and finds it first in History (Firefox 708, Chrome 1049 checks; Safari's tour not run this session). docs/product.md, docs/urls.md updated.

*Checked and left out (agent, 2026-11-30):* the review's suggestion to put the shared journal in SQLite's WAL mode. Every connection already waits two seconds for the other process's lock (`Database.swift`, `sqlite3_busy_timeout`), each write is one small insert, and WAL in an App Group container adds `-wal` and `-shm` files to move, delete and protect, and a lock that can be held across suspension. Revisit only if a test shows a widget's mark failing as busy.

*After 1.0:* the review's largest recommendation, working out the web's Today in the browser so that a reader's record never leaves it, is Phase 30 in [docs/roadmap.md](docs/roadmap.md).

## Phase 18: Version 1.0 launch

Phase 29, above, comes first: its Part A before P18.3's readers are invited, and Parts A and B before P18.4.

- [x] **P18.1** The rights audit: generate `docs/rights-audit.md` from `catalog/SOURCES.md`, with every served plan `cleared` for the territories it reaches (D16).
  - *Result (agent, 2026-11-22):* `scripts/rights-audit.swift` writes `docs/rights-audit.md` (`make rights-audit`) from the plan files and SOURCES.md: each served plan with its review, source, status and territories; each source with its status, use, basis, credit and territories; and a verdict. `make check` (through `check-catalog`) fails if the file is stale or anything served or cleared is not cleared everywhere. Today: the eight plans are Day by Word's own (`daybyword-original`, cleared everywhere), and the KJV counts, the WEB word counts and STEP Bible's tables are cleared everywhere, so the US storefront and the web are covered.
- [x] **P18.2** Editorial sign-off: every [REVIEW] item at its level. *(Rewritten by D39: the prayer-book plans and their expert reviews come after 1.0.)*
  - *Result (agent, 2026-11-22):* the [REVIEW] items at 1.0 are the eight original plans (P8.1, P10.1–P10.7, P10.11, in BUILD-HISTORY.md); each is at `reviewed`, the level docs/editorial.md allows for original plans, recorded in the commit that added it (d422c4e, 4e8003b, 65b612a), and `docs/rights-audit.md` lists each with its level. A fresh read of every plan's reader-facing fields against §3 found them plain and neutral: canons and numberings described without ranking, limitations beside advantages, nothing about what a reader ought to believe. One phrase is left as it is: Proverbs through the month says "the one you missed stays in your history", factual and not shaming; changing wording means raising the plan's version, which would strand existing enrollments until P28.3's migration exists. No `expert` review is claimed: none is needed until the prayer-book plans (D15, after 1.0).
- [ ] **P18.3 [OWNER]** The beta (D36): a few weeks on external TestFlight (with Apple's beta review) and on the web, with readers the owner invites. Agents triage feedback into items and fix what it finds; feedback is anonymized before it enters the repository.
- [ ] **P18.4** Submit version 1.0 for App Review in the US storefront (D16), confirming with the owner first where the host requires it.
- [ ] **P18.5** Open daybyword.com to search engines (remove P7.7's notice, `noindex`, and the `robots.txt` block) and submit the sitemap, on release day.
- [ ] **P18.6 [OWNER]** Announce Day by Word where the owner chooses.
- [ ] **P18.7** Tag `v1.0.0` and record what shipped in the Handoff notes.
- [ ] **P18.8** Add other storefronts as each one's rights review completes (D16).
- [x] **P18.9** The after-launch learning loop (D12, D25) in `docs/learning.md`: the support inbox routine, an opt-in survey linked from Settings, the aggregate data Apple provides, and a quarterly note on what readers are saying, folded into this plan as items.
  - *Result (agent, 2026-11-22):* `docs/learning.md`: the sources (support mail, the opt-in questions, what Apple provides, the beta), the weekly inbox routine with anonymizing first, a quarterly note in `docs/learning/` turned into items, and what is never done. The survey is "Share what you think" on `/support#feedback`: four practical questions (which plan and how it was chosen, what makes it hard, what to change, how the reader reads) and a `mailto:` with them filled in, so nothing is sent or kept unless the reader sends it; linked from Settings on the web and Settings › About in the app. A production test checks the questions, the link and Settings' link.

## After 1.0

Phases 6 and 14, the work D39 moved out of the 1.0 path (Phase 28),
Phases 19–27, and Phase 30 (the web's engine in the browser, D43) are in
[docs/roadmap.md](docs/roadmap.md). Sessions read it only when Phase 18 is
finished or an item points there.

---

## Handoff notes

*Replaced each session; keep under 25 lines. History lives in Git.*

- **2026-11-30 (second session):** Phase 29's Part B done but for P29.13
  (release day): P29.7 (the CI run passed on every job), P29.9 (E62's
  addendum), P29.10, P29.11, P29.12. In Part C, P29.14a: the import rules,
  39 shared cases in both runtimes and E65; no interface yet.
- **Checks:** `make check-full` passed on fc3c964, Safari's tour on a rerun
  once the load fell (676 checks; with the load near 100 it stopped at a
  different step each run, and so did the previous commit in a scratch
  copy). Every commit since passed `make check`.
- **Deployed:** 8a7c88d serves daybyword.com; the candidate, the live port,
  the public check and the other sites all passed. fc3c964's first
  candidate was refused by `check-live.sh`, which counted the new canonical
  link as loading from another host; fixed in 8a7c88d (no harm: the old
  release kept serving).
- **Found in passing:** the health check (`/up`) keeps its own database
  pool; the shutdown hook now closes it with the catalog's.
- **TestFlight:** build 165 (b825a2f) uploaded with P29.1 to P29.3 and
  P29.10; App Store Connect emails the owner when it is processed.
- **Next:** P29.14b (Import in the app's Settings, through `RecordImport`),
  then P29.14c (the web: a compute endpoint calling `importRecord`).
- **Waiting on the owner:** P17.9, P17.1b, P12.2b, P12.6b, P15.1b, and
  P18.3 (start the beta). P18.4 needs the go-ahead.
