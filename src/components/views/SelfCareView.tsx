import React, { useState } from 'react';
import { PlannerData, RoutineStep, SupplementItem } from '../../types/planner';
import {
  getActiveRoutines,
  getActiveSupplements,
  getDaySnapshot,
} from '../../utils/calculations';
import {
  addDays,
  formatShortDayDate,
  formatTime12,
  formatWeekdayLong,
  formatWeekdayShort,
  getMondayOfWeek,
  getWeekDays,
} from '../../utils/dates';
import { t } from '../../utils/i18n';
import { IconCheck, IconChevronLeft, IconChevronRight, MoodFaceSvg } from '../Icons';

interface SelfCareViewProps {
  data: PlannerData;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onJumpToday: () => void;
  onToggleRoutineStep: (dateKey: string, stepId: string) => void;
  onAddRoutineStep: (kind: 'morning' | 'evening', name: string, time: string, from: string) => void;
  onEditRoutineStep: (kind: 'morning' | 'evening', step: RoutineStep) => void;
  onToggleSupp: (dateKey: string, suppId: string) => void;
  onAddSuppModal: () => void;
  onEditSuppModal: (supp: SupplementItem) => void;
  onSetMood: (dateKey: string, mood: number) => void;
  onSetEnergy: (dateKey: string, energy: number) => void;
}

const MiniRing: React.FC<{ pct: number }> = ({ pct }) => {
  const r = 22;
  const c = 2 * Math.PI * r;
  const off = c * (1 - pct / 100);
  return (
    <div style={{ position: 'relative', width: 54, height: 54, display: 'grid', placeItems: 'center' }}>
      <svg width="54" height="54" viewBox="0 0 54 54">
        <circle cx="27" cy="27" r={r} fill="none" stroke="var(--track)" strokeWidth="4.5" />
        <circle
          cx="27"
          cy="27"
          r={r}
          fill="none"
          stroke="var(--self)"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
          transform="rotate(-90 27 27)"
        />
      </svg>
      <span className="num" style={{ position: 'absolute', fontSize: 12.5, fontWeight: 500 }}>
        {pct}%
      </span>
    </div>
  );
};

