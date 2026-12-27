import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysBetween,
  getKolkataTodayKey,
  getMondayOfWeek,
  getMonthGrid,
  isPhase2Date,
} from '../src/utils/dates';
import {
  computeDayScore,
  computeMonthlyMoney,
  getActiveRoutines,
  getDaySnapshot,
} from '../src/utils/calculations';
import { buildExportPayload, parseAndValidateBackup } from '../src/utils/storage';
import { createSeed2027Planner } from '../src/data/seed2027';
import { runAssistantCommand } from '../src/utils/assistant';

describe('Calendar & Asia/Kolkata date handling', () => {
  it('adds days cleanly without UTC drift', () => {
    expect(addDays('2027-01-01', 18)).toBe('2027-01-19');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(daysBetween('2026-12-27', '2027-04-02')).toBe(96);
  });

  it('computes Monday-first week and month grids accurately', () => {
    expect(getMondayOfWeek('2027-01-01')).toBe('2026-12-28'); // Jan 1 2027 is Friday
    expect(getMondayOfWeek('2027-01-19')).toBe('2027-01-18'); // Jan 19 2027 is Tuesday
    const dec2026 = getMonthGrid(2026, 12);
    expect(dec2026[0].dateKey).toBe('2026-11-30');
    expect(dec2026[dec2026.length - 1].dateKey).toBe('2027-01-03');
  });

  it('formats Kolkata civil date as YYYY-MM-DD', () => {
    // 2027-01-01T00:10:00+05:30 is 2026-12-31T18:40:00Z in UTC
    const justAfterMidnightIST = new Date('2026-12-31T18:40:00Z');
    expect(getKolkataTodayKey(justAfterMidnightIST)).toBe('2027-01-01');
  });
});

describe('Two 2027 routine phases & Shayan personalization', () => {
  it('separates Phase 1 (Jan 1-18) from Phase 2 (Jan 19 onward)', () => {
    const data = createSeed2027Planner();

    expect(isPhase2Date('2027-01-01')).toBe(false);
    expect(isPhase2Date('2027-01-18')).toBe(false);
    expect(isPhase2Date('2027-01-19')).toBe(true);

    const p1Snap = getDaySnapshot(data, '2027-01-10');
    const p2Snap = getDaySnapshot(data, '2027-01-19');

    // Phase 1 has 5 banking blocks and NO SQLiteVerify compulsory daily research
    expect(p1Snap.sched.filter((b) => b.title.includes('Banking')).length).toBe(5);
    expect(p1Snap.sched.some((b) => b.title.includes('SQLiteVerify'))).toBe(false);

    // Phase 2 retains all 5 banking blocks, includes protected afternoon nap & dinner & SQLiteVerify (never auto-completed)
    expect(p2Snap.sched.filter((b) => b.title.includes('Banking')).length).toBe(5);
    expect(p2Snap.sched.some((b) => b.title.includes('3:30–5:00 PM'))).toBe(true);
    expect(p2Snap.sched.some((b) => b.title.includes('7:30 PM – 8:00 PM'))).toBe(true);
    const sqliteBlock = p2Snap.sched.find((b) => b.title.includes('SQLiteVerify'));
    expect(sqliteBlock).toBeDefined();
    expect(sqliteBlock?.done).toBe(false);

    // Morning & evening routines switch cleanly on Jan 19
    const rtP1 = getActiveRoutines(data, '2027-01-18');
    const rtP2 = getActiveRoutines(data, '2027-01-19');
    expect(rtP1.morning.map((r) => r.id)).not.toEqual(rtP2.morning.map((r) => r.id));
  });

  it('never invents financials or medical supplements and separates SOC skills cleanly', () => {
    const data = createSeed2027Planner();
    expect(data.settings.currency).toBe('INR');
    expect(data.money.income).toBe(0);
    expect(data.money.budget).toBe(0);
    expect(data.money.expenses).toHaveLength(0);
    expect(data.money.bills).toHaveLength(0);
    expect(data.supps).toHaveLength(0);

    const profileNote = data.notes.find((n) => n.id === 'n-profile');
    expect(profileNote?.body).toContain('ALREADY USED TECHNICAL SKILLS (12)');
    expect(profileNote?.body).toContain('FTK Imager');
    expect(profileNote?.body).toContain('PLANNED LEARNING (2)');
    expect(profileNote?.body).toContain('CyberChef');
    expect(profileNote?.body).toContain('Wazuh');
  });
});

describe('Day score, money breakdown, JSON backup & assistant', () => {
  it('computes day score accurately matching reference rules', () => {
    const data = createSeed2027Planner();
    const score = computeDayScore(data, '2027-01-01');
    expect(score.pct).toBe(0);
    expect(score.litStones).toBe(0);

    // Mark water and mood/energy and check score rises
    const snap = getDaySnapshot(data, '2027-01-01');
    data.days['2027-01-01'] = { ...snap, water: 6, mood: 4, energy: 4 };
    const updated = computeDayScore(data, '2027-01-01');
    expect(updated.items.find((i) => i.key === 'trackers')?.done).toBe(8);
    expect(updated.pct).toBeGreaterThan(0);
  });

  it('calculates monthly money left and category breakdown properly', () => {
    const data = createSeed2027Planner();
    data.money.income = 50000;
    data.money.budget = 30000;
    data.money.expenses.push({
      id: 'x1',
      name: 'Books',
      amount: 1200,
      cat: 'Shopping',
      date: '2027-01-05',
    });
    data.money.bills.push({
      id: 'b1',
      name: 'PG Rent',
      amount: 8000,
      day: 3,
      paid: { '2027-01': true },
    });

    const summary = computeMonthlyMoney(data, '2027-01');
    expect(summary.spent).toBe(9200);
    expect(summary.left).toBe(40800);
    expect(summary.budgetPct).toBe(31);
    expect(summary.breakdown[0].name).toBe('Bills');
  });

  it('validates, deduplicates, and round-trips JSON backups safely', () => {
    const seed = createSeed2027Planner();
    // Inject duplicate task ID deliberately
    seed.tasks.push({ ...seed.tasks[0] });

    const exported = buildExportPayload(seed);
    const res = parseAndValidateBackup(exported);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.tasks.length).toBe(seed.tasks.length - 1);
      expect(res.data.settings.name).toBe('Shayan');
    }

    const badJson = parseAndValidateBackup('{not valid json');
    expect(badJson.ok).toBe(false);

    const nonPlannerJson = parseAndValidateBackup(JSON.stringify({ hello: 'world' }));
    expect(nonPlannerJson.ok).toBe(false);

    // Optional fields omitted should not crash
    const minimal = parseAndValidateBackup(
      JSON.stringify({
        v: 1,
        settings: { name: 'Shayan', currency: 'INR' },
        tasks: [],
      })
    );
    expect(minimal.ok).toBe(true);
  });

  it('parses local assistant commands accurately', () => {
    const seed = createSeed2027Planner();
    const res1 = runAssistantCommand('Remind me to drink water at 4pm', seed, '2027-01-01');
    expect(res1.reply).toContain('Added “Drink water” today at 4:00 PM, under Self-care.');
    expect(res1.nextData.tasks[0].time).toBe('16:00');
    expect(res1.nextData.tasks[0].cat).toBe('self');

    const res2 = runAssistantCommand('help', seed, '2027-01-01');
    expect(res2.reply).toContain('Here is what I understand:');
  });
});
