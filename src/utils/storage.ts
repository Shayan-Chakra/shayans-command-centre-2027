import {
  BillItem,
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
  WorkoutItem,
} from '../types/planner';
import { getKolkataTodayKey } from './dates';
import { createBlankPlanner, createSeed2027Planner } from '../data/seed2027';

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

function normalizeTemplate(raw: unknown, fallback: ScheduleTemplateItem[]): ScheduleTemplateItem[] {
  if (!Array.isArray(raw) || raw.length === 0) return fallback.map((x) => ({ ...x }));
  const cleaned = raw
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .map((x) => ({
      time: asStr(x.time, '09:00'),
      title: asStr(x.title, 'Block').trim() || 'Block',
    }));
  return cleaned.length > 0 ? cleaned : fallback.map((x) => ({ ...x }));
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
            .map((x, idx) => ({
              id: asStr(x.id, `b-${idx}`),
              time: asStr(x.time, '09:00'),
              title: asStr(x.title, 'Block'),
              done: asBool(x.done, false),
            }))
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
  const templatePhase2 = obj.templatePhase2
    ? normalizeTemplate(obj.templatePhase2, template)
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

export function loadStoredPlanner(): PlannerData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const normalized = normalizePlannerData(parsed);
      if (normalized) return normalized;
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
