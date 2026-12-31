import React, { useState } from 'react';
import {
  CategoryId,
  HabitItem,
  PlannerData,
  PlannerTask,
  RouteId,
  ScheduleBlock,
} from '../../types/planner';
import {
  computeDayScore,
  getActiveRoutines,
  getActiveSupplements,
  getDaySnapshot,
} from '../../utils/calculations';
import {
  addDays,
  formatFullDate,
  formatMonthShort,
  formatTime12,
  formatTimeRange12,
  formatWeekdayLong,
  formatWeekdayShort,
  getKolkataTodayKey,
  getMondayOfWeek,
  getWeekDays,
  parseDateKey,
} from '../../utils/dates';
import { t } from '../../utils/i18n';
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconPencil,
  MoodFaceSvg,
  PebbleCairnSvg,
  WaterGlassSvg,
} from '../Icons';

export interface ModalTriggers {
  openAddBlock: () => void;
  openEditBlock: (block: ScheduleBlock) => void;
  openAddHabit: () => void;
  openEditHabit: (habit: HabitItem) => void;
  openEditTask: (task: PlannerTask) => void;
  openEditEvent: (eventId: string) => void;
}

interface TodayViewProps {
  data: PlannerData;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onJumpToday: () => void;
  onNavigate: (route: RouteId) => void;
  onUpdateDayLabel: (dateKey: string, label: string) => void;
  onToggleBlock: (dateKey: string, blockId: string) => void;
  onUseTemplateForNewDays: (dateKey: string) => void;
  onApplyLatestRoutine?: (dateKey: string) => void;
  onSetWater: (dateKey: string, water: number) => void;
  onSetWaterGoal: (dateKey: string, wg: number) => void;
  onToggleSupp: (dateKey: string, suppId: string) => void;
  onSetMood: (dateKey: string, mood: number) => void;
  onSetEnergy: (dateKey: string, energy: number) => void;
  onToggleTask: (taskId: string) => void;
  onAddTask: (title: string, cat: CategoryId, time: string, date: string) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleWorkout: (workoutId: string) => void;
  onToggleRoutineStep: (dateKey: string, stepId: string) => void;
  onToggleHabitDay: (habitId: string, dateKey: string) => void;
  modals: ModalTriggers;
}

