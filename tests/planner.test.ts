import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysBetween,
  formatTimeRange12,
  getKolkataTodayKey,
  getMondayOfWeek,
  getMonthGrid,
  getWeekDays,
  getWeekdayKey,
  isPhase2Date,
} from '../src/utils/dates';
import {
  computeDayScore,
  computeMonthlyMoney,
  getActiveRoutines,
  getDaySnapshot,
  getTemplateForDate,
} from '../src/utils/calculations';
import {
  buildExportPayload,
  CURRENT_MIGRATION_VERSION,
  loadStoredPlanner,
  migratePlannerData,
  parseAndValidateBackup,
  STORAGE_KEY,
} from '../src/utils/storage';
import {
  createSeed2027Planner,
  PHASE1_TEMPLATE,
  PHASE2_TEMPLATE,
  PHASE2_TEMPLATES_BY_WEEKDAY,
} from '../src/data/seed2027';
import { runAssistantCommand } from '../src/utils/assistant';
import {
  PlannerData,
  ScheduleBlock,
  ScheduleTemplateItem,
  WeekdayKey,
} from '../src/types/planner';

const EXPECTED_PHASE1_BLOCKS: ScheduleTemplateItem[] = [
  { time: '00:00', endTime: '06:15', title: 'Sleep', kind: 'sleep' },
  { time: '06:15', endTime: '06:30', title: 'Wake Up', kind: 'personal' },
  { time: '06:30', endTime: '07:30', title: 'Exercise / Home Workout', kind: 'fitness' },
  { time: '07:30', endTime: '08:00', title: 'Freshen Up and Preparation', kind: 'personal' },
  { time: '08:00', endTime: '09:30', title: 'Quantitative Aptitude — Study', kind: 'study' },
  { time: '09:30', endTime: '10:00', title: 'Breakfast', kind: 'meal' },
  { time: '10:00', endTime: '11:30', title: 'Reasoning — Study', kind: 'study' },
  { time: '11:30', endTime: '12:30', title: 'English — Study', kind: 'study' },
  { time: '12:30', endTime: '13:30', title: 'Bath and Lunch', kind: 'meal' },
  { time: '13:30', endTime: '14:30', title: 'Banking Mock Test', kind: 'study' },
  { time: '14:30', endTime: '15:30', title: 'Banking Awareness — Study', kind: 'study' },
  { time: '15:30', endTime: '17:00', title: 'Afternoon Rest / Nap', kind: 'rest' },
  { time: '17:00', endTime: '17:15', title: 'Refresh', kind: 'break' },
  { time: '17:15', endTime: '18:15', title: 'Cybersecurity Preparation', kind: 'career' },
  { time: '18:15', endTime: '19:00', title: 'TryHackMe Lab Practice', kind: 'career' },
  { time: '19:00', endTime: '19:45', title: 'Quantitative Aptitude — Practice', kind: 'study' },
  { time: '19:45', endTime: '20:30', title: 'English — Practice', kind: 'study' },
  { time: '20:30', endTime: '21:15', title: 'Banking Awareness — Practice', kind: 'study' },
  { time: '21:15', endTime: '22:00', title: 'Reasoning — Practice', kind: 'study' },
  { time: '22:00', endTime: '23:00', title: 'Dinner and Miscellaneous Work', kind: 'meal' },
  { time: '23:00', endTime: '00:00', title: 'Partner Call', kind: 'personal' },
];

