import {
  BillItem,
  BlockKind,
  CalendarEvent,
  CategoryId,
  DayData,
  ExpenseCategory,
  ExpenseItem,
  GoalItem,
  GroceryCategory,
  GroceryItem,
  HabitItem,
  PlannerData,
  PlannerProject,
  PlannerTask,
  RoutineStep,
  ScheduleBlock,
  ScheduleTemplateItem,
  SupplementItem,
  VisionItem,
  WeekdayKey,
  WorkoutItem,
} from '../types/planner';
import { getKolkataTodayKey, WEEKDAY_KEYS } from './dates';
import { buildDefaultScheduleForDate } from './calculations';
import {
  CURRENT_MIGRATION_VERSION,
  PHASE1_TEMPLATE,
  PHASE2_TEMPLATE,
  PHASE2_TEMPLATES_BY_WEEKDAY,
  createBlankPlanner,
  createSeed2027Planner,
} from '../data/seed2027';

export { CURRENT_MIGRATION_VERSION };

export const STORAGE_KEY = 'shayan-command-centre-2027-v1';

const VALID_CATS: CategoryId[] = ['work', 'fitness', 'self', 'home', 'personal'];
const VALID_GROCERY_CATS: GroceryCategory[] = ['Produce', 'Dairy', 'Pantry', 'Other'];
const VALID_EXPENSE_CATS: ExpenseCategory[] = [
  'Food',
  'Transport',
  'Shopping',
  'Home',
  'Health',
  'Fun',
  'Other',
];
const VALID_BLOCK_KINDS: BlockKind[] = [
  'college',
  'study',
  'fitness',
  'rest',
  'meal',
  'travel',
  'career',
  'personal',
  'sleep',
  'break',
];

const LEGACY_V1_PHASE1_SIGNATURE: ReadonlyArray<{ time: string; title: string }> = [
  { time: '07:30', title: 'Wake up, hydrate & morning mobility' },
  { time: '08:15', title: 'Breakfast & calm morning start' },
  { time: '09:00', title: 'Banking 1 (1 hr): Quant — Viral Math & DI' },
  { time: '10:00', title: 'Banking 2 (1 hr): Reasoning Ability' },
  { time: '11:00', title: 'Banking 3 (1 hr): English — Editorial & RC' },
  { time: '12:00', title: 'Banking 4 (1 hr): Banking & General Awareness' },
  { time: '13:15', title: 'Lunch & midday breather' },
  { time: '14:00', title: 'Banking 5 (1 hr): Editable Subject 5' },
  { time: '15:30', title: 'Protected afternoon rest / recovery' },
  { time: '17:00', title: 'SOC Career Prep & Technical Labs (CyberChef / Wazuh)' },
  { time: '18:15', title: 'Physical training / Fitness consistency' },
  { time: '19:30', title: 'Dinner (7:30 PM – 8:00 PM)' },
  { time: '20:15', title: 'Partner time, family & personal rest' },
  { time: '22:00', title: 'Unwind, review tomorrow & sleep' },
];

const LEGACY_V1_PHASE2_SIGNATURE: ReadonlyArray<{ time: string; title: string }> = [
  { time: '07:00', title: 'Banking 1 (1 hr): Quant — Viral Math & DI' },
  { time: '08:00', title: 'Banking 2 (1 hr): Reasoning Ability' },
  { time: '09:00', title: 'Breakfast & MSc college prep' },
  { time: '10:00', title: 'MSc Digital Forensics — College Classes (Editable)' },
  { time: '13:30', title: 'College Finish & Return to PG (~2:00 PM · Editable)' },
  { time: '14:00', title: 'Lunch & settle in at PG' },
  { time: '14:30', title: 'Banking 3 (1 hr): English — Editorial & RC' },
  { time: '15:30', title: 'Protected Afternoon Nap & Recovery (3:30–5:00 PM)' },
  { time: '17:00', title: 'SQLiteVerify Research (5:00–6:00 PM · Attendance pending)' },
  { time: '18:15', title: 'Physical training / Fitness consistency' },
  { time: '19:30', title: 'Dinner (7:30 PM – 8:00 PM)' },
  { time: '20:00', title: 'Banking 4 (1 hr): Banking & General Awareness' },
  { time: '21:00', title: 'Banking 5 (1 hr): Editable Subject 5' },
  { time: '22:00', title: 'Partner time, mental peace & sleep prep' },
];

