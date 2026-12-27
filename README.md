# Shayan's Personal Command Centre 2027

A local-first life planner built as a faithful functional and visual recreation of the reference daily planner (`https://krishnagangwal-dailyplanner.netlify.app/`), personalized for **Shayan Chakraborty**'s 2027 goals, schedule phases, and academic/career priorities in Kolkata (`Asia/Kolkata`, `INR ₹`).

## Running Locally

```bash
npm install
npm run dev
```

Build for production & run tests:

```bash
npm run build
npm test
```

## Implemented Modules (11 Tabs)

1. **Today (`#today`)** — Hero card with animated 5-stone SVG pebble cairn, overall completion %, 5 breakdown bars, editable day label, 7-day week strip, 3 category summary cards (`Work`, `Fitness`, `Self-care`), daily schedule timeline (`+ Add block`, phase-aware `Use for new days`), trackers (`Water`, `Supplements`, `Mood`, `Energy`), `Coming up`, `Tasks & reminders`, and 7-day `Habits` grid.
2. **Work (`#work`)** — Day navigator, `Plan for the day (Top 3)`, Pomodoro `Focus timer` (`15/25/45/60` presets, live countdown), and `Projects` with priority cycler and Top-3 star toggles.
3. **Calendar (`#calendar`)** — `Month` and `Week` views, click-any-day jump to Today, `Add event`, and `Events this month`.
4. **Groceries (`#groceries`)** — Grouped grocery checklist with inline quantity editing and `Clear checked`, plus 7×3 weekly `Meal plan`.
5. **Self-care (`#self`)** — `Morning routine` and `Evening routine` with date-scoped steps (`from`/`until` phase transition on Jan 19, 2027), `Supplements`, and 7-day `Mood & energy` grouped bar chart.
6. **Fitness (`#fitness`)** — Weekly minutes/completion/Today KPIs, `Workout log`, and 8-week `Workouts per week` bar chart.
7. **Notebook (`#notes`)** — Live-saving notes with search, timestamps, and structured 2027 matrices (SOC skills, SQLiteVerify attendance log, 5-subject Banking log, MSc timetable).
8. **Money (`#money`)** — Multi-currency selector (`₹ INR`, `$ USD`, `€ EUR`), monthly budget/income overrides, `Expenses`, `Where it went` ranked category bars, and `Bills & subscriptions`. Starts unpopulated (`₹0`) with zero fabricated financial figures.
9. **Goals (`#goals`)** — Interactive progress sliders, milestone checklists syncing `%`, countdowns, and inline milestone creation.
10. **Vision Board (`#vision`)** — Masonry grid (`Normal`, `Tall`, `Wide`) with text affirmations, image/emoji cards, and 6 gradient presets.
11. **Assistant (`#assistant`)** — Offline rule-based command parser (`plan my day`, `what's left today?`, `add task ...`, `remind me to ...`, `add event ...`, `add ... to groceries`, `spent ... on ...`, `note: ...`, `drank N glasses of water`, `mood N, energy N`, `done ...`, `start timer N`, `help`).

## JSON Backup Schema (`v: 1`)

Exported as `life-planner-YYYY-MM-DD.json` and stored in `localStorage` under `shayan-command-centre-2027-v1`:

- `v`: `1`
- `fresh`: boolean
- `settings`: `{ name, lang, theme, currency, water, cats: { work, fitness, self, home, personal }, started, demo, backup }`
- `tasks`: `[{ id, title, date, time, cat, project, pri, done, top }]`
- `projects`: `[{ id, name }]`
- `days`: `{ [YYYY-MM-DD]: { label, water, wg, mood, energy, supps, rt, pomo, sched } }`
- `template`: Phase 1 (`2027-01-01`..`2027-01-18`) default schedule blocks
- `templatePhase2`: Phase 2 (`2027-01-19`..`2027-12-31`) default schedule blocks
- `routines`: `{ morning: [...], evening: [...] }` (with `from` and `until` effective dates)
- `supps`, `habits`, `habitLog`, `events`, `groceries`, `meals`, `workouts`, `notes`, `money`, `goals`, `vision`, `chat`, `timer`
