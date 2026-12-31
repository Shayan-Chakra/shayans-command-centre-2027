import {
  CurrencyCode,
  DayData,
  PlannerData,
  RoutineStep,
  ScheduleBlock,
  ScheduleTemplateItem,
  SupplementItem,
} from '../types/planner';
import { PHASE2_TEMPLATES_BY_WEEKDAY } from '../data/seed2027';
import { getWeekdayKey, isPhase2Date, isWithinRange } from './dates';

export function getTemplateForDate(data: PlannerData, dateKey: string): ScheduleTemplateItem[] {
  if (isPhase2Date(dateKey)) {
    const weekday = getWeekdayKey(dateKey);
    const weekdayTemplate = data.templatePhase2ByWeekday?.[weekday];
    if (weekdayTemplate && weekdayTemplate.length > 0) {
      return weekdayTemplate;
    }
    if (data.templatePhase2 && data.templatePhase2.length > 0) {
      return data.templatePhase2;
    }
    return PHASE2_TEMPLATES_BY_WEEKDAY[weekday];
  }
  return data.template;
}

export function buildDefaultScheduleForDate(data: PlannerData, dateKey: string): ScheduleBlock[] {
  const tpl = getTemplateForDate(data, dateKey);
  return tpl.map((item, idx) => ({
    id: `b${idx}`,
    time: item.time,
    ...(item.endTime ? { endTime: item.endTime } : {}),
    title: item.title,
    ...(item.kind ? { kind: item.kind } : {}),
    done: false,
  }));
}

export function getDaySnapshot(data: PlannerData, dateKey: string): DayData {
  const existing = data.days[dateKey];
  if (existing) {
    return {
      label: existing.label ?? '',
      water: existing.water ?? 0,
      wg: existing.wg || data.settings.water || 6,
      mood: existing.mood ?? 0,
      energy: existing.energy ?? 0,
      supps: existing.supps ?? {},
      rt: existing.rt ?? {},
      pomo: existing.pomo ?? 0,
      sched:
        existing.sched && existing.sched.length > 0
          ? existing.sched
          : buildDefaultScheduleForDate(data, dateKey),
      ...(existing.legacyCustom !== undefined ? { legacyCustom: existing.legacyCustom } : {}),
    };
  }
  return {
    label: '',
    water: 0,
    wg: data.settings.water || 6,
    mood: 0,
    energy: 0,
    supps: {},
    rt: {},
    pomo: 0,
    sched: buildDefaultScheduleForDate(data, dateKey),
  };
}

export function getActiveRoutines(
  data: PlannerData,
  dateKey: string
): { morning: RoutineStep[]; evening: RoutineStep[] } {
  return {
    morning: data.routines.morning.filter((r) => isWithinRange(dateKey, r.from, r.until)),
    evening: data.routines.evening.filter((r) => isWithinRange(dateKey, r.from, r.until)),
  };
}

export function getActiveSupplements(data: PlannerData, dateKey: string): SupplementItem[] {
  return data.supps.filter((s) => isWithinRange(dateKey, s.from, s.until));
}

export interface DayBreakdownItem {
  key: 'trackers' | 'work' | 'wellness' | 'schedule' | 'homePersonal';
  done: number;
  total: number;
  color: string;
}

export interface DayScore {
  pct: number;
  doneTotal: number;
  allTotal: number;
  items: DayBreakdownItem[];
  workPct: number;
  fitnessPct: number;
  selfPct: number;
  litStones: number;
}