const LEGACY_V1_TITLES = new Set<string>([
  ...LEGACY_V1_PHASE1_SIGNATURE.map((item) => item.title),
  ...LEGACY_V1_PHASE2_SIGNATURE.map((item) => item.title),
]);

const LEGACY_V1_HABIT_NAMES: Record<string, string> = {
  'h-b1': 'Banking 1 (1h): Quant · Viral Math & DI',
  'h-b2': 'Banking 2 (1h): Reasoning Ability',
  'h-b3': 'Banking 3 (1h): English · Editorial & RC',
  'h-b4': 'Banking 4 (1h): Banking & General Awareness',
  'h-fit': 'Physical training consistency',
};

const LEGACY_V1_HB5_NAME = 'Banking 5 (1h): Editable Subject 5';

const LEGACY_V1_MORNING_STEPS: Record<string, string> = {
  'm-p1-0': 'Drink a glass of water',
  'm-p1-1': 'Morning mobility & sunlight',
  'm-p1-2': 'Calm breakfast',
  'm-p1-3': 'Review today’s 5 banking slots & SOC priority',
  'm-p2-0': 'Drink a glass of water',
  'm-p2-1': 'Quick morning stretch before Banking 1',
  'm-p2-2': 'Breakfast & pack MSc college kit',
  'm-p2-3': 'Check college end time & PG return buffer',
};

const LEGACY_V1_EVENING_STEPS: Record<string, string> = {
  'e-p1-0': 'Dinner (7:30–8:00 PM)',
  'e-p1-1': 'Partner check-in & unhurried presence',
  'e-p1-2': 'Log banking practice mistakes & pending topics',
  'e-p1-3': 'Phone away & calm sleep prep',
  'e-p2-0': 'Verify SQLiteVerify attendance & progress log',
  'e-p2-1': 'Dinner (7:30–8:00 PM)',
  'e-p2-2': 'Partner time, mental peace & decompression',
  'e-p2-3': 'Pack for tomorrow & sleep',
};

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

function asStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function asNum(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function asBool(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

function normalizeCat(v: unknown, fallback: CategoryId = 'personal'): CategoryId {
  return typeof v === 'string' && (VALID_CATS as string[]).includes(v)
    ? (v as CategoryId)
    : fallback;
}

function normalizeBlockKind(v: unknown): BlockKind | undefined {
  return typeof v === 'string' && (VALID_BLOCK_KINDS as string[]).includes(v)
    ? (v as BlockKind)
    : undefined;
}

function normalizeTemplateItem(x: Record<string, unknown>): ScheduleTemplateItem {
  const endTime = asStr(x.endTime, '').trim();
  const kind = normalizeBlockKind(x.kind);
  return {
    time: asStr(x.time, '09:00'),
    ...(endTime ? { endTime } : {}),
    title: asStr(x.title, 'Block').trim() || 'Block',
    ...(kind ? { kind } : {}),
  };
}

function cloneTemplate(items: ScheduleTemplateItem[]): ScheduleTemplateItem[] {
  return items.map((x) => ({ ...x }));
}

function clonePhase2ByWeekday(): Record<WeekdayKey, ScheduleTemplateItem[]> {
  const out = {} as Record<WeekdayKey, ScheduleTemplateItem[]>;
  for (const wk of WEEKDAY_KEYS) {
    out[wk] = cloneTemplate(PHASE2_TEMPLATES_BY_WEEKDAY[wk]);
  }
  return out;
}

function normalizeTemplate(raw: unknown, fallback: ScheduleTemplateItem[]): ScheduleTemplateItem[] {
  if (!Array.isArray(raw) || raw.length === 0) return cloneTemplate(fallback);
  const cleaned = raw
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .map(normalizeTemplateItem);
  return cleaned.length > 0 ? cleaned : cloneTemplate(fallback);
}

function normalizeWeekdayTemplates(
  raw: unknown
): Record<WeekdayKey, ScheduleTemplateItem[]> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const rawMap = raw as Record<string, unknown>;
  const hasAnyWeekday = WEEKDAY_KEYS.some(
    (wk) => Array.isArray(rawMap[wk]) && rawMap[wk].length > 0
  );
  if (!hasAnyWeekday) return undefined;
  const out = {} as Record<WeekdayKey, ScheduleTemplateItem[]>;
  for (const wk of WEEKDAY_KEYS) {
    out[wk] = normalizeTemplate(rawMap[wk], PHASE2_TEMPLATES_BY_WEEKDAY[wk]);
  }
  return out;
}

export function normalizePlannerData(raw: unknown): PlannerData | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  // Require at least one hallmark planner structure so arbitrary JSON objects are rejected safely.
  const hasSettings = Boolean(obj.settings && typeof obj.settings === 'object');
  const hasCoreArrays =
    Array.isArray(obj.tasks) || Array.isArray(obj.notes) || Array.isArray(obj.events);
  if (!hasSettings && !hasCoreArrays) return null;
  if (obj.v !== undefined && typeof obj.v !== 'number') return null;

  const base = createBlankPlanner();
  const sRaw = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Record<string, unknown>;
  const catsRaw = (sRaw.cats && typeof sRaw.cats === 'object'
    ? sRaw.cats
    : {}) as Record<string, unknown>;

  const cats = { ...base.settings.cats };
  for (const cid of VALID_CATS) {
    const cRaw = catsRaw[cid];
    if (cRaw && typeof cRaw === 'object') {
      const cObj = cRaw as Record<string, unknown>;
      cats[cid] = {
        name: asStr(cObj.name, base.settings.cats[cid].name).slice(0, 20) || base.settings.cats[cid].name,
        color: asStr(cObj.color, base.settings.cats[cid].color),
      };
    }
  }

  const langVal = asStr(sRaw.lang, 'en');
  const themeVal = asStr(sRaw.theme, 'light');
  const currVal = asStr(sRaw.currency, 'INR');

  const tasks: PlannerTask[] = Array.isArray(obj.tasks)
    ? dedupeById(
        obj.tasks
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `t-imp-${idx}`),
            title: asStr(x.title, '').trim() || 'Untitled task',
            date: asStr(x.date, ''),
            time: asStr(x.time, ''),
            cat: normalizeCat(x.cat, 'personal'),
            project: asStr(x.project, ''),
            pri: x.pri === 1 || x.pri === 2 || x.pri === 3 ? x.pri : 2,
            done: asBool(x.done, false),
            top: asBool(x.top, false),
          }))
      )
    : [];

  const projects: PlannerProject[] = Array.isArray(obj.projects)
    ? dedupeById(
        obj.projects
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `p-imp-${idx}`),
            name: asStr(x.name, 'Project').trim() || 'Project',
          }))
      )
    : [];

  const daysRaw =
    obj.days && typeof obj.days === 'object' && !Array.isArray(obj.days)
      ? (obj.days as Record<string, unknown>)
      : {};
  const days: Record<string, DayData> = {};
  for (const [k, v] of Object.entries(daysRaw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== 'object') continue;
    const dObj = v as Record<string, unknown>;
    const sched: ScheduleBlock[] = Array.isArray(dObj.sched)
      ? dedupeById(
          dObj.sched
            .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
            .map((x, idx) => {
              const endTime = asStr(x.endTime, '').trim();
              const kind = normalizeBlockKind(x.kind);
              return {
                id: asStr(x.id, `b-${idx}`),
                time: asStr(x.time, '09:00'),
                ...(endTime ? { endTime } : {}),
                title: asStr(x.title, 'Block'),
                ...(kind ? { kind } : {}),
                done: asBool(x.done, false),
              };
            })
        )
      : [];
    days[k] = {
      label: asStr(dObj.label, ''),
      water: Math.max(0, asNum(dObj.water, 0)),
      wg: Math.max(1, asNum(dObj.wg, asNum(sRaw.water, 6))),
      mood: Math.min(5, Math.max(0, asNum(dObj.mood, 0))),
      energy: Math.min(5, Math.max(0, asNum(dObj.energy, 0))),
      supps:
        dObj.supps && typeof dObj.supps === 'object'
          ? Object.fromEntries(
              Object.entries(dObj.supps as Record<string, unknown>).map(([sk, sv]) => [
                sk,
                Boolean(sv),
              ])
            )
          : {},
      rt:
        dObj.rt && typeof dObj.rt === 'object'
          ? Object.fromEntries(
              Object.entries(dObj.rt as Record<string, unknown>).map(([rk, rv]) => [
                rk,
                Boolean(rv),
              ])
            )
          : {},
      pomo: Math.max(0, asNum(dObj.pomo, 0)),
      sched,
      ...(typeof dObj.legacyCustom === 'boolean' ? { legacyCustom: dObj.legacyCustom } : {}),
    };
  }

  const rRaw = (obj.routines && typeof obj.routines === 'object'
    ? obj.routines
    : {}) as Record<string, unknown>;
  const mapRoutine = (arr: unknown, fallback: RoutineStep[]): RoutineStep[] =>
    Array.isArray(arr)
      ? dedupeById(
          arr
            .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
            .map((x, idx) => ({
              id: asStr(x.id, `r-${idx}`),
              name: asStr(x.name, 'Step'),
              time: asStr(x.time, '08:00'),
              from: asStr(x.from, '2000-01-01'),
              until: asStr(x.until, ''),
            }))
        )
      : fallback;

  const supps: SupplementItem[] = Array.isArray(obj.supps)
    ? dedupeById(
        obj.supps
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `s-${idx}`),
            name: asStr(x.name, 'Supplement'),
            dose: asStr(x.dose, ''),
            time: asStr(x.time, '09:00'),
            from: asStr(x.from, '2000-01-01'),
            until: asStr(x.until, ''),
          }))
      )
    : [];

  const habits: HabitItem[] = Array.isArray(obj.habits)
    ? dedupeById(
        obj.habits
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `h-${idx}`),
            name: asStr(x.name, 'Habit'),
            cat: normalizeCat(x.cat, 'personal'),
          }))
      )
    : base.habits;

  const habitLog: Record<string, Record<string, boolean>> =
    obj.habitLog && typeof obj.habitLog === 'object' && !Array.isArray(obj.habitLog)
      ? Object.fromEntries(
          Object.entries(obj.habitLog as Record<string, unknown>).map(([hk, hv]) => [
            hk,
            hv && typeof hv === 'object'
              ? Object.fromEntries(
                  Object.entries(hv as Record<string, unknown>).map(([dk, dv]) => [
                    dk,
                    Boolean(dv),
                  ])
                )
              : {},
          ])
        )
      : {};

  const events: CalendarEvent[] = Array.isArray(obj.events)
    ? dedupeById(
        obj.events
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `ev-${idx}`),
            title: asStr(x.title, 'Event'),
            date: asStr(x.date, getKolkataTodayKey()),
            time: asStr(x.time, ''),
            cat: normalizeCat(x.cat, 'personal'),
          }))
      )
    : [];

  const groceries: GroceryItem[] = Array.isArray(obj.groceries)
    ? dedupeById(
        obj.groceries
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `g-${idx}`),
            name: asStr(x.name, 'Item'),
            qty: asStr(x.qty, '1'),
            cat: (VALID_GROCERY_CATS as string[]).includes(asStr(x.cat))
              ? (asStr(x.cat) as GroceryCategory)
              : 'Other',
            done: asBool(x.done, false),
          }))
      )
    : [];

  const meals: Record<string, Record<string, string>> =
    obj.meals && typeof obj.meals === 'object' && !Array.isArray(obj.meals)
      ? Object.fromEntries(
          Object.entries(obj.meals as Record<string, unknown>).map(([wk, wv]) => [
            wk,
            wv && typeof wv === 'object'
              ? Object.fromEntries(
                  Object.entries(wv as Record<string, unknown>).map(([ck, cv]) => [
                    ck,
                    asStr(cv, ''),
                  ])
                )
              : {},
          ])
        )
      : {};

  const workouts: WorkoutItem[] = Array.isArray(obj.workouts)
    ? dedupeById(
        obj.workouts
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `w-${idx}`),
            date: asStr(x.date, getKolkataTodayKey()),
            type: asStr(x.type, 'Workout'),
            mins: Math.max(1, asNum(x.mins, 30)),
            time: asStr(x.time, ''),
            done: asBool(x.done, false),
          }))
      )
    : [];

  const notes = Array.isArray(obj.notes)
    ? dedupeById(
        obj.notes
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `n-${idx}`),
            title: asStr(x.title, ''),
            body: asStr(x.body, ''),
            at: asNum(x.at, Date.now()),
          }))
      )
    : [];

  const mRaw = (obj.money && typeof obj.money === 'object'
    ? obj.money
    : {}) as Record<string, unknown>;
  const expenses: ExpenseItem[] = Array.isArray(mRaw.expenses)
    ? dedupeById(
        mRaw.expenses
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `x-${idx}`),
            name: asStr(x.name, 'Expense'),
            amount: Math.max(0, asNum(x.amount, 0)),
            cat: (VALID_EXPENSE_CATS as string[]).includes(asStr(x.cat))
              ? (asStr(x.cat) as ExpenseCategory)
              : 'Other',
            date: asStr(x.date, getKolkataTodayKey()),
          }))
      )
    : [];

  const bills: BillItem[] = Array.isArray(mRaw.bills)
    ? dedupeById(
        mRaw.bills
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `l-${idx}`),
            name: asStr(x.name, 'Bill'),
            amount: Math.max(0, asNum(x.amount, 0)),
            day: Math.min(31, Math.max(1, Math.round(asNum(x.day, 1)))),
            paid:
              x.paid && typeof x.paid === 'object'
                ? Object.fromEntries(
                    Object.entries(x.paid as Record<string, unknown>).map(([pk, pv]) => [
                      pk,
                      Boolean(pv),
                    ])
                  )
                : {},
          }))
      )
    : [];

  const byMonth: Record<string, { income: number; budget: number }> =
    mRaw.byMonth && typeof mRaw.byMonth === 'object' && !Array.isArray(mRaw.byMonth)
      ? Object.fromEntries(
          Object.entries(mRaw.byMonth as Record<string, unknown>)
            .filter(([, mv]) => mv && typeof mv === 'object')
            .map(([mk, mv]) => {
              const mObj = mv as Record<string, unknown>;
              return [
                mk,
                {
                  income: Math.max(0, asNum(mObj.income, 0)),
                  budget: Math.max(0, asNum(mObj.budget, 0)),
                },
              ];
            })
        )
      : {};

  const goals: GoalItem[] = Array.isArray(obj.goals)
    ? dedupeById(
        obj.goals
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => {
            const ms = Array.isArray(x.ms)
              ? dedupeById(
                  x.ms
                    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
                    .map((m, mi) => ({
                      id: asStr(m.id, `m-${idx}-${mi}`),
                      t: asStr(m.t, 'Milestone'),
                      done: asBool(m.done, false),
                    }))
                )
              : [];
            return {
              id: asStr(x.id, `g-${idx}`),
              title: asStr(x.title, 'Goal'),
              date: asStr(x.date, '2027-12-31'),
              cat: normalizeCat(x.cat, 'work'),
              p: Math.min(100, Math.max(0, Math.round(asNum(x.p, 0)))),
              ms,
            };
          })
      )
    : [];

  const vision: VisionItem[] = Array.isArray(obj.vision)
    ? dedupeById(
        obj.vision
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `z-${idx}`),
            url: asStr(x.url, ''),
            type: x.type === 'txt' ? 'txt' : 'img',
            emoji: asStr(x.emoji, '✨'),
            cap: asStr(x.cap, ''),
            g: Math.min(5, Math.max(0, Math.round(asNum(x.g, 0)))),
            text: asStr(x.text, ''),
            size:
              x.size === 'tall' || x.size === 'wide' || x.size === 'normal'
                ? x.size
                : 'normal',
          }))
      )
    : [];

  const chat = Array.isArray(obj.chat) && obj.chat.length > 0
    ? dedupeById(
        obj.chat
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((x, idx) => ({
            id: asStr(x.id, `c-${idx}`),
            who: (x.who === 'u' ? 'u' : 'a') as 'a' | 'u',
            text: asStr(x.text, ''),
          }))
      )
    : base.chat;

  const tRaw = (obj.timer && typeof obj.timer === 'object'
    ? obj.timer
    : {}) as Record<string, unknown>;
  const mins = Math.min(180, Math.max(1, Math.round(asNum(tRaw.mins, 25))));

  const template = normalizeTemplate(obj.template, base.template);
  const templatePhase2 =
    Array.isArray(obj.templatePhase2) && obj.templatePhase2.length > 0
      ? normalizeTemplate(obj.templatePhase2, template)
      : undefined;
  const templatePhase2ByWeekday = normalizeWeekdayTemplates(obj.templatePhase2ByWeekday);
  const migrationVersion =
    typeof obj.migrationVersion === 'number' && Number.isFinite(obj.migrationVersion)
      ? obj.migrationVersion
      : undefined;

  return {
    v: 1,
    fresh: asBool(obj.fresh, false),
    settings: {
      name: asStr(sRaw.name, 'Shayan').slice(0, 40) || 'Shayan',
      lang: langVal === 'hi' || langVal === 'es' ? langVal : 'en',
      theme: themeVal === 'dark' ? 'dark' : 'light',
      currency: currVal === 'USD' || currVal === 'EUR' ? currVal : 'INR',
      water: Math.min(16, Math.max(1, Math.round(asNum(sRaw.water, 6)))),
      cats,
      started: asStr(sRaw.started, getKolkataTodayKey()),
      demo: asBool(sRaw.demo, false),
      backup: asStr(sRaw.backup, getKolkataTodayKey()),
    },
    tasks,
    projects,
    days,
    template,
    ...(templatePhase2 ? { templatePhase2 } : {}),
    ...(templatePhase2ByWeekday ? { templatePhase2ByWeekday } : {}),
    ...(migrationVersion !== undefined ? { migrationVersion } : {}),
    routines: {
      morning: mapRoutine(rRaw.morning, base.routines.morning),
      evening: mapRoutine(rRaw.evening, base.routines.evening),
    },
    supps,
    habits,
    habitLog,
    events,
    groceries,
    meals,
    workouts,
    notes,
    money: {
      income: Math.max(0, asNum(mRaw.income, 0)),
      budget: Math.max(0, asNum(mRaw.budget, 0)),
      byMonth,
      expenses,
      bills,
    },
    goals,
    vision,
    chat,
    timer: {
      mins,
      left: Math.max(0, asNum(tRaw.left, mins * 60)),
      end: asNum(tRaw.end, 0),
      st: tRaw.st === 'run' || tRaw.st === 'pause' ? tRaw.st : 'idle',
    },
  };
}