export const SelfCareView: React.FC<SelfCareViewProps> = ({
  data,
  selectedDate,
  onSelectDate,
  onJumpToday,
  onToggleRoutineStep,
  onAddRoutineStep,
  onEditRoutineStep,
  onToggleSupp,
  onAddSuppModal,
  onEditSuppModal,
  onSetMood,
  onSetEnergy,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);

  const [mName, setMName] = useState('');
  const [mTime, setMTime] = useState('');
  const [eName, setEName] = useState('');
  const [eTime, setETime] = useState('');

  const snap = getDaySnapshot(data, selectedDate);
  const activeRt = getActiveRoutines(data, selectedDate);
  const activeSupps = getActiveSupplements(data, selectedDate);

  const mDone = activeRt.morning.filter((s) => Boolean(snap.rt[s.id])).length;
  const mPct = activeRt.morning.length > 0 ? Math.round((mDone / activeRt.morning.length) * 100) : 0;

  const eDone = activeRt.evening.filter((s) => Boolean(snap.rt[s.id])).length;
  const ePct = activeRt.evening.length > 0 ? Math.round((eDone / activeRt.evening.length) * 100) : 0;

  const totalSteps = activeRt.morning.length + activeRt.evening.length;
  const totalDone = mDone + eDone;
  const overallPct = totalSteps > 0 ? Math.round((totalDone / totalSteps) * 100) : 0;

  const weekDays = getWeekDays(getMondayOfWeek(selectedDate));

  const submitRoutine = (kind: 'morning' | 'evening', e: React.FormEvent) => {
    e.preventDefault();
    const nm = (kind === 'morning' ? mName : eName).trim();
    const tm = kind === 'morning' ? mTime : eTime;
    if (!nm) return;
    onAddRoutineStep(kind, nm, tm || (kind === 'morning' ? '08:00' : '21:00'), selectedDate);
    if (kind === 'morning') {
      setMName('');
      setMTime('');
    } else {
      setEName('');
      setETime('');
    }
  };

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.self}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.selfSubtitle(overallPct, totalDone, totalSteps, formatWeekdayLong(selectedDate, lang))}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="ibtn"
            aria-label="Previous day"
            onClick={() => onSelectDate(addDays(selectedDate, -1))}
          >
            <IconChevronLeft />
          </button>
          <span style={{ fontWeight: 500, minWidth: 96, textAlign: 'center' }}>
            {formatShortDayDate(selectedDate, lang)}
          </span>
          <button
            type="button"
            className="ibtn"
            aria-label="Next day"
            onClick={() => onSelectDate(addDays(selectedDate, 1))}
          >
            <IconChevronRight />
          </button>
          <button type="button" className="btn sm" onClick={onJumpToday}>
            {tr.todayBtn}
          </button>
        </div>
      </div>

      {/* Morning & Evening Routines */}
      <div className="c2">
        {(['morning', 'evening'] as const).map((kind) => {
          const steps = activeRt[kind];
          const doneCount = kind === 'morning' ? mDone : eDone;
          const pct = kind === 'morning' ? mPct : ePct;
          const title = kind === 'morning' ? tr.morningRoutine : tr.eveningRoutine;
          return (
            <section key={kind} className="card">
              <div className="card-hd">
                <div>
                  <h2>{title}</h2>
                  <div className="muted" style={{ fontSize: 13 }}>
                    {tr.ofTotal(doneCount, steps.length)}
                  </div>
                </div>
                <MiniRing pct={pct} />
              </div>

              <div className="list">
                {steps.length === 0 ? (
                  <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                    {tr.nothingPlanned}
                  </div>
                ) : (
                  steps.map((step) => {
                    const checked = Boolean(snap.rt[step.id]);
                    return (
                      <div key={step.id} className={`li${checked ? ' done' : ''}`}>
                        <button
                          type="button"
                          className={`chk${checked ? ' on' : ''}`}
                          style={{
                            background: checked ? 'var(--self)' : 'transparent',
                            borderColor: checked ? 'transparent' : 'var(--self)',
                          }}
                          aria-label={`Toggle ${step.name}`}
                          onClick={() => onToggleRoutineStep(selectedDate, step.id)}
                        >
                          {checked && <IconCheck />}
                        </button>
                        <button
                          type="button"
                          className="tx"
                          onClick={() => onEditRoutineStep(kind, step)}
                        >
                          {step.name}
                        </button>
                        {step.time && <span className="tm">{formatTime12(step.time)}</span>}
                      </div>
                    );
                  })
                )}
              </div>

              <form
                className="inline-form"
                style={{ marginTop: 14 }}
                onSubmit={(e) => submitRoutine(kind, e)}
              >
                <input
                  type="text"
                  className="fi grow"
                  placeholder={tr.addStepPlaceholder}
                  value={kind === 'morning' ? mName : eName}
                  onChange={(e) =>
                    kind === 'morning' ? setMName(e.target.value) : setEName(e.target.value)
                  }
                />
                <input
                  type="time"
                  className="fi"
                  style={{ width: 'auto' }}
                  aria-label="Step time"
                  value={kind === 'morning' ? mTime : eTime}
                  onChange={(e) =>
                    kind === 'morning' ? setMTime(e.target.value) : setETime(e.target.value)
                  }
                />
                <button type="submit" className="btn">
                  {tr.addBtn}
                </button>
              </form>
            </section>
          );
        })}
      </div>

      {/* Supplements + Mood & Energy Chart */}
      <div className="c2 mt">
        <section className="card">
          <div className="card-hd">
            <h2>{tr.supplements}</h2>
            <button type="button" className="btn sm" onClick={onAddSuppModal}>
              + Add
            </button>
          </div>
          <div className="list">
            {activeSupps.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                {tr.nothingPlanned}
              </div>
            ) : (
              activeSupps.map((sp) => {
                const taken = Boolean(snap.supps[sp.id]);
                return (
                  <div key={sp.id} className={`li${taken ? ' done' : ''}`}>
                    <button
                      type="button"
                      className={`chk${taken ? ' on' : ''}`}
                      style={{
                        background: taken ? 'var(--personal)' : 'transparent',
                        borderColor: taken ? 'transparent' : 'var(--personal)',
                      }}
                      aria-label={`Toggle ${sp.name}`}
                      onClick={() => onToggleSupp(selectedDate, sp.id)}
                    >
                      {taken && <IconCheck />}
                    </button>
                    <button
                      type="button"
                      className="tx"
                      onClick={() => onEditSuppModal(sp)}
                    >
                      <div>{sp.name}</div>
                      {sp.dose && (
                        <div className="muted" style={{ fontSize: 12 }}>
                          {sp.dose}
                        </div>
                      )}
                    </button>
                    {sp.time && <span className="tm">{formatTime12(sp.time)}</span>}
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-hd">
            <h2>{tr.moodEnergy}</h2>
            <div style={{ display: 'flex', gap: 12, fontSize: 12.5, color: 'var(--muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <i className="cat-dot" style={{ background: 'var(--self)' }} />
                {tr.mood}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <i className="cat-dot" style={{ background: 'var(--fitness)' }} />
                {tr.energy}
              </span>
            </div>
          </div>

          <div className="c2" style={{ gap: 12 }}>
            <div>
              <div className="lab" style={{ marginBottom: 8 }}>
                {tr.mood}
              </div>
              <div className="moods">
                {([1, 2, 3, 4, 5] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    className={`sc${snap.mood === lv ? ' on' : ''}`}
                    style={{ width: 38, height: 38, borderRadius: 12 }}
                    aria-label={`Mood ${lv} of 5`}
                    onClick={() => onSetMood(selectedDate, snap.mood === lv ? 0 : lv)}
                  >
                    <MoodFaceSvg level={lv} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="lab" style={{ marginBottom: 8 }}>
                {tr.energy}
              </div>
              <div className="moods">
                {[1, 2, 3, 4, 5].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    className={`sc en num${snap.energy === lv ? ' on' : ''}`}
                    style={{ width: 38, height: 38, borderRadius: 12 }}
                    aria-label={`Energy ${lv} of 5`}
                    onClick={() => onSetEnergy(selectedDate, snap.energy === lv ? 0 : lv)}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="cht">
            {weekDays.map((dk) => {
              const ds = getDaySnapshot(data, dk);
              const moodH = ds.mood > 0 ? Math.round((ds.mood / 5) * 105) : 4;
              const energyH = ds.energy > 0 ? Math.round((ds.energy / 5) * 105) : 4;
              return (
                <div key={dk} className="cht-col">
                  <div className="bs">
                    <div
                      className="bar"
                      title={`Mood: ${ds.mood || '—'}`}
                      style={{
                        height: `${moodH}px`,
                        background: ds.mood > 0 ? 'var(--self)' : 'var(--track)',
                      }}
                    />
                    <div
                      className="bar"
                      title={`Energy: ${ds.energy || '—'}`}
                      style={{
                        height: `${energyH}px`,
                        background: ds.energy > 0 ? 'var(--fitness)' : 'var(--track)',
                      }}
                    />
                  </div>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {formatWeekdayShort(dk, lang)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