export function computeDayScore(data: PlannerData, dateKey: string): DayScore {
  const day = getDaySnapshot(data, dateKey);
  const activeSupps = getActiveSupplements(data, dateKey);
  const activeRt = getActiveRoutines(data, dateKey);

  // Trackers
  const waterGoal = Math.max(1, day.wg || data.settings.water || 6);
  const waterDone = Math.min(day.water, waterGoal);
  const suppsDone = activeSupps.filter((s) => Boolean(day.supps[s.id])).length;
  const moodDone = day.mood > 0 ? 1 : 0;
  const energyDone = day.energy > 0 ? 1 : 0;
  const trackersDone = waterDone + suppsDone + moodDone + energyDone;
  const trackersTotal = waterGoal + activeSupps.length + 2;

  // Work tasks
  const workTasks = data.tasks.filter((t) => t.date === dateKey && t.cat === 'work');
  const workDone = workTasks.filter((t) => t.done).length;
  const workTotal = workTasks.length;

  // Wellness: workouts on date + morning/evening routines + fitness/self tasks on date
  const dayWorkouts = data.workouts.filter((w) => w.date === dateKey);
  const workoutsDone = dayWorkouts.filter((w) => w.done).length;
  const allRt = [...activeRt.morning, ...activeRt.evening];
  const rtDone = allRt.filter((r) => Boolean(day.rt[r.id])).length;
  const wellnessTasks = data.tasks.filter(
    (t) => t.date === dateKey && (t.cat === 'fitness' || t.cat === 'self')
  );
  const wellnessTasksDone = wellnessTasks.filter((t) => t.done).length;
  const wellnessDone = workoutsDone + rtDone + wellnessTasksDone;
  const wellnessTotal = dayWorkouts.length + allRt.length + wellnessTasks.length;

  // Schedule
  const schedDone = day.sched.filter((b) => b.done).length;
  const schedTotal = day.sched.length;

  // Home & personal
  const hpTasks = data.tasks.filter(
    (t) => t.date === dateKey && (t.cat === 'home' || t.cat === 'personal')
  );
  const hpDone = hpTasks.filter((t) => t.done).length;
  const hpTotal = hpTasks.length;

  const items: DayBreakdownItem[] = [
    { key: 'trackers', done: trackersDone, total: trackersTotal, color: 'var(--personal)' },
    { key: 'work', done: workDone, total: workTotal, color: 'var(--work)' },
    { key: 'wellness', done: wellnessDone, total: wellnessTotal, color: 'var(--self)' },
    { key: 'schedule', done: schedDone, total: schedTotal, color: 'var(--fitness)' },
  ];
  if (hpTotal > 0) {
    items.push({ key: 'homePersonal', done: hpDone, total: hpTotal, color: 'var(--home)' });
  }

  const doneTotal = items.reduce((sum, i) => sum + i.done, 0);
  const allTotal = items.reduce((sum, i) => sum + i.total, 0);
  const pct = allTotal > 0 ? Math.round((doneTotal / allTotal) * 100) : 0;

  const workPct = workTotal > 0 ? Math.round((workDone / workTotal) * 100) : 0;
  const fitnessTotal = dayWorkouts.length;
  const fitnessPct = fitnessTotal > 0 ? Math.round((workoutsDone / fitnessTotal) * 100) : 0;
  const selfPct = allRt.length > 0 ? Math.round((rtDone / allRt.length) * 100) : 0;

  // 5 pebbles illuminate at 1%, 25%, 50%, 75%, 95%
  const thresholds = [1, 25, 50, 75, 95];
  const litStones = thresholds.filter((th) => pct >= th).length;

  return {
    pct,
    doneTotal,
    allTotal,
    items,
    workPct,
    fitnessPct,
    selfPct,
    litStones,
  };
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const symbol = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : '$';
  const absVal = Math.abs(Math.round(amount));
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const formatted = new Intl.NumberFormat(locale).format(absVal);
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function computeMonthlyMoney(data: PlannerData, monthKey: string) {
  const override = data.money.byMonth[monthKey];
  const income = override ? override.income : data.money.income;
  const budget = override ? override.budget : data.money.budget;

  const monthExpenses = data.money.expenses
    .filter((e) => e.date.startsWith(monthKey))
    .sort((a, b) => b.date.localeCompare(a.date));

  const paidBills = data.money.bills.filter((b) => Boolean(b.paid[monthKey]));
  const billsTotal = paidBills.reduce((s, b) => s + b.amount, 0);
  const expensesTotal = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const spent = billsTotal + expensesTotal;
  const left = income - spent;
  const budgetPct = budget > 0 ? Math.round((spent / budget) * 100) : 0;

  const categoryTotals: Record<string, number> = {};
  if (billsTotal > 0) {
    categoryTotals['Bills'] = billsTotal;
  }
  for (const exp of monthExpenses) {
    categoryTotals[exp.cat] = (categoryTotals[exp.cat] ?? 0) + exp.amount;
  }

  const breakdown = Object.entries(categoryTotals)
    .map(([name, total]) => ({
      name,
      total,
      pct: spent > 0 ? Math.round((total / spent) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    income,
    budget,
    spent,
    left,
    budgetPct,
    monthExpenses,
    breakdown,
  };
}
