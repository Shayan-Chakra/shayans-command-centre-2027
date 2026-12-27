import React, { useState } from 'react';
import { PlannerData, WorkoutItem } from '../../types/planner';
import { computeDayScore } from '../../utils/calculations';
import {
  addDays,
  formatShortMD,
  formatWeekRange,
  formatWeekdayLong,
  formatWeekdayShort,
  getMondayOfWeek,
  getWeekDays,
} from '../../utils/dates';
import { t } from '../../utils/i18n';
import { IconCheck, IconChevronLeft, IconChevronRight } from '../Icons';

interface FitnessViewProps {
  data: PlannerData;
  selectedDate: string;
  onToggleWorkout: (id: string) => void;
  onAddWorkout: (date: string, type: string, mins: number) => void;
  onEditWorkout: (workout: WorkoutItem) => void;
}

export const FitnessView: React.FC<FitnessViewProps> = ({
  data,
  selectedDate,
  onToggleWorkout,
  onAddWorkout,
  onEditWorkout,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);

  const [weekMon, setWeekMon] = useState<string>(getMondayOfWeek(selectedDate));
  const [newDayIdx, setNewDayIdx] = useState<number>(0);
  const [newType, setNewType] = useState('');
  const [newMins, setNewMins] = useState<string>('30');

  const weekDays = getWeekDays(weekMon);
  const weekSet = new Set(weekDays);
  const weekWorkouts = data.workouts
    .filter((w) => weekSet.has(w.date))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const doneWorkouts = weekWorkouts.filter((w) => w.done);
  const doneMins = doneWorkouts.reduce((s, w) => s + w.mins, 0);
  const plannedMins = weekWorkouts.reduce((s, w) => s + w.mins, 0);
  const completedPct =
    weekWorkouts.length > 0 ? Math.round((doneWorkouts.length / weekWorkouts.length) * 100) : 0;

  const selectedDayFitnessPct = computeDayScore(data, selectedDate).fitnessPct;
  const selectedWeekday = formatWeekdayLong(selectedDate, lang).toUpperCase();

  // 8-week history ending at weekMon
  const eightWeeks = Array.from({ length: 8 }, (_, idx) => {
    const mon = addDays(weekMon, (idx - 7) * 7);
    const days = new Set(getWeekDays(mon));
    const count = data.workouts.filter((w) => w.done && days.has(w.date)).length;
    return { mon, count, isCurrent: mon === weekMon };
  });
  const maxWeekCount = Math.max(1, ...eightWeeks.map((w) => w.count));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const tp = newType.trim();
    if (!tp) return;
    const mins = Math.max(1, Math.min(600, Number(newMins) || 30));
    const targetDate = weekDays[newDayIdx] ?? weekMon;
    onAddWorkout(targetDate, tp, mins);
    setNewType('');
  };

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.fitness}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.fitnessSubtitle(doneWorkouts.length, weekWorkouts.length)}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="ibtn"
            aria-label="Previous week"
            onClick={() => setWeekMon((w) => addDays(w, -7))}
          >
            <IconChevronLeft />
          </button>
          <span style={{ fontWeight: 500, minWidth: 112, textAlign: 'center' }}>
            {formatWeekRange(weekMon, lang)}
          </span>
          <button
            type="button"
            className="ibtn"
            aria-label="Next week"
            onClick={() => setWeekMon((w) => addDays(w, 7))}
          >
            <IconChevronRight />
          </button>
        </div>
      </div>

      {/* 3 KPIs */}
      <div className="c3">
        <div className="card">
          <div className="lab">{tr.minutesThisWeek}</div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 38, lineHeight: 1.15, marginTop: 6 }} className="num">
            {doneMins}
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            {tr.ofPlanned(plannedMins)}
          </div>
        </div>

        <div className="card">
          <div className="lab">{tr.completed}</div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 38, lineHeight: 1.15, marginTop: 6 }} className="num">
            {completedPct}%
          </div>
          <div className="pr" style={{ marginTop: 10 }}>
            <i style={{ width: `${completedPct}%`, background: 'var(--fitness)' }} />
          </div>
        </div>

        <div className="card">
          <div className="lab">{selectedWeekday}</div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 38, lineHeight: 1.15, marginTop: 6 }} className="num">
            {selectedDayFitnessPct}%
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            {tr.todayCardNote}
          </div>
        </div>
      </div>

      {/* Workout log */}
      <section className="card mt">
        <h2 style={{ marginBottom: 12 }}>{tr.workoutLog}</h2>
        <div className="list">
          {weekWorkouts.length === 0 ? (
            <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
              {tr.nothingPlanned}
            </div>
          ) : (
            weekWorkouts.map((wk) => (
              <div key={wk.id} className={`li${wk.done ? ' done' : ''}`}>
                <button
                  type="button"
                  className={`chk${wk.done ? ' on' : ''}`}
                  style={{
                    background: wk.done ? 'var(--fitness)' : 'transparent',
                    borderColor: wk.done ? 'transparent' : 'var(--fitness)',
                  }}
                  aria-label={`Toggle ${wk.type}`}
                  onClick={() => onToggleWorkout(wk.id)}
                >
                  {wk.done && <IconCheck />}
                </button>
                <span className="muted" style={{ width: 38, fontSize: 13 }}>
                  {formatWeekdayShort(wk.date, lang)}
                </span>
                <button
                  type="button"
                  className="tx"
                  onClick={() => onEditWorkout(wk)}
                >
                  {wk.type}
                </button>
                <span className="tm">{wk.mins} min</span>
              </div>
            ))
          )}
        </div>

        <form className="inline-form" style={{ marginTop: 16 }} onSubmit={handleAdd}>
          <select
            className="fi"
            aria-label="Workout day"
            value={newDayIdx}
            onChange={(e) => setNewDayIdx(Number(e.target.value))}
          >
            {weekDays.map((dk, idx) => (
              <option key={dk} value={idx}>
                {formatWeekdayShort(dk, lang)}
              </option>
            ))}
          </select>
          <input
            type="text"
            className="fi grow"
            placeholder={tr.workoutTypePlaceholder}
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
          />
          <input
            type="number"
            className="fi"
            style={{ width: 92 }}
            min={1}
            max={600}
            aria-label="Minutes"
            value={newMins}
            onChange={(e) => setNewMins(e.target.value)}
          />
          <button type="submit" className="btn p">
            {tr.addWorkout}
          </button>
        </form>
      </section>

      {/* Workouts per week 8-week chart */}
      <section className="card mt">
        <h2 style={{ marginBottom: 8 }}>{tr.workoutsPerWeek}</h2>
        <div className="cht eight">
          {eightWeeks.map((wk) => {
            const h = wk.count > 0 ? Math.max(14, Math.round((wk.count / maxWeekCount) * 118)) : 6;
            return (
              <div key={wk.mon} className="cht-col">
                <span className="muted num" style={{ fontSize: 12 }}>
                  {wk.count}
                </span>
                <div
                  className="bar wide"
                  style={{
                    height: `${h}px`,
                    background:
                      wk.count === 0
                        ? 'var(--track)'
                        : wk.isCurrent
                        ? 'var(--fitness)'
                        : 'color-mix(in srgb, var(--fitness) 42%, var(--soft))',
                  }}
                />
                <span className="muted num" style={{ fontSize: 11.5 }}>
                  {formatShortMD(wk.mon)}
                </span>
              </div>
            );
          })}
        </div>
        <div className="muted" style={{ fontSize: 12.5, marginTop: 14 }}>
          {tr.workoutsPerWeekNote}
        </div>
      </section>
    </div>
  );
};
