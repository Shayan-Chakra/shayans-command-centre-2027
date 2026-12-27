import React, { useState } from 'react';
import { GoalItem, PlannerData } from '../../types/planner';
import { daysBetween, formatMonthDayYear, getKolkataTodayKey } from '../../utils/dates';
import { t } from '../../utils/i18n';
import { IconCheck, IconPencil } from '../Icons';

interface GoalsViewProps {
  data: PlannerData;
  onNewGoalModal: () => void;
  onEditGoalModal: (goal: GoalItem) => void;
  onUpdateGoalProgress: (goalId: string, pct: number) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onAddMilestone: (goalId: string, title: string) => void;
}

export const GoalsView: React.FC<GoalsViewProps> = ({
  data,
  onNewGoalModal,
  onEditGoalModal,
  onUpdateGoalProgress,
  onToggleMilestone,
  onAddMilestone,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);
  const todayKey = getKolkataTodayKey();

  const [msInputs, setMsInputs] = useState<Record<string, string>>({});

  const submitMilestone = (goalId: string, e: React.FormEvent) => {
    e.preventDefault();
    const val = (msInputs[goalId] ?? '').trim();
    if (!val) return;
    onAddMilestone(goalId, val);
    setMsInputs((prev) => ({ ...prev, [goalId]: '' }));
  };

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.goals}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.goalsSubtitle}
          </div>
        </div>
        <button type="button" className="btn p" onClick={onNewGoalModal}>
          {tr.newGoal}
        </button>
      </div>

      {data.goals.length === 0 ? (
        <div className="card" style={{ maxWidth: 520 }}>
          <div className="muted">{tr.noGoals}</div>
        </div>
      ) : (
        <div className="c2">
          {data.goals.map((g) => {
            const catColor = data.settings.cats[g.cat]?.color ?? 'var(--work)';
            const diffDays = g.date ? daysBetween(todayKey, g.date) : null;
            const dateLine = g.date
              ? `${formatMonthDayYear(g.date, lang)} · ${
                  diffDays === 0
                    ? tr.targetToday
                    : diffDays !== null && diffDays > 0
                    ? tr.daysToGo(diffDays)
                    : tr.pastTarget
                }`
              : '';

            return (
              <section key={g.id} className="card">
                <div className="card-hd" style={{ marginBottom: 4 }}>
                  <h2>{g.title}</h2>
                  <button
                    type="button"
                    className="ibtn"
                    style={{ width: 28, height: 28 }}
                    aria-label={`Edit ${g.title}`}
                    onClick={() => onEditGoalModal(g)}
                  >
                    <IconPencil />
                  </button>
                </div>
                {dateLine && (
                  <div className="muted" style={{ fontSize: 13 }}>
                    {dateLine}
                  </div>
                )}

                <div
                  style={{ fontFamily: 'var(--serif)', fontSize: 36, lineHeight: 1.15, marginTop: 12 }}
                  className="num"
                >
                  {g.p}%
                </div>

                <input
                  type="range"
                  className="goal-range"
                  min={0}
                  max={100}
                  aria-label={`Progress for ${g.title}`}
                  style={
                    {
                      '--slider-col': catColor,
                      background: `linear-gradient(to right, ${catColor} ${g.p}%, var(--track) ${g.p}%)`,
                    } as React.CSSProperties
                  }
                  value={g.p}
                  onChange={(e) => onUpdateGoalProgress(g.id, Number(e.target.value))}
                />

                <div className="list">
                  {g.ms.map((m) => (
                    <div key={m.id} className={`li${m.done ? ' done' : ''}`}>
                      <button
                        type="button"
                        className={`chk${m.done ? ' on' : ''}`}
                        style={{
                          background: m.done ? catColor : 'transparent',
                          borderColor: m.done ? 'transparent' : catColor,
                        }}
                        aria-label={`Toggle ${m.t}`}
                        onClick={() => onToggleMilestone(g.id, m.id)}
                      >
                        {m.done && <IconCheck />}
                      </button>
                      <span className="tx">{m.t}</span>
                    </div>
                  ))}
                </div>

                <form style={{ marginTop: 12 }} onSubmit={(e) => submitMilestone(g.id, e)}>
                  <input
                    type="text"
                    className="fi"
                    placeholder={tr.addMilestone}
                    value={msInputs[g.id] ?? ''}
                    onChange={(e) =>
                      setMsInputs((prev) => ({ ...prev, [g.id]: e.target.value }))
                    }
                  />
                </form>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