const LEGACY_V1_PHASE1: ScheduleTemplateItem[] = [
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

const LEGACY_V1_PHASE2: ScheduleTemplateItem[] = [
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

function toLegacyBlocks(tpl: ScheduleTemplateItem[]): ScheduleBlock[] {
  return tpl.map((item, idx) => ({
    id: `b${idx}`,
    time: item.time,
    title: item.title,
    done: false,
  }));
}

function toMinutes(hhmm: string, isEnd = false): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (isEnd && h === 0 && m === 0) return 24 * 60;
  return h * 60 + m;
}

function expectNonOverlappingFullDay(blocks: ScheduleTemplateItem[]): void {
  expect(blocks.length).toBeGreaterThan(0);
  expect(blocks[0].time).toBe('00:00');
  expect(blocks[blocks.length - 1].endTime).toBe('00:00');

  let prevEnd = 0;
  for (const blk of blocks) {
    expect(blk.endTime).toBeDefined();
    const start = toMinutes(blk.time, false);
    const end = toMinutes(blk.endTime!, true);
    expect(start).toBeGreaterThanOrEqual(prevEnd);
    expect(end).toBeGreaterThan(start);
    prevEnd = end;
  }
}

function createLegacyV1Planner(): PlannerData {
  const base = createSeed2027Planner();
  const { templatePhase2ByWeekday: _dropMap, migrationVersion: _dropVer, ...rest } = base;
  return {
    ...rest,
    template: LEGACY_V1_PHASE1.map((x) => ({ ...x })),
    templatePhase2: LEGACY_V1_PHASE2.map((x) => ({ ...x })),
    days: {
      '2027-01-01': {
        label: 'Phase 1 · Pre-college',
        water: 4,
        wg: 6,
        mood: 4,
        energy: 3,
        supps: {},
        rt: { 'm-p1-0': true },
        pomo: 2,
        sched: toLegacyBlocks(LEGACY_V1_PHASE1),
      },
      '2027-01-19': {
        label: 'Phase 2 · College',
        water: 0,
        wg: 6,
        mood: 0,
        energy: 0,
        supps: {},
        rt: {},
        pomo: 0,
        sched: toLegacyBlocks(LEGACY_V1_PHASE2),
      },
      '2027-01-20': {
        label: '',
        water: 0,
        wg: 6,
        mood: 0,
        energy: 0,
        supps: {},
        rt: {},
        pomo: 0,
        sched: toLegacyBlocks(LEGACY_V1_PHASE2),
      },
    },
    habits: [
      { id: 'h-b1', name: 'Banking 1 (1h): Quant · Viral Math & DI', cat: 'work' },
      { id: 'h-b2', name: 'Banking 2 (1h): Reasoning Ability', cat: 'work' },
      { id: 'h-b3', name: 'Banking 3 (1h): English · Editorial & RC', cat: 'work' },
      { id: 'h-b4', name: 'Banking 4 (1h): Banking & General Awareness', cat: 'work' },
      { id: 'h-b5', name: 'Banking 5 (1h): Editable Subject 5', cat: 'work' },
      { id: 'h-fit', name: 'Physical training consistency', cat: 'fitness' },
      { id: 'h-per', name: 'Partner time & protected rest', cat: 'personal' },
    ],
    routines: {
      morning: [
        { id: 'm-p1-0', name: 'Drink a glass of water', time: '07:30', from: '2027-01-01', until: '2027-01-18' },
        { id: 'm-p1-1', name: 'Morning mobility & sunlight', time: '07:40', from: '2027-01-01', until: '2027-01-18' },
        { id: 'm-p1-2', name: 'Calm breakfast', time: '08:15', from: '2027-01-01', until: '2027-01-18' },
        { id: 'm-p1-3', name: 'Review today’s 5 banking slots & SOC priority', time: '08:45', from: '2027-01-01', until: '2027-01-18' },
        { id: 'm-p2-0', name: 'Drink a glass of water', time: '06:45', from: '2027-01-19', until: '' },
        { id: 'm-p2-1', name: 'Quick morning stretch before Banking 1', time: '06:50', from: '2027-01-19', until: '' },
        { id: 'm-p2-2', name: 'Breakfast & pack MSc college kit', time: '09:00', from: '2027-01-19', until: '' },
        { id: 'm-p2-3', name: 'Check college end time & PG return buffer', time: '09:30', from: '2027-01-19', until: '' },
      ],
      evening: [
        { id: 'e-p1-0', name: 'Dinner (7:30–8:00 PM)', time: '19:30', from: '2027-01-01', until: '2027-01-18' },
        { id: 'e-p1-1', name: 'Partner check-in & unhurried presence', time: '20:15', from: '2027-01-01', until: '2027-01-18' },
        { id: 'e-p1-2', name: 'Log banking practice mistakes & pending topics', time: '21:30', from: '2027-01-01', until: '2027-01-18' },
        { id: 'e-p1-3', name: 'Phone away & calm sleep prep', time: '22:00', from: '2027-01-01', until: '2027-01-18' },
        { id: 'e-p2-0', name: 'Verify SQLiteVerify attendance & progress log', time: '17:00', from: '2027-01-19', until: '' },
        { id: 'e-p2-1', name: 'Dinner (7:30–8:00 PM)', time: '19:30', from: '2027-01-19', until: '' },
        { id: 'e-p2-2', name: 'Partner time, mental peace & decompression', time: '22:00', from: '2027-01-19', until: '' },
        { id: 'e-p2-3', name: 'Pack for tomorrow & sleep', time: '22:30', from: '2027-01-19', until: '' },
      ],
    },
  };
}

describe('Calendar, Asia/Kolkata date math & time range formatting', () => {
  it('adds days cleanly without UTC drift', () => {
    expect(addDays('2027-01-01', 18)).toBe('2027-01-19');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(daysBetween('2026-12-27', '2027-04-02')).toBe(96);
  });

  it('computes Monday-first week and month grids accurately', () => {
    expect(getMondayOfWeek('2027-01-01')).toBe('2026-12-28'); // Jan 1 2027 is Friday
    expect(getMondayOfWeek('2027-01-19')).toBe('2027-01-18'); // Jan 19 2027 is Tuesday
    expect(getMondayOfWeek('2027-01-24')).toBe('2027-01-18'); // Jan 24 2027 is Sunday
    expect(getWeekDays('2027-01-18')).toEqual([
      '2027-01-18',
      '2027-01-19',
      '2027-01-20',
      '2027-01-21',
      '2027-01-22',
      '2027-01-23',
      '2027-01-24',
    ]);

    const dec2026 = getMonthGrid(2026, 12);
    expect(dec2026[0].dateKey).toBe('2026-11-30');
    expect(dec2026[dec2026.length - 1].dateKey).toBe('2027-01-03');

    const jan2027 = getMonthGrid(2027, 1);
    expect(jan2027[0].dateKey).toBe('2026-12-28');
    expect(jan2027[jan2027.length - 1].dateKey).toBe('2027-01-31');
  });

  it('formats Kolkata civil date as YYYY-MM-DD', () => {
    // 2027-01-01T00:10:00+05:30 is 2026-12-31T18:40:00Z in UTC
    expect(getKolkataTodayKey(new Date('2026-12-31T18:40:00Z'))).toBe('2027-01-01');
    expect(getKolkataTodayKey(new Date('2027-01-18T18:29:59Z'))).toBe('2027-01-18');
    expect(getKolkataTodayKey(new Date('2027-01-18T18:30:00Z'))).toBe('2027-01-19');
  });

  it('maps civil dates to exact WeekdayKey values with getWeekdayKey', () => {
    expect(getWeekdayKey('2027-01-01')).toBe('friday');
    expect(getWeekdayKey('2027-01-18')).toBe('monday');
    expect(getWeekdayKey('2027-01-19')).toBe('tuesday');
    expect(getWeekdayKey('2027-01-24')).toBe('sunday');
    expect(getWeekdayKey('2027-06-14')).toBe('monday');
    expect(getWeekdayKey('2027-10-16')).toBe('saturday');
    expect(getWeekdayKey('2027-12-31')).toBe('friday');
  });

  it('formats 12-hour time ranges and single start times cleanly', () => {
    expect(formatTimeRange12('23:00', '00:00')).toBe('11:00 PM – 12:00 AM');
    expect(formatTimeRange12('23:00', '24:00')).toBe('11:00 PM – 12:00 AM');
    expect(formatTimeRange12('09:00', '09:50')).toBe('9:00 AM – 9:50 AM');
    expect(formatTimeRange12('00:00', '06:15')).toBe('12:00 AM – 6:15 AM');
    expect(formatTimeRange12('12:00', '12:50')).toBe('12:00 PM – 12:50 PM');
    expect(formatTimeRange12('09:00')).toBe('9:00 AM');
    expect(formatTimeRange12('09:00', undefined)).toBe('9:00 AM');
    expect(formatTimeRange12('09:00', '')).toBe('9:00 AM');
    expect(formatTimeRange12('17:15', 'invalid')).toBe('5:15 PM');
  });
});

describe('Phase 1 (2027-01-01..2027-01-18) routine & invariants', () => {
  it('renders exact 21 blocks on 2027-01-01, 2027-01-10, and 2027-01-18 with zero college/legacy items', () => {
    const data = createSeed2027Planner();
    expect(PHASE1_TEMPLATE).toEqual(EXPECTED_PHASE1_BLOCKS);
    expectNonOverlappingFullDay(PHASE1_TEMPLATE);

    for (const dk of ['2027-01-01', '2027-01-10', '2027-01-18']) {
      expect(isPhase2Date(dk)).toBe(false);
      const snap = getDaySnapshot(data, dk);
      expect(snap.sched).toHaveLength(21);
      expect(
        snap.sched.map(({ time, endTime, title, kind }) => ({ time, endTime, title, kind }))
      ).toEqual(EXPECTED_PHASE1_BLOCKS);

      expect(snap.sched[0]).toMatchObject({ time: '00:00', endTime: '06:15', title: 'Sleep', kind: 'sleep' });
      expect(snap.sched[1]).toMatchObject({ time: '06:15', endTime: '06:30', title: 'Wake Up', kind: 'personal' });
      expect(snap.sched[2]).toMatchObject({
        time: '06:30',
        endTime: '07:30',
        title: 'Exercise / Home Workout',
        kind: 'fitness',
      });
      expect(snap.sched[3]).toMatchObject({
        time: '07:30',
        endTime: '08:00',
        title: 'Freshen Up and Preparation',
        kind: 'personal',
      });
      expect(snap.sched[5]).toMatchObject({ time: '09:30', endTime: '10:00', title: 'Breakfast', kind: 'meal' });
      expect(snap.sched[11]).toMatchObject({
        time: '15:30',
        endTime: '17:00',
        title: 'Afternoon Rest / Nap',
        kind: 'rest',
      });
      expect(snap.sched[13]).toMatchObject({
        time: '17:15',
        endTime: '18:15',
        title: 'Cybersecurity Preparation',
        kind: 'career',
      });
      expect(snap.sched[14]).toMatchObject({
        time: '18:15',
        endTime: '19:00',
        title: 'TryHackMe Lab Practice',
        kind: 'career',
      });
      expect(snap.sched[19]).toMatchObject({
        time: '22:00',
        endTime: '23:00',
        title: 'Dinner and Miscellaneous Work',
        kind: 'meal',
      });
      expect(snap.sched[20]).toMatchObject({
        time: '23:00',
        endTime: '00:00',
        title: 'Partner Call',
        kind: 'personal',
      });
    }

    // Verify every single Phase 1 date (Jan 1..18) enforces all Phase 1 exclusions
    for (let i = 0; i < 18; i += 1) {
      const dk = addDays('2027-01-01', i);
      expect(isPhase2Date(dk)).toBe(false);
      const sched = getDaySnapshot(data, dk).sched;
      expect(sched).toHaveLength(21);
      expect(
        sched.some(
          (b) => b.time === '18:15' && (b.kind === 'fitness' || /workout|gym|exercise/i.test(b.title))
        )
      ).toBe(false);
      expect(sched.some((b) => b.title.includes('SQLiteVerify'))).toBe(false);
      expect(sched.some((b) => /general awareness/i.test(b.title))).toBe(false);
      expect(sched.some((b) => /subject 5/i.test(b.title))).toBe(false);
      expect(sched.some((b) => b.kind === 'college')).toBe(false);
      expect(sched.every((b) => b.done === false)).toBe(true);
    }

    const rtP1 = getActiveRoutines(data, '2027-01-18');
    const rtP2 = getActiveRoutines(data, '2027-01-19');
    expect(rtP1.morning.map((r) => r.id)).not.toEqual(rtP2.morning.map((r) => r.id));
    expect(rtP1.evening.map((r) => r.id)).not.toEqual(rtP2.evening.map((r) => r.id));
  });
});

describe('Phase 2 (2027-01-19..2027-12-31) weekday schedules & invariants', () => {
  it('maps every date from 2027-01-19 through 2027-01-31 plus Feb-Dec 2027 samples to exact weekday templates', () => {
    const data = createSeed2027Planner();

    const expectedJan19To31: Array<[string, WeekdayKey]> = [
      ['2027-01-19', 'tuesday'],
      ['2027-01-20', 'wednesday'],
      ['2027-01-21', 'thursday'],
      ['2027-01-22', 'friday'],
      ['2027-01-23', 'saturday'],
      ['2027-01-24', 'sunday'],
      ['2027-01-25', 'monday'],
      ['2027-01-26', 'tuesday'],
      ['2027-01-27', 'wednesday'],
      ['2027-01-28', 'thursday'],
      ['2027-01-29', 'friday'],
      ['2027-01-30', 'saturday'],
      ['2027-01-31', 'sunday'],
    ];

    const expectedFebToDec: Array<[string, WeekdayKey]> = [
      ['2027-02-01', 'monday'],
      ['2027-03-11', 'thursday'],
      ['2027-04-14', 'wednesday'],
      ['2027-05-07', 'friday'],
      ['2027-06-14', 'monday'],
      ['2027-08-29', 'sunday'],
      ['2027-09-21', 'tuesday'],
      ['2027-10-16', 'saturday'],
      ['2027-12-31', 'friday'],
    ];

    for (const [dateKey, weekday] of [...expectedJan19To31, ...expectedFebToDec]) {
      expect(isPhase2Date(dateKey)).toBe(true);
      expect(getWeekdayKey(dateKey)).toBe(weekday);
      expect(getTemplateForDate(data, dateKey)).toEqual(PHASE2_TEMPLATES_BY_WEEKDAY[weekday]);
      const snap = getDaySnapshot(data, dateKey);
      expect(
        snap.sched.map(({ time, endTime, title, kind }) => ({ time, endTime, title, kind }))
      ).toEqual(PHASE2_TEMPLATES_BY_WEEKDAY[weekday]);
    }
  });

  it('enforces fixed morning/night anchors, non-overlapping times, no 17:00 SQLiteVerify, and done=false defaults across all 7 weekday templates', () => {
    const data = createSeed2027Planner();
    const weekdays: WeekdayKey[] = [
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
      'sunday',
    ];

    const expectedMorning: ScheduleTemplateItem[] = [
      { time: '00:00', endTime: '06:15', title: 'Sleep', kind: 'sleep' },
      { time: '06:15', endTime: '06:30', title: 'Wake Up', kind: 'personal' },
      { time: '06:30', endTime: '07:30', title: 'Gym / Exercise', kind: 'fitness' },
      { time: '07:30', endTime: '08:00', title: 'Freshen Up + Breakfast', kind: 'meal' },
    ];
    const expectedNight: ScheduleTemplateItem[] = [
      { time: '22:00', endTime: '23:00', title: 'Dinner + Miscellaneous Work', kind: 'meal' },
      { time: '23:00', endTime: '00:00', title: 'Partner Call', kind: 'personal' },
    ];

    for (const wk of weekdays) {
      const tpl = PHASE2_TEMPLATES_BY_WEEKDAY[wk];
      expectNonOverlappingFullDay(tpl);
      expect(tpl.slice(0, 4)).toEqual(expectedMorning);
      expect(tpl.slice(-2)).toEqual(expectedNight);

      // Zero evening 17:00-18:00 SQLiteVerify block (or any SQLiteVerify >= 17:00)
      expect(
        tpl.some((b) => b.title.includes('SQLiteVerify') && toMinutes(b.time) >= 17 * 60)
      ).toBe(false);

      // kind: 'college' only on FAO/CRCAI Class, SQLiteVerify Research, or Seminar
      for (const blk of tpl) {
        if (blk.kind === 'college') {
          expect(blk.title).toMatch(/^COLLEGE — (FAO\/CRCAI Class|SQLiteVerify Research|Seminar)$/);
        }
      }
    }

    // All SQLiteVerify blocks across Jan 19..31 default to done: false
    for (let i = 0; i < 13; i += 1) {
      const dk = addDays('2027-01-19', i);
      const sqliteBlocks = getDaySnapshot(data, dk).sched.filter((b) =>
        b.title.includes('SQLiteVerify')
      );
      expect(sqliteBlocks.every((b) => b.done === false)).toBe(true);
    }
  });

  it('matches all Mon-Sun schedule invariants and keeps Tuesday 2027-01-19 & 2027-01-26 editable', () => {
    const data = createSeed2027Planner();

    // Monday (2027-01-25)
    const mon = getDaySnapshot(data, '2027-01-25').sched;
    expect(mon.find((b) => b.time === '09:00')).toMatchObject({
      time: '09:00',
      endTime: '09:50',
      title: 'COLLEGE — FAO/CRCAI Class',
      kind: 'college',
    });
    const monGap = mon.find((b) => b.time === '09:50');
    expect(monGap).toMatchObject({
      time: '09:50',
      endTime: '10:45',
      title: 'College Gap — Break / Independent Study',
    });
    expect(monGap?.kind).not.toBe('college');
    expect(monGap?.title).not.toContain('SQLiteVerify');

    const monBuffer = mon.find((b) => b.time === '10:45');
    expect(monBuffer).toMatchObject({
      time: '10:45',
      endTime: '11:00',
      title: 'Research Attendance Buffer',
    });
    expect(monBuffer?.kind).not.toBe('college');

    const monSqlite = mon.filter((b) => b.title.includes('SQLiteVerify'));
    expect(monSqlite.map((b) => [b.time, b.endTime, b.kind])).toEqual([
      ['11:00', '11:55', 'college'],
      ['12:00', '12:50', 'college'],
      ['13:40', '14:35', 'college'],
      ['14:40', '15:30', 'college'],
    ]);

    // Tuesday (2027-01-19 & 2027-01-26)
    for (const tueKey of ['2027-01-19', '2027-01-26']) {
      const tue = getDaySnapshot(data, tueKey).sched;
      expect(tue.find((b) => b.title === 'COLLEGE — FAO/CRCAI Class')).toMatchObject({
        time: '15:40',
        endTime: '16:30',
        kind: 'college',
      });
      expect(tue.find((b) => b.title === 'Rest')).toMatchObject({
        time: '16:45',
        endTime: '17:30',
        kind: 'rest',
      });
      expect(tue.find((b) => b.title === 'Cybersecurity Preparation')).toMatchObject({
        time: '17:30',
        endTime: '18:15',
        kind: 'career',
      });
    }

    // Both 2027-01-19 (persisted day entry) and 2027-01-26 (weekday template) remain editable
    const editedData: PlannerData = {
      ...data,
      days: {
        ...data.days,
        '2027-01-19': {
          ...data.days['2027-01-19'],
          sched: data.days['2027-01-19'].sched.map((b) =>
            b.time === '15:40' ? { ...b, title: 'COLLEGE — FAO/CRCAI Lab (Edited)' } : b
          ),
        },
        '2027-01-26': {
          ...getDaySnapshot(data, '2027-01-26'),
          sched: getDaySnapshot(data, '2027-01-26').sched.map((b) =>
            b.time === '16:45' ? { ...b, endTime: '17:15', title: 'Rest (Shortened)' } : b
          ),
        },
      },
    };
    expect(getDaySnapshot(editedData, '2027-01-19').sched.find((b) => b.time === '15:40')?.title).toBe(
      'COLLEGE — FAO/CRCAI Lab (Edited)'
    );
    expect(getDaySnapshot(editedData, '2027-01-26').sched.find((b) => b.time === '16:45')?.title).toBe(
      'Rest (Shortened)'
    );
    // Editing Tuesday snapshots does not mutate Monday or Wednesday
    expect(getDaySnapshot(editedData, '2027-01-25').sched.find((b) => b.time === '09:00')?.title).toBe(
      'COLLEGE — FAO/CRCAI Class'
    );

    // Wednesday (2027-01-20)
    const wed = getDaySnapshot(data, '2027-01-20').sched;
    expect(wed.find((b) => b.title === 'COLLEGE — FAO/CRCAI Class')).toMatchObject({
      time: '12:00',
      endTime: '12:50',
      kind: 'college',
    });

    // Thursday (2027-01-21)
    const thu = getDaySnapshot(data, '2027-01-21').sched;
    expect(thu.filter((b) => b.title.includes('SQLiteVerify'))).toHaveLength(4);
    expect(thu.find((b) => b.title === 'Rest')).toMatchObject({
      time: '15:45',
      endTime: '17:00',
      kind: 'rest',
    });

    // Friday (2027-01-22)
    const fri = getDaySnapshot(data, '2027-01-22').sched;
    expect(
      fri.filter((b) => b.title.includes('SQLiteVerify')).map((b) => [b.time, b.endTime, b.kind])
    ).toEqual([
      ['10:00', '11:25', 'college'],
      ['11:30', '12:50', 'college'],
    ]);
    expect(fri.find((b) => b.title === 'COLLEGE — FAO/CRCAI Class')).toMatchObject({
      time: '15:40',
      endTime: '16:30',
      kind: 'college',
    });
    expect(fri.find((b) => b.title === 'Rest')).toMatchObject({
      time: '16:45',
      endTime: '17:30',
      kind: 'rest',
    });

    // Saturday (2027-01-23)
    const sat = getDaySnapshot(data, '2027-01-23').sched;
    const satSeminars = sat.filter((b) => b.title === 'COLLEGE — Seminar');
    expect(satSeminars.map((b) => [b.time, b.endTime, b.kind])).toEqual([
      ['09:00', '10:20', 'college'],
      ['10:30', '11:50', 'college'],
      ['12:00', '12:50', 'college'],
    ]);
    expect(sat.filter((b) => b.kind === 'college')).toHaveLength(3);
    expect(sat.find((b) => b.title === 'Lunch')).toMatchObject({
      time: '12:50',
      endTime: '13:40',
      kind: 'meal',
    });

    // Sunday (2027-01-24)
    const sun = getDaySnapshot(data, '2027-01-24').sched;
    expect(sun.filter((b) => b.kind === 'college')).toHaveLength(0);
    expect(sun.some((b) => b.title.includes('SQLiteVerify') || b.title.includes('COLLEGE'))).toBe(
      false
    );
    expect(sun.some((b) => b.title === 'Quant Preparation')).toBe(true);
    expect(sun.some((b) => b.title === 'Reasoning Preparation')).toBe(true);
    expect(sun.some((b) => b.title === 'English Preparation')).toBe(true);
    expect(sun.some((b) => b.title === 'Banking Mock Test')).toBe(true);
    expect(sun.some((b) => b.title === 'Banking Awareness')).toBe(true);
  });
});

describe('Four Banking subjects, empty workouts & Shayan personalization', () => {
  it('contains exactly the 4 Banking subjects + fitness/partner habits with zero legacy references', () => {
    const data = createSeed2027Planner();

    expect(data.habits).toEqual([
      { id: 'h-b1', name: 'Quantitative Aptitude', cat: 'work' },
      { id: 'h-b2', name: 'Reasoning', cat: 'work' },
      { id: 'h-b3', name: 'English', cat: 'work' },
      { id: 'h-b4', name: 'Banking Awareness', cat: 'work' },
      { id: 'h-fit', name: 'Daily Gym / Exercise — 6:30–7:30 AM', cat: 'fitness' },
      { id: 'h-per', name: 'Partner time & protected rest', cat: 'personal' },
    ]);

    expect(data.workouts).toEqual([]);

    const activeSeedSections = JSON.stringify({
      habits: data.habits,
      tasks: data.tasks,
      notes: data.notes,
      goals: data.goals,
      vision: data.vision,
      template: data.template,
      templatePhase2ByWeekday: data.templatePhase2ByWeekday,
    });
    expect(activeSeedSections).not.toMatch(/h-b5/i);
    expect(activeSeedSections).not.toMatch(/subject 5/i);
    expect(activeSeedSections).not.toMatch(/general awareness/i);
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

describe('Safe localStorage migration (migratePlannerData & loadStoredPlanner)', () => {
  it('upgrades untouched legacy v1 templates, uncompleted days, habits, and routines cleanly', () => {
    const legacy = createLegacyV1Planner();
    const migrated = migratePlannerData(legacy);

    expect(migrated.migrationVersion).toBe(CURRENT_MIGRATION_VERSION);
    expect(migrated.template).toEqual(PHASE1_TEMPLATE);
    expect(migrated.templatePhase2).toEqual(PHASE2_TEMPLATE);
    expect(migrated.templatePhase2ByWeekday).toEqual(PHASE2_TEMPLATES_BY_WEEKDAY);

    // Untouched uncompleted legacy days upgrade to Phase 1 / Phase 2 weekday templates
    expect(migrated.days['2027-01-01'].legacyCustom).toBeUndefined();
    expect(
      migrated.days['2027-01-01'].sched.map(({ time, endTime, title, kind }) => ({
        time,
        endTime,
        title,
        kind,
      }))
    ).toEqual(PHASE1_TEMPLATE);
    // Day trackers/check-in metrics preserved
    expect(migrated.days['2027-01-01'].water).toBe(4);
    expect(migrated.days['2027-01-01'].mood).toBe(4);
    expect(migrated.days['2027-01-01'].energy).toBe(3);

    expect(migrated.days['2027-01-19'].legacyCustom).toBeUndefined();
    expect(
      migrated.days['2027-01-19'].sched.map(({ time, endTime, title, kind }) => ({
        time,
        endTime,
        title,
        kind,
      }))
    ).toEqual(PHASE2_TEMPLATES_BY_WEEKDAY.tuesday);

    expect(migrated.days['2027-01-20'].legacyCustom).toBeUndefined();
    expect(
      migrated.days['2027-01-20'].sched.map(({ time, endTime, title, kind }) => ({
        time,
        endTime,
        title,
        kind,
      }))
    ).toEqual(PHASE2_TEMPLATES_BY_WEEKDAY.wednesday);

    // Untouched h-b5 removed; h-b4 and h-fit upgraded cleanly
    expect(migrated.habits.find((h) => h.id === 'h-b5')).toBeUndefined();
    expect(migrated.habits.find((h) => h.id === 'h-b4')?.name).toBe('Banking Awareness');
    expect(migrated.habits.find((h) => h.id === 'h-fit')?.name).toBe(
      'Daily Gym / Exercise — 6:30–7:30 AM'
    );

    // Untouched routines upgraded cleanly
    expect(migrated.routines.morning.find((r) => r.id === 'm-p1-1')?.name).toBe(
      'Exercise / Home Workout (6:30–7:30 AM)'
    );
    expect(migrated.routines.morning.find((r) => r.id === 'm-p2-1')?.name).toBe(
      'Gym / Exercise (6:30–7:30 AM)'
    );
    expect(migrated.routines.evening.find((r) => r.id === 'e-p1-2')?.name).toBe(
      'Partner Call (11:00 PM – 12:00 AM)'
    );
    expect(migrated.routines.evening.find((r) => r.id === 'e-p2-0')?.name).toBe(
      'Verify SQLiteVerify attendance (within 15 min of start) & log progress'
    );

    // Second run is an exact no-op
    const secondRun = migratePlannerData(migrated);
    expect(secondRun).toBe(migrated);
    expect(secondRun.migrationVersion).toBe(2);
  });

  it('preserves customized day schedules, days with done blocks, user data, and logged/renamed h-b5', () => {
    const legacy = createLegacyV1Planner();

    // 1. User completed one legacy block on 2027-01-19 -> preserve with legacyCustom: true
    legacy.days['2027-01-19'].sched[0] = { ...legacy.days['2027-01-19'].sched[0], done: true };

    // 2. User customized 2027-01-10 schedule (without done: true) -> preserve with legacyCustom: true
    const customBlocks = toLegacyBlocks(LEGACY_V1_PHASE1);
    customBlocks[2] = { ...customBlocks[2], title: 'Custom Quant Revision' };
    legacy.days['2027-01-10'] = {
      label: 'Custom day',
      water: 5,
      wg: 8,
      mood: 5,
      energy: 4,
      supps: {},
      rt: {},
      pomo: 3,
      sched: customBlocks,
    };

    // 3. User customized a template block -> keep custom template
    legacy.template[0] = { time: '07:00', title: 'Custom Early Wakeup' };

    // 4. User created tasks, notes, projects, money, goals, vision, workouts, habitLog (with h-b5 logged)
    legacy.tasks.push({
      id: 'user-task-1',
      title: 'User custom SOC task',
      date: '2027-01-12',
      time: '16:00',
      cat: 'work',
      project: 'user-proj-1',
      pri: 3,
      done: true,
      top: true,
    });
    legacy.projects.push({ id: 'user-proj-1', name: 'User Custom Project' });
    legacy.notes.push({
      id: 'user-note-1',
      title: 'My Custom Note',
      body: 'Keep this forever',
      at: 1700000000000,
    });
    legacy.money = {
      income: 60000,
      budget: 25000,
      byMonth: { '2027-01': { income: 62000, budget: 26000 } },
      expenses: [{ id: 'ux1', name: 'Dinner', amount: 450, cat: 'Food', date: '2027-01-05' }],
      bills: [{ id: 'ub1', name: 'Wi-Fi', amount: 799, day: 5, paid: { '2027-01': true } }],
    };
    legacy.goals.push({
      id: 'user-goal-1',
      title: 'User Goal',
      date: '2027-08-01',
      cat: 'personal',
      p: 40,
      ms: [{ id: 'ugm1', t: 'Step 1', done: true }],
    });
    legacy.vision.push({
      id: 'user-vis-1',
      url: '',
      type: 'txt',
      text: 'Custom mantra',
      size: 'normal',
    });
    legacy.workouts.push({
      id: 'user-w-1',
      date: '2027-01-03',
      type: 'Running',
      mins: 40,
      time: '06:30',
      done: true,
    });
    legacy.habitLog = {
      'h-b1': { '2027-01-01': true },
      'h-b5': { '2027-01-02': true },
    };

    const migrated = migratePlannerData(legacy);

    expect(migrated.migrationVersion).toBe(2);
    expect(migrated.template[0].title).toBe('Custom Early Wakeup');
    expect(migrated.days['2027-01-19'].legacyCustom).toBe(true);
    expect(migrated.days['2027-01-19'].sched).toHaveLength(14);
    expect(migrated.days['2027-01-19'].sched[0].done).toBe(true);
    expect(migrated.days['2027-01-19'].sched[0].title).toBe(LEGACY_V1_PHASE2[0].title);

    expect(migrated.days['2027-01-10'].legacyCustom).toBe(true);
    expect(migrated.days['2027-01-10'].sched[2].title).toBe('Custom Quant Revision');
    expect(migrated.days['2027-01-10'].water).toBe(5);
    expect(migrated.days['2027-01-10'].mood).toBe(5);
    expect(migrated.days['2027-01-10'].energy).toBe(4);

    // User-created entities & habitLog preserved
    expect(migrated.tasks.some((t) => t.id === 'user-task-1' && t.done)).toBe(true);
    expect(migrated.projects.some((p) => p.id === 'user-proj-1')).toBe(true);
    expect(migrated.notes.some((n) => n.id === 'user-note-1')).toBe(true);
    expect(migrated.money).toEqual(legacy.money);
    expect(migrated.goals.some((g) => g.id === 'user-goal-1' && g.p === 40)).toBe(true);
    expect(migrated.vision.some((v) => v.id === 'user-vis-1')).toBe(true);
    expect(migrated.workouts).toEqual(legacy.workouts);
    expect(migrated.habitLog).toEqual(legacy.habitLog);
    // Logged h-b5 must be kept
    expect(migrated.habits.find((h) => h.id === 'h-b5')).toBeDefined();

    // Renamed h-b5 even without logs is also preserved
    const renamedHb5Legacy = createLegacyV1Planner();
    renamedHb5Legacy.habits = renamedHb5Legacy.habits.map((h) =>
      h.id === 'h-b5' ? { ...h, name: 'Computer Awareness' } : h
    );
    const migratedRenamed = migratePlannerData(renamedHb5Legacy);
    expect(migratedRenamed.habits.find((h) => h.id === 'h-b5')?.name).toBe('Computer Awareness');
  });

  it('automatically migrates and persists v1 localStorage data once inside loadStoredPlanner', () => {
    const legacy = createLegacyV1Planner();
    const store = new Map<string, string>([[STORAGE_KEY, JSON.stringify(legacy)]]);
    const prevWindow = (globalThis as { window?: unknown }).window;

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      writable: true,
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => {
            store.set(k, v);
          },
        },
      },
    });

    try {
      const loaded = loadStoredPlanner();
      expect(loaded.migrationVersion).toBe(CURRENT_MIGRATION_VERSION);
      expect(loaded.days['2027-01-19'].sched).toHaveLength(
        PHASE2_TEMPLATES_BY_WEEKDAY.tuesday.length
      );
      expect(loaded.habits.find((h) => h.id === 'h-b5')).toBeUndefined();

      const persistedRaw = store.get(STORAGE_KEY);
      expect(persistedRaw).toBeDefined();
      const persisted = JSON.parse(persistedRaw!) as PlannerData;
      expect(persisted.migrationVersion).toBe(2);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        Object.defineProperty(globalThis, 'window', {
          configurable: true,
          writable: true,
          value: prevWindow,
        });
      }
    }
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

  it('round-trips new v2 fields and gracefully imports older backups without crashing', () => {
    const seed = createSeed2027Planner();
    // Inject duplicate task ID deliberately and mark a day as legacyCustom
    seed.tasks.push({ ...seed.tasks[0] });
    seed.days['2027-01-19'].legacyCustom = true;

    const exported = buildExportPayload(seed);
    const res = parseAndValidateBackup(exported);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.tasks.length).toBe(seed.tasks.length - 1);
      expect(res.data.settings.name).toBe('Shayan');
      expect(res.data.migrationVersion).toBe(2);
      expect(res.data.templatePhase2ByWeekday).toEqual(PHASE2_TEMPLATES_BY_WEEKDAY);
      expect(res.data.template[0].endTime).toBe('06:15');
      expect(res.data.template[0].kind).toBe('sleep');
      expect(res.data.days['2027-01-19'].legacyCustom).toBe(true);
      expect(res.data.days['2027-01-19'].sched.find((b) => b.time === '15:40')?.kind).toBe(
        'college'
      );
      expect(res.data.days['2027-01-19'].sched.find((b) => b.time === '15:40')?.endTime).toBe(
        '16:30'
      );
    }

    // Older v1 backup missing endTime, kind, templatePhase2, templatePhase2ByWeekday, migrationVersion
    const olderBackup = JSON.stringify({
      v: 1,
      settings: { name: 'Shayan', currency: 'INR' },
      tasks: [{ id: 'old-t1', title: 'Old task', date: '2027-01-05', time: '09:00', cat: 'work', project: '', pri: 2, done: false, top: true }],
      template: [
        { time: '08:00', title: 'Legacy Start' },
        { time: '09:00', title: 'Legacy Study', kind: 'unknown_kind' },
      ],
      days: {
        '2027-01-05': {
          label: 'Legacy Day',
          water: 3,
          wg: 6,
          mood: 4,
          energy: 4,
          supps: {},
          rt: {},
          pomo: 1,
          sched: [{ id: 'b0', time: '08:00', title: 'Legacy Start', done: true }],
        },
      },
    });
    const oldRes = parseAndValidateBackup(olderBackup);
    expect(oldRes.ok).toBe(true);
    if (oldRes.ok) {
      expect(oldRes.data.migrationVersion).toBeUndefined();
      expect(oldRes.data.templatePhase2ByWeekday).toBeUndefined();
      expect(oldRes.data.template[0].endTime).toBeUndefined();
      expect(oldRes.data.template[1].kind).toBeUndefined();
      expect(oldRes.data.days['2027-01-05'].sched[0].endTime).toBeUndefined();
      expect(oldRes.data.days['2027-01-05'].sched[0].kind).toBeUndefined();
      // Downstream calculations work cleanly on older imported backups
      expect(() => getDaySnapshot(oldRes.data, '2027-01-25')).not.toThrow();
      expect(getDaySnapshot(oldRes.data, '2027-01-25').sched).toHaveLength(
        PHASE2_TEMPLATES_BY_WEEKDAY.monday.length
      );
      expect(() => computeDayScore(oldRes.data, '2027-01-05')).not.toThrow();
    }

    const badJson = parseAndValidateBackup('{not valid json');
    expect(badJson.ok).toBe(false);

    const nonPlannerJson = parseAndValidateBackup(JSON.stringify({ hello: 'world' }));
    expect(nonPlannerJson.ok).toBe(false);

    // Minimal optional-fields-omitted payload should not crash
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
