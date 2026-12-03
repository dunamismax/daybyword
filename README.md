# Day by Word

**Your Bible reading companion.** *Find your plan. Read your Bible. Keep
your place.*

Day by Word helps Christians choose a Bible reading plan, know what to read
today, and keep a trustworthy record of their reading. You keep reading in
your own paper Bible, Bible app, or audio service. Day by Word supplies the
structure: a small, carefully reviewed catalog of plans, personal
scheduling, reminders, progress, and a welcoming way to pick up again after
missed days. It never shows Bible text itself.

It is a free [iPhone and iPad app on the App Store](https://apps.apple.com/us/app/day-by-word/id6829425132) and a web version
at [daybyword.com](https://daybyword.com), self-hosted by the owner. It is an
independent Christian project with no denominational affiliation, and it
does not speak for any church, ministry, or publisher.

| | |
|---|---|
| **App** | [Day by Word on the App Store](https://apps.apple.com/us/app/day-by-word/id6829425132), free, for iPhone and iPad (US) |
| **Website** | [daybyword.com](https://daybyword.com) |
| **Plan** | [BUILD.md](BUILD.md): every step to version 1.0, with its current state |
| **Source** | [GitHub](https://github.com/dunamismax/daybyword) · [Codeberg](https://codeberg.org/dunamismax/daybyword) |
| **Support** | support@daybyword.com |

## Status

**Version 1.0 is out (3 December 2026, tagged `v1.0.0`).**

- **[The iPhone and iPad app](https://apps.apple.com/us/app/day-by-word/id6829425132)** is free on the US App Store. Choose
  among eight plans (a few questions suggest up to three), start one, and
  see today's reading on Today, on your Home Screen and Lock Screen, and in
  a reminder if you ask for one. Mark it read, take that back, ask Siri.
  Progress keeps the record and each plan's history, where a plan's
  reading days or finish date can change without starting over. A week
  prints, and the next four weeks go to your calendar. Everything stays on
  the device.
- **[daybyword.com](https://daybyword.com)** does the same in a browser. It
  installs as a web app and opens offline, and your progress is kept in
  your own browser; the server keeps none of it. Export your record from
  either, and import it into the other.
- **The eight plans are Day by Word's own** ([docs/plans.md](docs/plans.md)),
  each worked out from a documented rule and checked by the compiler. The
  reading rules are one specification ([docs/engine.md](docs/engine.md))
  with a Swift and a TypeScript runtime held to the same cases.
- **Next:** version 1.1 ([BUILD.md](BUILD.md)): the web working out
  your reading in the browser, so your record never leaves it, and checks
  on more devices; then church calendars and historic plans, optional
  backup and sync, and more ways to read ([docs/roadmap.md](docs/roadmap.md)).

## What it does

- **Help you choose.** A few practical questions, then two or three
  suitable plans with honest workloads, sample weeks, and the reasons each
  fits, instead of a wall of hundreds.
- **Show today at a glance.** The next reading, set large enough to read
  from across a desk, with *Open in YouVersion*, *Copy reference*, and
  *Mark read*, also on the Lock Screen, in widgets, and in the reminder
  itself.
- **Respect the kind of plan.** *Continue at my pace*, *Work toward a finish
  date*, or *Follow the calendar*: a sequential plan moves after a holiday,
  and a calendar plan keeps its dates.
- **Make returning normal.** After missed days you get a welcome and real
  choices, each previewed before anything changes. History is never
  rewritten.
- **Be trustworthy.** Every plan states its source, coverage, workload, and
  limitations, and every reference is checked by the compiler.
- **Stay private.** The app works offline without an account, the web keeps
  your progress in your own browser, and export and deletion are there at
  any time.

## What it is not

- **Not a Bible.** It never shows Scripture text, only references, and it
  opens your own Bible app or leaves you with your paper one.
- **Not a scorecard.** No badges, points, leaderboards, countdowns, or
  "you're falling behind" messages. A streak is optional, off by default,
  and never in charge. A missed day is simply a day.
- **Not watching you.** No ads, analytics, tracking, or data sales, ever.
- **No AI features.** No generative models, chat, or AI recommendations.
- **Not a church or a publisher.** It speaks for no tradition, describes
  each one in its own terms, and takes no side on questions Christians
  dispute.

## Milestones

| Milestone | What it delivers |
|---|---|
| M0 Stack alignment | The web and server on SvelteKit and PostgreSQL, the native app kept as it is (done) |
| M1 Foundation | References, the catalog compiler, the reading engine, and daybyword.com deployed (done) |
| M2 First light | Three plans, Today, marking, reminders, and the return flow, on TestFlight and the web (done) |
| M3 Version 1.0 | Choosing a plan, the eight-plan launch catalog, progress, widgets, print, the installable web app, legal pages, importing a record, changing a schedule, and launch (done, December 2026) |
| M4 Version 1.1 | The web's reading rules in the browser, checks on more devices, and the operations routine (under way) |
| After 1.1 | Church calendars and historic plans, optional accounts and sync, more Bible apps, groups, and more ([docs/roadmap.md](docs/roadmap.md)) |

## Technology

| Layer | Choice | In the checkout today |
|---|---|---|
| Web | SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4 on `@sveltejs/adapter-node` | Every page server-rendered; interaction is small same-origin scripts, with no SvelteKit client runtime yet (E38, E63) |
| Server data | PostgreSQL 18 with Drizzle ORM and reviewed SQL migrations | Public catalog data only; no reader records on the server at 1.0 |
| Native | SwiftUI and Observation on Swift 6.4.2, iOS and iPadOS 26 or later, WidgetKit | Choosing and starting a plan, Today and marking, Progress and each plan's history, reminders, widgets, Siri and Shortcuts, a printable week, and calendar export |
| Local native data | SQLite through `ReadingData`, bundled read-only catalog | Catalog reader, and the reader's journal in one SQLite file on the device (E47) |
| Reading rules | One specification ([docs/engine.md](docs/engine.md)), a Swift and a TypeScript runtime held to the same JSON cases | Both runtimes pass the same cases: references, verse sets, workload, civil dates, the journal, the three schedule behaviors, reminders, and the welcome back |
| Catalog | Plain-text plan sources, compiled and checked by a Swift tool that refuses unverified references and uncleared sources | Eight original plans, each reviewed and cleared ([docs/rights-audit.md](docs/rights-audit.md)) |
| Hosting | `daybyword-web.service` on the host's Node and PostgreSQL 18, behind its Caddy; each release checked as a candidate before it serves; nightly `pg_dump` and monthly restore checks, and the host's daily encrypted backup of the database | Live |

The apps call the server only over HTTPS; nothing outside the server
connects to PostgreSQL. The full stack decision is D42 in BUILD.md, and
the engineering reasons are in [docs/decisions.md](docs/decisions.md).

## Repository layout

```
AGENTS.md  BUILD.md  BUILD-HISTORY.md  README.md  LICENSE  Makefile
apple/                    the iPhone and iPad app: project.yml (XcodeGen), App/, Widgets/, tests, Config/
web/                      daybyword.com: SvelteKit routes, components, the TypeScript engine, Drizzle schema and migrations
Packages/ReadingEngine/   the Swift engine: references, verse sets, workload, the journal, and the scheduling rules
Packages/ReadingData/     SQLite wrapper, catalog reader, and the journal store for the app
Packages/CatalogCompiler/ the `catalog` tool that builds and exports the catalog
catalog/                  plan sources, scripture data (book registry, versification), and SOURCES.md (rights)
tests/fixtures/           the shared cases both engines must pass, and the web's address contract
deploy/                   systemd units and timers, Caddy site file, build, deploy, check and backup scripts
design/                   Morning's design tokens, mockups, image prompts, and the owner's artwork
docs/                     product rules, design, engine, catalog, editorial, deployment, release, decisions
scripts/                  helpers behind the Makefile
.github/workflows/        CI, run by hand (D31)
```

## Working on it

| To work on | Start here |
|---|---|
| What every screen must and must not do | [docs/product.md](docs/product.md), [docs/design.md](docs/design.md) |
| Reading rules | [docs/engine.md](docs/engine.md), then [tests/fixtures/](tests/fixtures/) |
| The engine in Swift and in TypeScript | [Packages/ReadingEngine/](Packages/ReadingEngine/), [web/src/lib/domain/](web/src/lib/domain/) |
| Plans, sources, and rights | [docs/catalog-format.md](docs/catalog-format.md), [docs/plans.md](docs/plans.md), [docs/editorial.md](docs/editorial.md), [catalog/SOURCES.md](catalog/SOURCES.md) |
| Web pages and the app API | [web/src/routes/](web/src/routes/), [docs/urls.md](docs/urls.md), [docs/web.md](docs/web.md), [docs/browsers.md](docs/browsers.md) |
| The server database | [web/src/lib/server/db/](web/src/lib/server/db/), [web/drizzle/](web/drizzle/) |
| The native app | [apple/](apple/), [docs/release.md](docs/release.md) |
| The live host | [docs/deploy.md](docs/deploy.md), [deploy/](deploy/) |

### Quick start

```sh
make check       # the gate before every commit: lint, web, catalog, packages, app tests, String Catalog
make serve-web   # the SvelteKit production build at http://localhost:8080
make run         # build, boot the newest iPhone simulator, install, and launch the app
make check-full  # check, the engine cases in Firefox, both tours in light and dark (the web in Firefox, Chrome and Safari), and Linux
```

`make help` lists every target. Others worth knowing: `make check-web` (the
web gate alone), `make test-db` (migrations, catalog import, and roles on a
throwaway PostgreSQL 18), `make tour-web` and `make tour-app`, `make
app-store-screenshots` ([docs/app-store/](docs/app-store/README.md)), `make
test-linux`, `make format`, and `make archive` and
`make testflight` ([docs/release.md](docs/release.md)). Set `SIM_DEVICE` to
choose a simulator and `PORT` to serve elsewhere.

### Prerequisites

`make check` refuses any Swift, Node, or pnpm version other than the pinned
one. Confirmed on the owner's Mac (macOS 27.2, Apple silicon):

| Tool | Version | Needed for |
|---|---|---|
| Xcode | 27.2 (27B52), with Swift 6.4.2 (`.swift-version`) and an iOS 27 simulator with an iPhone | everything Swift; its `swift format` formats and lints. Xcode 27 calls the simulator app DeviceHub |
| XcodeGen | 2.46.0 (`brew install xcodegen`) | generating the Xcode project |
| Node | 26.13.1 (`.node-version`), the version the server runs | the web workspace; install from nodejs.org or a version manager that reads `.node-version` |
| pnpm | 12.18.0 (`packageManager` in `web/package.json`), a native executable; no Corepack | `make web-install` runs `pnpm install --frozen-lockfile` |
| PostgreSQL | 18, server binaries on the PATH (`brew install postgresql@18`) | `make test-db`, `make serve-web`, the production tests and the web tour, each of which starts and deletes its own throwaway cluster; `scripts/with-postgres.sh` finds Homebrew's 18 when another major comes first |
| python3 | any Python 3 (the Command Line Tools include one) | `scripts/sim-destination.sh`, `scripts/app-store-screenshots.sh` |
| curl | any | `scripts/web-smoke.sh` |
| Firefox and geckodriver | Firefox 160, geckodriver 0.37.1 (`brew install geckodriver`) | `make tour-web` and `make test-domain-browser` in `check-full` |
| Safari | Safari 27.2 with Developer › "Allow remote automation" on (the owner's setting); its `safaridriver` is part of macOS | `make tour-web` in `check-full`, in a visible window |
| Google Chrome | Chrome 157, in /Applications (no chromedriver: the tour speaks its DevTools protocol, E60) | `make tour-web` in `check-full`, with phone widths |
| Docker with Compose v2 | Docker Desktop, or Colima (`brew install colima docker docker-compose`, then `colima start`) | `make test-linux`; the first run downloads Ubuntu 24.04 and the pinned Swift toolchain (about 1 GB) |

For device builds and TestFlight only: Xcode signed in to the owner's Apple
Developer account, and `apple/Config/Secrets.xcconfig` with the team ID
(copy `Secrets.example.xcconfig`; see [docs/release.md](docs/release.md)).
Python, uv, and ruff are not needed unless a utility comes to need Python.
SvelteKit, Vite, and Tailwind send no telemetry.

## How it is built

The owner decides the product. AI coding agents do the engineering, the
catalog research, and the deployment, working under [AGENTS.md](AGENTS.md)
and ticking off [BUILD.md](BUILD.md) as they go. That is how the code is
written, not a feature: Day by Word itself has no AI features (D23).

## License

All rights reserved by the owner (BUILD.md D4; see [LICENSE](LICENSE)).
The source is published to be read, not reused. Plans, data, and fonts keep
their own rights, recorded in [catalog/SOURCES.md](catalog/SOURCES.md).