export type BackupParseResult =
  | {
      ok: true;
      data: PlannerData;
      summary: { tasks: number; notes: number; events: number };
    }
  | {
      ok: false;
      error: string;
    };

export function parseAndValidateBackup(rawText: string): BackupParseResult {
  try {
    const parsed = JSON.parse(rawText);
    const normalized = normalizePlannerData(parsed);
    if (!normalized) {
      return {
        ok: false,
        error: 'That file is not a planner backup, so nothing was changed.',
      };
    }
    normalized.fresh = false;
    normalized.settings.demo = false;
    return {
      ok: true,
      data: normalized,
      summary: {
        tasks: normalized.tasks.length,
        notes: normalized.notes.length,
        events: normalized.events.length,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'That file is not a planner backup, so nothing was changed.',
    };
  }
}

function matchesLegacySignature(
  items: Array<{ time: string; endTime?: string; title: string; kind?: BlockKind }>,
  sig: ReadonlyArray<{ time: string; title: string }>
): boolean {
  if (items.length !== sig.length) return false;
  return items.every(
    (item, idx) =>
      !item.endTime &&
      !item.kind &&
      item.time === sig[idx].time &&
      item.title === sig[idx].title
  );
}

function normalizeRoutineText(text: string): string {
  return text.replace(/\u2019/g, "'");
}

function migrateDayRecord(
  day: DayData,
  dateKey: string,
  nextBase: PlannerData
): DayData {
  if (day.sched.length === 0) {
    return { ...day };
  }

  const isUntouchedLegacy =
    matchesLegacySignature(day.sched, LEGACY_V1_PHASE1_SIGNATURE) ||
    matchesLegacySignature(day.sched, LEGACY_V1_PHASE2_SIGNATURE);
  const hasCompletedBlock = day.sched.some((b) => b.done);

  if (isUntouchedLegacy && !hasCompletedBlock) {
    const { legacyCustom: _drop, ...restDay } = day;
    return {
      ...restDay,
      sched: buildDefaultScheduleForDate(nextBase, dateKey),
    };
  }

  const hasLegacyContent = day.sched.some(
    (b) => LEGACY_V1_TITLES.has(b.title) || !b.endTime
  );
  const { legacyCustom: _prevFlag, ...restDay } = day;
  return hasLegacyContent ? { ...restDay, legacyCustom: true } : restDay;
}

function migrateRoutineSteps(
  steps: RoutineStep[],
  legacyNames: Record<string, string>,
  v2Steps: RoutineStep[]
): RoutineStep[] {
  const v2ById = new Map(v2Steps.map((s) => [s.id, s]));
  return steps.map((step) => {
    const legacyName = legacyNames[step.id];
    const v2Step = v2ById.get(step.id);
    if (
      legacyName &&
      v2Step &&
      normalizeRoutineText(step.name) === normalizeRoutineText(legacyName)
    ) {
      return { ...v2Step };
    }
    return step;
  });
}

export function migratePlannerData(data: PlannerData): PlannerData {
  if ((data.migrationVersion ?? 0) >= CURRENT_MIGRATION_VERSION) {
    return data;
  }

  const freshSeed = createSeed2027Planner();

  const nextTemplate = matchesLegacySignature(data.template, LEGACY_V1_PHASE1_SIGNATURE)
    ? cloneTemplate(PHASE1_TEMPLATE)
    : data.template;

  const isLegacyOrMissingPhase2 =
    !data.templatePhase2 ||
    data.templatePhase2.length === 0 ||
    matchesLegacySignature(data.templatePhase2, LEGACY_V1_PHASE2_SIGNATURE);
  const nextTemplatePhase2 = isLegacyOrMissingPhase2
    ? cloneTemplate(PHASE2_TEMPLATE)
    : data.templatePhase2;

  const nextTemplatePhase2ByWeekday = clonePhase2ByWeekday();
  if (data.templatePhase2ByWeekday) {
    for (const wk of WEEKDAY_KEYS) {
      const existing = data.templatePhase2ByWeekday[wk];
      if (existing && existing.length > 0) {
        nextTemplatePhase2ByWeekday[wk] = existing;
      }
    }
  }

  const nextBase: PlannerData = {
    ...data,
    template: nextTemplate,
    templatePhase2: nextTemplatePhase2,
    templatePhase2ByWeekday: nextTemplatePhase2ByWeekday,
  };

  const nextDays: Record<string, DayData> = {};
  for (const [dk, day] of Object.entries(data.days)) {
    nextDays[dk] = migrateDayRecord(day, dk, nextBase);
  }

  const v2HabitsById = new Map(freshSeed.habits.map((h) => [h.id, h]));
  const nextHabits: HabitItem[] = [];
  for (const habit of data.habits) {
    if (habit.id === 'h-b5') {
      const log = data.habitLog['h-b5'];
      const hasLoggedEntries = Boolean(log && Object.values(log).some(Boolean));
      if (habit.name === LEGACY_V1_HB5_NAME && !hasLoggedEntries) {
        continue;
      }
      nextHabits.push(habit);
      continue;
    }
    const legacyName = LEGACY_V1_HABIT_NAMES[habit.id];
    const v2Habit = v2HabitsById.get(habit.id);
    if (legacyName && v2Habit && habit.name === legacyName) {
      nextHabits.push({ ...habit, name: v2Habit.name });
    } else {
      nextHabits.push(habit);
    }
  }

  return {
    ...nextBase,
    days: nextDays,
    habits: nextHabits,
    routines: {
      morning: migrateRoutineSteps(
        data.routines.morning,
        LEGACY_V1_MORNING_STEPS,
        freshSeed.routines.morning
      ),
      evening: migrateRoutineSteps(
        data.routines.evening,
        LEGACY_V1_EVENING_STEPS,
        freshSeed.routines.evening
      ),
    },
    migrationVersion: CURRENT_MIGRATION_VERSION,
  };
}

export function loadStoredPlanner(): PlannerData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const normalized = normalizePlannerData(parsed);
      if (normalized) {
        if ((normalized.migrationVersion ?? 0) < CURRENT_MIGRATION_VERSION) {
          const migrated = migratePlannerData(normalized);
          saveStoredPlanner(migrated);
          return migrated;
        }
        return normalized;
      }
    }
  } catch {
    // Fallback cleanly to initial personalized 2027 planner if storage is unavailable or corrupted
  }
  return createSeed2027Planner();
}

export function saveStoredPlanner(data: PlannerData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function buildExportPayload(data: PlannerData): string {
  const payload: PlannerData = {
    ...data,
    settings: {
      ...data.settings,
      backup: getKolkataTodayKey(),
    },
  };
  return JSON.stringify(payload, null, 2);
}