export const TodayView: React.FC<TodayViewProps> = ({
  data,
  selectedDate,
  onSelectDate,
  onJumpToday,
  onNavigate,
  onUpdateDayLabel,
  onToggleBlock,
  onUseTemplateForNewDays,
  onApplyLatestRoutine,
  onSetWater,
  onSetWaterGoal,
  onToggleSupp,
  onSetMood,
  onSetEnergy,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onToggleWorkout,
  onToggleRoutineStep,
  onToggleHabitDay,
  modals,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);
  const todayKey = getKolkataTodayKey();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCat, setNewTaskCat] = useState<CategoryId>('personal');
  const [newTaskTime, setNewTaskTime] = useState('');

  const score = computeDayScore(data, selectedDate);
  const snap = getDaySnapshot(data, selectedDate);
  const activeRt = getActiveRoutines(data, selectedDate);
  const activeSupps = getActiveSupplements(data, selectedDate);

  const monday = getMondayOfWeek(selectedDate);
  const weekDays = getWeekDays(monday);

  const weekdayLong = formatWeekdayLong(selectedDate, lang);
  const fullDate = formatFullDate(selectedDate, lang);

  // Category cards data
  const dayWorkTasks = data.tasks
    .filter((tk) => tk.date === selectedDate && tk.cat === 'work')
    .sort((a, b) => Number(a.done) - Number(b.done) || a.time.localeCompare(b.time));
  const dayWorkouts = data.workouts.filter((w) => w.date === selectedDate);
  const allRtSteps = [...activeRt.morning, ...activeRt.evening];
  const uncheckedRt = allRtSteps.filter((step) => !snap.rt[step.id]);

  // Trackers summary
  const waterGoal = Math.max(1, snap.wg || data.settings.water || 6);
  const trackersItem = score.items.find((i) => i.key === 'trackers')!;

  // Upcoming events from selectedDate
  const upcomingEvents = data.events
    .filter((ev) => ev.date >= selectedDate)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    .slice(0, 7);

  // Day tasks (unchecked first, then checked)
  const dayTasks = data.tasks
    .filter((tk) => tk.date === selectedDate)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.time.localeCompare(b.time));
  const dayTasksDone = dayTasks.filter((tk) => tk.done).length;

  const schedDone = snap.sched.filter((b) => b.done).length;

  const handleAddTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    onAddTask(title, newTaskCat, newTaskTime, selectedDate);
    setNewTaskTitle('');
    setNewTaskTime('');
  };

  return (
    <div>
      {/* Hero Card */}
      <section className="card hero">
        <div className="hero-left">
          <div className="hero-day">{weekdayLong}</div>
          <div className="hero-date">{fullDate}</div>
          <input
            type="text"
            className="day-label"
            aria-label="Label for this day"
            placeholder={tr.dayLabelPlaceholder}
            value={snap.label}
            onChange={(e) => onUpdateDayLabel(selectedDate, e.target.value)}
          />
        </div>

        <div className="peb-wrap">
          <PebbleCairnSvg litCount={score.litStones} />
        </div>

        <div className="hero-right">
          <div className="hero-pct num">
            {score.pct}
            <span>%</span>
          </div>
          <div className="brk">
            {score.items.map((item) => {
              const w = item.total > 0 ? Math.round((item.done / item.total) * 100) : 0;
              return (
                <div className="brk-row" key={item.key}>
                  <span>{tr.breakdown[item.key]}</span>
                  <div className="pr">
                    <i style={{ width: `${w}%`, background: item.color }} />
                  </div>
                  <span className="num">
                    {item.done}/{item.total}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7-Day Week Strip */}
      <section className="strip" aria-label="Week days">
        <button
          type="button"
          className="ibtn"
          aria-label="Previous week"
          onClick={() => onSelectDate(addDays(selectedDate, -7))}
        >
          <IconChevronLeft />
        </button>

        <div className="strip-days">
          {weekDays.map((dk) => {
            const ds = computeDayScore(data, dk);
            const { d } = parseDateKey(dk);
            const isSel = dk === selectedDate;
            const isNow = dk === todayKey;
            return (
              <button
                key={dk}
                type="button"
                className={`dp${isSel ? ' on' : ''}${isNow ? ' now' : ''}`}
                onClick={() => onSelectDate(dk)}
              >
                <span className="dp-wk">{formatWeekdayShort(dk, lang)}</span>
                <span className="dp-num num">{d}</span>
                <span className="dp-bar">
                  <i style={{ width: `${ds.pct}%` }} />
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="ibtn"
          aria-label="Next week"
          onClick={() => onSelectDate(addDays(selectedDate, 7))}
        >
          <IconChevronRight />
        </button>

        <button type="button" className="btn sm" onClick={onJumpToday}>
          {tr.todayBtn}
        </button>
      </section>

      {/* 3 Category Summary Cards */}
      <section className="c3">
        {/* Work */}
        <div className="card">
          <div className="card-hd" style={{ marginBottom: 6 }}>
            <span className="lab">{data.settings.cats.work.name}</span>
            <button type="button" className="link-btn" onClick={() => onNavigate('work')}>
              {tr.openArrow}
            </button>
          </div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 32, lineHeight: 1.15 }} className="num">
            {score.workPct}%
          </div>
          <div className="pr" style={{ margin: '10px 0 12px' }}>
            <i style={{ width: `${score.workPct}%`, background: data.settings.cats.work.color }} />
          </div>
          <div className="list">
            {dayWorkTasks.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                {tr.nothingPlanned}
              </div>
            ) : (
              dayWorkTasks.slice(0, 3).map((tk) => (
                <div key={tk.id} className={`li${tk.done ? ' done' : ''}`}>
                  <button
                    type="button"
                    className={`chk${tk.done ? ' on' : ''}`}
                    style={{
                      background: tk.done ? data.settings.cats.work.color : 'transparent',
                      borderColor: tk.done ? 'transparent' : data.settings.cats.work.color,
                    }}
                    aria-label={`Toggle ${tk.title}`}
                    onClick={() => onToggleTask(tk.id)}
                  >
                    {tk.done && <IconCheck />}
                  </button>
                  <button
                    type="button"
                    className="tx"
                    onClick={() => modals.openEditTask(tk)}
                  >
                    {tk.title}
                  </button>
                  {tk.time && <span className="tm">{formatTime12(tk.time)}</span>}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Fitness */}
        <div className="card">
          <div className="card-hd" style={{ marginBottom: 6 }}>
            <span className="lab">{data.settings.cats.fitness.name}</span>
            <button type="button" className="link-btn" onClick={() => onNavigate('fitness')}>
              {tr.openArrow}
            </button>
          </div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 32, lineHeight: 1.15 }} className="num">
            {score.fitnessPct}%
          </div>
          <div className="pr" style={{ margin: '10px 0 12px' }}>
            <i style={{ width: `${score.fitnessPct}%`, background: data.settings.cats.fitness.color }} />
          </div>
          <div className="list">
            {dayWorkouts.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                {tr.nothingPlanned}
              </div>
            ) : (
              dayWorkouts.slice(0, 3).map((wk) => (
                <div key={wk.id} className={`li${wk.done ? ' done' : ''}`}>
                  <button
                    type="button"
                    className={`chk${wk.done ? ' on' : ''}`}
                    style={{
                      background: wk.done ? data.settings.cats.fitness.color : 'transparent',
                      borderColor: wk.done ? 'transparent' : data.settings.cats.fitness.color,
                    }}
                    aria-label={`Toggle ${wk.type}`}
                    onClick={() => onToggleWorkout(wk.id)}
                  >
                    {wk.done && <IconCheck />}
                  </button>
                  <span className="tx">
                    {wk.type} · {wk.mins} min
                  </span>
                  {wk.time && <span className="tm">{formatTime12(wk.time)}</span>}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Self-care */}
        <div className="card">
          <div className="card-hd" style={{ marginBottom: 6 }}>
            <span className="lab">{data.settings.cats.self.name}</span>
            <button type="button" className="link-btn" onClick={() => onNavigate('self')}>
              {tr.openArrow}
            </button>
          </div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 32, lineHeight: 1.15 }} className="num">
            {score.selfPct}%
          </div>
          <div className="pr" style={{ margin: '10px 0 12px' }}>
            <i style={{ width: `${score.selfPct}%`, background: data.settings.cats.self.color }} />
          </div>
          <div className="list">
            {allRtSteps.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                {tr.nothingPlanned}
              </div>
            ) : uncheckedRt.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                {tr.allCaughtUp}
              </div>
            ) : (
              uncheckedRt.slice(0, 3).map((step) => (
                <div key={step.id} className="li">
                  <button
                    type="button"
                    className="chk"
                    style={{ borderColor: data.settings.cats.self.color }}
                    aria-label={`Toggle ${step.name}`}
                    onClick={() => onToggleRoutineStep(selectedDate, step.id)}
                  />
                  <span className="tx">{step.name}</span>
                  {step.time && <span className="tm">{formatTime12(step.time)}</span>}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Schedule, Trackers, Coming up */}
      <section className="c3 mt">
        {/* Schedule */}
        <div className="card">
          <div className="card-hd">
            <h2>{tr.scheduleTitle(weekdayLong)}</h2>
            <span className="muted num">
              {schedDone}/{snap.sched.length}
            </span>
          </div>

          <div className="tl">
            {snap.sched.map((blk) => {
              const isCollege = blk.kind === 'college';
              const showResearchNote = isCollege && blk.title.includes('SQLiteVerify');
              return (
                <div
                  key={blk.id}
                  className={`tl-row${isCollege ? ' college' : ''}${blk.done ? ' done' : ''}`}
                >
                  <span className="tl-time tm">
                    {formatTimeRange12(blk.time, blk.endTime)}
                  </span>
                  <button
                    type="button"
                    className={`chk${blk.done ? ' on' : ''}`}
                    style={
                      isCollege
                        ? undefined
                        : {
                            background: blk.done ? 'var(--fitness)' : 'transparent',
                            borderColor: blk.done ? 'transparent' : 'var(--line)',
                          }
                    }
                    aria-label={`Toggle ${blk.title}`}
                    onClick={() => onToggleBlock(selectedDate, blk.id)}
                  >
                    {blk.done && <IconCheck />}
                  </button>
                  <div className="tl-main">
                    <div className="tl-head">
                      {isCollege && <span className="college-badge">COLLEGE</span>}
                      <button
                        type="button"
                        className="tx"
                        onClick={() => modals.openEditBlock(blk)}
                      >
                        {blk.title}
                      </button>
                    </div>
                    {showResearchNote && (
                      <div className="research-note">
                        Mark attendance within 15 minutes of the scheduled research start.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
            <button type="button" className="btn sm" onClick={modals.openAddBlock}>
              {tr.addBlock}
            </button>
            <button
              type="button"
              className="btn sm"
              onClick={() => onUseTemplateForNewDays(selectedDate)}
            >
              {tr.useForNewDays}
            </button>
            {snap.legacyCustom && onApplyLatestRoutine && (
              <button
                type="button"
                className="btn sm"
                onClick={() => onApplyLatestRoutine(selectedDate)}
              >
                Update day to latest routine
              </button>
            )}
          </div>
        </div>

        {/* Trackers */}
        <div className="card">
          <div className="card-hd">
            <h2>{tr.trackers}</h2>
            <span className="muted num">
              {trackersItem.done}/{trackersItem.total}
            </span>
          </div>

          <div className="tr-sec">
            <div className="tr-hd">
              <span>{tr.water}</span>
              <span className="step">
                <button
                  type="button"
                  aria-label="Fewer glasses in the goal"
                  onClick={() => onSetWaterGoal(selectedDate, Math.max(1, waterGoal - 1))}
                >
                  −
                </button>
                <span className="muted num">
                  {Math.min(snap.water, waterGoal)}/{waterGoal}
                </span>
                <button
                  type="button"
                  aria-label="More glasses in the goal"
                  onClick={() => onSetWaterGoal(selectedDate, Math.min(16, waterGoal + 1))}
                >
                  +
                </button>
              </span>
            </div>
            <div className="gls">
              {Array.from({ length: waterGoal }, (_, idx) => {
                const n = idx + 1;
                const filled = n <= snap.water;
                return (
                  <button
                    key={n}
                    type="button"
                    className="gl"
                    aria-label={`Glass ${n}`}
                    onClick={() => onSetWater(selectedDate, snap.water === n ? n - 1 : n)}
                  >
                    <WaterGlassSvg filled={filled} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="tr-sec">
            <div className="tr-hd">
              <span>{tr.supplements}</span>
              <span className="muted num">
                {activeSupps.filter((s) => snap.supps[s.id]).length}/{activeSupps.length}
              </span>
            </div>
            {activeSupps.length === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>
                {tr.noSupplements}
              </div>
            ) : (
              <div className="chips">
                {activeSupps.map((s) => {
                  const taken = Boolean(snap.supps[s.id]);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`chip${taken ? ' on' : ''}`}
                      onClick={() => onToggleSupp(selectedDate, s.id)}
                    >
                      {taken ? `✓ ${s.name}` : s.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="tr-sec">
            <div className="tr-hd">
              <span>{tr.mood}</span>
              <span className="muted">
                {snap.mood > 0 ? tr.moodLabels[snap.mood - 1] : ''}
              </span>
            </div>
            <div className="moods">
              {([1, 2, 3, 4, 5] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  className={`sc${snap.mood === lv ? ' on' : ''}`}
                  aria-label={`Mood ${lv} of 5`}
                  onClick={() => onSetMood(selectedDate, snap.mood === lv ? 0 : lv)}
                >
                  <MoodFaceSvg level={lv} />
                </button>
              ))}
            </div>
          </div>

          <div className="tr-sec">
            <div className="tr-hd">
              <span>{tr.energy}</span>
              <span className="muted num">
                {snap.energy > 0 ? `${snap.energy} ${tr.of5}` : ''}
              </span>
            </div>
            <div className="moods">
              {[1, 2, 3, 4, 5].map((lv) => (
                <button
                  key={lv}
                  type="button"
                  className={`sc en num${snap.energy === lv ? ' on' : ''}`}
                  aria-label={`Energy ${lv} of 5`}
                  onClick={() => onSetEnergy(selectedDate, snap.energy === lv ? 0 : lv)}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Coming up */}
        <div className="card">
          <div className="card-hd">
            <h2>{tr.comingUp}</h2>
            <button type="button" className="link-btn" onClick={() => onNavigate('calendar')}>
              {tr.calendarArrow}
            </button>
          </div>
          <div className="list">
            {upcomingEvents.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                {tr.noUpcoming}
              </div>
            ) : (
              upcomingEvents.map((ev) => {
                const { d } = parseDateKey(ev.date);
                const catColor = data.settings.cats[ev.cat]?.color ?? 'var(--personal)';
                return (
                  <button
                    key={ev.id}
                    type="button"
                    className="li"
                    style={{ width: '100%', textAlign: 'left' }}
                    onClick={() => modals.openEditEvent(ev.id)}
                  >
                    <div
                      className="ev-badge"
                      style={{
                        background: `color-mix(in srgb, ${catColor} 18%, var(--soft))`,
                      }}
                    >
                      <span>{formatMonthShort(ev.date, lang)}</span>
                      <b className="num">{d}</b>
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 500 }}>{ev.title}</div>
                      <div className="muted" style={{ fontSize: 12.5 }}>
                        {formatWeekdayShort(ev.date, lang)}
                        {ev.time ? ` · ${formatTime12(ev.time)}` : ''}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Tasks & reminders */}
      <section className="card mt">
        <div className="card-hd">
          <h2>{tr.tasksReminders}</h2>
          <span className="muted num">
            {dayTasksDone}/{dayTasks.length}
          </span>
        </div>

        <form className="inline-form" style={{ marginBottom: 14 }} onSubmit={handleAddTaskSubmit}>
          <input
            type="text"
            className="fi grow"
            placeholder={tr.addTaskPlaceholder}
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
          />
          <select
            className="fi"
            aria-label="Category"
            value={newTaskCat}
            onChange={(e) => setNewTaskCat(e.target.value as CategoryId)}
          >
            {(['work', 'fitness', 'self', 'home', 'personal'] as CategoryId[]).map((cid) => (
              <option key={cid} value={cid}>
                {data.settings.cats[cid].name}
              </option>
            ))}
          </select>
          <input
            type="time"
            className="fi"
            style={{ width: 'auto' }}
            aria-label="Time"
            value={newTaskTime}
            onChange={(e) => setNewTaskTime(e.target.value)}
          />
          <button type="submit" className="btn p">
            {tr.addBtn}
          </button>
        </form>

        <div className="list">
          {dayTasks.length === 0 ? (
            <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
              {tr.nothingPlanned}
            </div>
          ) : (
            dayTasks.map((tk) => {
              const cat = data.settings.cats[tk.cat];
              return (
                <div key={tk.id} className={`li${tk.done ? ' done' : ''}`}>
                  <button
                    type="button"
                    className={`chk${tk.done ? ' on' : ''}`}
                    style={{
                      background: tk.done ? cat.color : 'transparent',
                      borderColor: tk.done ? 'transparent' : cat.color,
                    }}
                    aria-label={`Toggle ${tk.title}`}
                    onClick={() => onToggleTask(tk.id)}
                  >
                    {tk.done && <IconCheck />}
                  </button>
                  <button
                    type="button"
                    className="tx"
                    onClick={() => modals.openEditTask(tk)}
                  >
                    {tk.title}
                  </button>
                  {tk.time && <span className="tm">{formatTime12(tk.time)}</span>}
                  <span
                    className="cat-pill"
                    style={{ background: `color-mix(in srgb, ${cat.color} 18%, var(--card))` }}
                  >
                    <i className="cat-dot" style={{ background: cat.color }} />
                    {cat.name}
                  </span>
                  <button
                    type="button"
                    className="del-x"
                    aria-label={`Delete ${tk.title}`}
                    onClick={() => onDeleteTask(tk.id)}
                  >
                    ×
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Habits */}
      <section className="card mt">
        <div className="card-hd">
          <h2>{tr.habits}</h2>
          <button type="button" className="btn sm" onClick={modals.openAddHabit}>
            {tr.addHabit}
          </button>
        </div>

        <div className="hab-hd">
          <span />
          {weekDays.map((dk) => (
            <span key={dk}>{formatWeekdayShort(dk, lang).charAt(0)}</span>
          ))}
          <span />
          <span />
        </div>

        {data.habits.map((hb) => {
          const catColor = data.settings.cats[hb.cat]?.color ?? 'var(--personal)';
          const log = data.habitLog[hb.id] ?? {};
          const doneCount = weekDays.filter((dk) => Boolean(log[dk])).length;
          return (
            <div key={hb.id} className="hab-row">
              <button
                type="button"
                className="hab-name"
                style={{ textAlign: 'left', fontWeight: 400 }}
                onClick={() => modals.openEditHabit(hb)}
              >
                {hb.name}
              </button>
              <div className="hab-dots">
                {weekDays.map((dk) => {
                  const checked = Boolean(log[dk]);
                  return (
                    <button
                      key={dk}
                      type="button"
                      className="hdot"
                      aria-label={`${hb.name} on ${dk}`}
                      style={{
                        background: checked ? catColor : 'var(--soft)',
                      }}
                      onClick={() => onToggleHabitDay(hb.id, dk)}
                    />
                  );
                })}
              </div>
              <span className="muted num" style={{ textAlign: 'right', fontSize: 13 }}>
                {doneCount}/7
              </span>
              <button
                type="button"
                className="ibtn"
                style={{ width: 28, height: 28 }}
                aria-label={`Edit ${hb.name}`}
                onClick={() => modals.openEditHabit(hb)}
              >
                <IconPencil />
              </button>
            </div>
          );
        })}
      </section>
    </div>
  );
};
