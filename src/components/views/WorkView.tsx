import React, { useState } from 'react';
import { PlannerData, PlannerProject, PlannerTask } from '../../types/planner';
import { getDaySnapshot } from '../../utils/calculations';
import {
  addDays,
  formatMinutesSeconds,
  formatShortDayDate,
  formatWeekdayLong,
  getKolkataTodayKey,
} from '../../utils/dates';
import { t } from '../../utils/i18n';
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconPencil,
  IconStar,
} from '../Icons';

interface WorkViewProps {
  data: PlannerData;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onJumpToday: () => void;
  onToggleTask: (taskId: string) => void;
  onToggleTop3: (taskId: string) => void;
  onCyclePriority: (taskId: string) => void;
  onAddProject: (name: string) => void;
  onAddTaskToProject: (title: string, projectId: string, date: string) => void;
  onEditTask: (task: PlannerTask) => void;
  onEditProject: (project: PlannerProject) => void;
  onSelectTimerMins: (mins: number) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
}

export const WorkView: React.FC<WorkViewProps> = ({
  data,
  selectedDate,
  onSelectDate,
  onJumpToday,
  onToggleTask,
  onToggleTop3,
  onCyclePriority,
  onAddProject,
  onAddTaskToProject,
  onEditTask,
  onEditProject,
  onSelectTimerMins,
  onToggleTimer,
  onResetTimer,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);
  const todayKey = getKolkataTodayKey();

  const [newProjName, setNewProjName] = useState('');
  const [projInputs, setProjInputs] = useState<Record<string, string>>({});

  const workDayTasks = data.tasks.filter(
    (tk) => tk.date === selectedDate && tk.cat === 'work'
  );
  const workDone = workDayTasks.filter((tk) => tk.done).length;
  const top3Tasks = workDayTasks.filter((tk) => tk.top).slice(0, 3);
  const top3Done = top3Tasks.filter((tk) => tk.done).length;
  const top3Pct = top3Tasks.length > 0 ? Math.round((top3Done / top3Tasks.length) * 100) : 0;

  // Focus timer geometry
  const totalSec = Math.max(60, data.timer.mins * 60);
  const ratio = Math.max(0, Math.min(1, data.timer.left / totalSec));
  const radius = 92;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - ratio);
  const todayPomo = getDaySnapshot(data, todayKey).pomo;
  const isFinished = data.timer.left === 0;

  const timerStatus = isFinished
    ? tr.sessionDone
    : data.timer.st === 'run'
    ? tr.stayWithIt
    : data.timer.st === 'pause'
    ? tr.paused
    : tr.readyPrompt;

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    const nm = newProjName.trim();
    if (!nm) return;
    onAddProject(nm);
    setNewProjName('');
  };

  const handleAddProjTask = (e: React.FormEvent, projectId: string) => {
    e.preventDefault();
    const val = (projInputs[projectId] ?? '').trim();
    if (!val) return;
    onAddTaskToProject(val, projectId, selectedDate);
    setProjInputs((prev) => ({ ...prev, [projectId]: '' }));
  };

  const priColor = (pri: 1 | 2 | 3) =>
    pri === 3 ? 'var(--home)' : pri === 2 ? 'var(--personal)' : 'var(--fitness)';
  const priLabel = (pri: 1 | 2 | 3) => (pri === 3 ? 'High' : pri === 2 ? 'Medium' : 'Low');

  const unprojectedTasks = data.tasks.filter((tk) => tk.cat === 'work' && !tk.project);

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.work}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.workSubtitle(workDone, workDayTasks.length, formatWeekdayLong(selectedDate, lang))}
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

      {/* Plan for the day (Top 3) */}
      <section className="card">
        <div className="card-hd">
          <h2>{tr.planForDay}</h2>
          <span className="lab">{tr.top3}</span>
        </div>
        <div className="list">
          {top3Tasks.length === 0 ? (
            <div className="muted" style={{ padding: '8px 0', fontSize: 13.5 }}>
              {tr.top3Empty}
            </div>
          ) : (
            top3Tasks.map((tk, idx) => (
              <div key={tk.id} className={`li${tk.done ? ' done' : ''}`}>
                <span className="top3-num num">{idx + 1}</span>
                <button
                  type="button"
                  className={`chk${tk.done ? ' on' : ''}`}
                  style={{
                    background: tk.done ? 'var(--work)' : 'transparent',
                    borderColor: tk.done ? 'transparent' : 'var(--work)',
                  }}
                  aria-label={`Toggle ${tk.title}`}
                  onClick={() => onToggleTask(tk.id)}
                >
                  {tk.done && <IconCheck />}
                </button>
                <button type="button" className="tx" onClick={() => onEditTask(tk)}>
                  {tk.title}
                </button>
                <button
                  type="button"
                  className="del-x"
                  style={{ opacity: 1 }}
                  aria-label="Remove from top 3"
                  onClick={() => onToggleTop3(tk.id)}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
        <div className="pr" style={{ marginTop: 14 }}>
          <i style={{ width: `${top3Pct}%`, background: 'var(--work)' }} />
        </div>
      </section>

      {/* Focus Timer */}
      <section className="card mt">
        <div className="card-hd">
          <h2>{tr.focusTimer}</h2>
          <span className="muted num">{tr.todayCount(todayPomo)}</span>
        </div>
        <div className="timer-box">
          <div className={`timer-ring-wrap${isFinished ? ' done' : ''}`}>
            <svg width="210" height="210" viewBox="0 0 210 210">
              <circle
                cx="105"
                cy="105"
                r={radius}
                fill="none"
                stroke="var(--track)"
                strokeWidth="8"
              />
              <circle
                cx="105"
                cy="105"
                r={radius}
                fill="none"
                stroke="var(--work)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 105 105)"
                style={{ transition: 'stroke-dashoffset 0.35s linear' }}
              />
            </svg>
            <div className="timer-center">
              <div className="timer-time num">{formatMinutesSeconds(data.timer.left)}</div>
              <div className="timer-st">{timerStatus}</div>
            </div>
          </div>

          <div className="seg" style={{ marginTop: 14 }}>
            {[15, 25, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                className={data.timer.mins === m ? 'on' : ''}
                onClick={() => onSelectTimerMins(m)}
              >
                {m}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button type="button" className="btn p" onClick={onToggleTimer}>
              {data.timer.st === 'run' ? tr.pause : tr.start}
            </button>
            <button type="button" className="btn" onClick={onResetTimer}>
              {tr.reset}
            </button>
          </div>
        </div>
      </section>

      {/* Projects Header */}
      <div className="row-hd mt" style={{ marginTop: 26 }}>
        <h2>{tr.projects}</h2>
        <form className="inline-form" onSubmit={handleAddProject}>
          <input
            type="text"
            className="fi"
            style={{ width: 200 }}
            placeholder={tr.newProject}
            value={newProjName}
            onChange={(e) => setNewProjName(e.target.value)}
          />
          <button type="submit" className="btn">
            {tr.addProject}
          </button>
        </form>
      </div>

      {/* Project Cards */}
      <div className="c2">
        {data.projects.map((proj) => {
          const pTasks = data.tasks
            .filter((tk) => tk.project === proj.id)
            .sort((a, b) => Number(a.done) - Number(b.done) || b.pri - a.pri);
          const pDone = pTasks.filter((tk) => tk.done).length;
          const pPct = pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;

          return (
            <div key={proj.id} className="card">
              <div className="card-hd" style={{ marginBottom: 8 }}>
                <h2 style={{ fontSize: 20 }}>{proj.name}</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="muted num">
                    {pDone}/{pTasks.length}
                  </span>
                  <button
                    type="button"
                    className="ibtn"
                    style={{ width: 28, height: 28 }}
                    aria-label={`Edit ${proj.name}`}
                    onClick={() => onEditProject(proj)}
                  >
                    <IconPencil />
                  </button>
                </div>
              </div>
              <div className="pr">
                <i style={{ width: `${pPct}%`, background: 'var(--work)' }} />
              </div>

              <div className="proj-list">
                {pTasks.length === 0 ? (
                  <div className="muted" style={{ fontSize: 13.5, padding: '12px 0' }}>
                    {tr.nothingPlanned}
                  </div>
                ) : (
                  pTasks.map((tk) => (
                    <div key={tk.id} className={`li${tk.done ? ' done' : ''}`}>
                      <button
                        type="button"
                        className={`chk${tk.done ? ' on' : ''}`}
                        style={{
                          background: tk.done ? 'var(--work)' : 'transparent',
                          borderColor: tk.done ? 'transparent' : 'var(--work)',
                        }}
                        aria-label={`Toggle ${tk.title}`}
                        onClick={() => onToggleTask(tk.id)}
                      >
                        {tk.done && <IconCheck />}
                      </button>
                      <button
                        type="button"
                        className="tx"
                        onClick={() => onEditTask(tk)}
                      >
                        <div>{tk.title}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {tk.date ? formatShortDayDate(tk.date, lang) : tr.someday}
                        </div>
                      </button>
                      <button
                        type="button"
                        className="pri-dot"
                        style={{ background: priColor(tk.pri) }}
                        aria-label={`Priority ${priLabel(tk.pri)}, tap to change`}
                        title={`Priority: ${priLabel(tk.pri)}`}
                        onClick={() => onCyclePriority(tk.id)}
                      />
                      <button
                        type="button"
                        className={`star-btn${tk.top ? ' on' : ''}`}
                        aria-label="Top 3 for its day"
                        onClick={() => onToggleTop3(tk.id)}
                      >
                        <IconStar filled={tk.top} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={(e) => handleAddProjTask(e, proj.id)}>
                <input
                  type="text"
                  className="fi"
                  placeholder={tr.addTaskToProject(proj.name)}
                  value={projInputs[proj.id] ?? ''}
                  onChange={(e) =>
                    setProjInputs((prev) => ({ ...prev, [proj.id]: e.target.value }))
                  }
                />
              </form>
            </div>
          );
        })}

        {unprojectedTasks.length > 0 && (
          <div className="card">
            <div className="card-hd" style={{ marginBottom: 8 }}>
              <h2 style={{ fontSize: 20 }}>{tr.noProject}</h2>
              <span className="muted num">
                {unprojectedTasks.filter((tk) => tk.done).length}/{unprojectedTasks.length}
              </span>
            </div>
            <div className="proj-list">
              {unprojectedTasks.map((tk) => (
                <div key={tk.id} className={`li${tk.done ? ' done' : ''}`}>
                  <button
                    type="button"
                    className={`chk${tk.done ? ' on' : ''}`}
                    style={{
                      background: tk.done ? 'var(--work)' : 'transparent',
                      borderColor: tk.done ? 'transparent' : 'var(--work)',
                    }}
                    onClick={() => onToggleTask(tk.id)}
                  >
                    {tk.done && <IconCheck />}
                  </button>
                  <button type="button" className="tx" onClick={() => onEditTask(tk)}>
                    <div>{tk.title}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {tk.date ? formatShortDayDate(tk.date, lang) : tr.someday}
                    </div>
                  </button>
                  <button
                    type="button"
                    className="pri-dot"
                    style={{ background: priColor(tk.pri) }}
                    aria-label={`Priority ${priLabel(tk.pri)}, tap to change`}
                    onClick={() => onCyclePriority(tk.id)}
                  />
                  <button
                    type="button"
                    className={`star-btn${tk.top ? ' on' : ''}`}
                    aria-label="Top 3 for its day"
                    onClick={() => onToggleTop3(tk.id)}
                  >
                    <IconStar filled={tk.top} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
