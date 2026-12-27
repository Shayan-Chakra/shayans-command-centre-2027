import React, { useState } from 'react';
import { CalendarEvent, CategoryId, PlannerData } from '../../types/planner';
import {
  addDays,
  addMonthsToKey,
  formatMonthYear,
  formatShortDayDate,
  formatTime12,
  formatWeekRange,
  getKolkataTodayKey,
  getMondayOfWeek,
  getMonthGrid,
  getWeekDays,
  parseDateKey,
} from '../../utils/dates';
import { t } from '../../utils/i18n';
import { IconChevronLeft, IconChevronRight } from '../Icons';

interface CalendarViewProps {
  data: PlannerData;
  selectedDate: string;
  onOpenDayInToday: (dateKey: string) => void;
  onAddEvent: (title: string, date: string, time: string, cat: CategoryId) => void;
  onEditEvent: (ev: CalendarEvent) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  data,
  selectedDate,
  onOpenDayInToday,
  onAddEvent,
  onEditEvent,
}) => {
  const lang = data.settings.lang;
  const tr = t(lang);
  const todayKey = getKolkataTodayKey();

  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [monthKey, setMonthKey] = useState<string>(selectedDate.slice(0, 7));
  const [weekMon, setWeekMon] = useState<string>(getMondayOfWeek(selectedDate));

  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(selectedDate);
  const [evTime, setEvTime] = useState('');
  const [evCat, setEvCat] = useState<CategoryId>('personal');

  const [yearNum, monthNum] = monthKey.split('-').map(Number);
  const gridCells = getMonthGrid(yearNum, monthNum);
  const weekDays = getWeekDays(weekMon);

  const monthEvents = data.events
    .filter((ev) => ev.date.startsWith(monthKey))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const handlePrev = () => {
    if (mode === 'month') setMonthKey((m) => addMonthsToKey(m, -1));
    else setWeekMon((w) => addDays(w, -7));
  };

  const handleNext = () => {
    if (mode === 'month') setMonthKey((m) => addMonthsToKey(m, 1));
    else setWeekMon((w) => addDays(w, 7));
  };

  const handleJumpToday = () => {
    setMonthKey(todayKey.slice(0, 7));
    setWeekMon(getMondayOfWeek(todayKey));
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = evTitle.trim();
    if (!title || !evDate) return;
    onAddEvent(title, evDate, evTime, evCat);
    setEvTitle('');
    setEvTime('');
  };

  const getItemsForDay = (dk: string) => {
    const items: Array<{ id: string; title: string; time: string; color: string }> = [];
    for (const tk of data.tasks.filter((x) => x.date === dk)) {
      items.push({
        id: `t-${tk.id}`,
        title: tk.title,
        time: tk.time,
        color: data.settings.cats[tk.cat]?.color ?? 'var(--work)',
      });
    }
    for (const ev of data.events.filter((x) => x.date === dk)) {
      items.push({
        id: `e-${ev.id}`,
        title: ev.title,
        time: ev.time,
        color: data.settings.cats[ev.cat]?.color ?? 'var(--personal)',
      });
    }
    for (const wk of data.workouts.filter((x) => x.date === dk)) {
      items.push({
        id: `w-${wk.id}`,
        title: wk.type,
        time: wk.time,
        color: data.settings.cats.fitness.color,
      });
    }
    return items.sort((a, b) => a.time.localeCompare(b.time));
  };

  return (
    <div>
      <div className="row-hd">
        <div>
          <h1>{tr.tabs.calendar}</h1>
          <div className="muted" style={{ marginTop: 4 }}>
            {tr.calendarSubtitle}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="seg">
            <button
              type="button"
              className={mode === 'month' ? 'on' : ''}
              onClick={() => setMode('month')}
            >
              {tr.month}
            </button>
            <button
              type="button"
              className={mode === 'week' ? 'on' : ''}
              onClick={() => setMode('week')}
            >
              {tr.week}
            </button>
          </div>
          <button type="button" className="ibtn" aria-label="Previous" onClick={handlePrev}>
            <IconChevronLeft />
          </button>
          <button type="button" className="ibtn" aria-label="Next" onClick={handleNext}>
            <IconChevronRight />
          </button>
          <button type="button" className="btn sm" onClick={handleJumpToday}>
            {tr.todayBtn}
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <section className="card">
        <h2 style={{ marginBottom: 16 }}>
          {mode === 'month' ? formatMonthYear(monthKey, lang) : formatWeekRange(weekMon, lang)}
        </h2>

        <div className="mo-hd lab">
          {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        {mode === 'month' ? (
          <div className="mo">
            {gridCells.map((cell) => {
              const dayEvs = data.events.filter((ev) => ev.date === cell.dateKey);
              const dayItems = getItemsForDay(cell.dateKey);
              const isNow = cell.dateKey === todayKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  className={`cd${cell.inMonth ? '' : ' out'}`}
                  onClick={() => onOpenDayInToday(cell.dateKey)}
                >
                  <span className={`cd-num num${isNow ? ' now' : ''}`}>{cell.day}</span>
                  {dayEvs.slice(0, 2).map((ev) => (
                    <div
                      key={ev.id}
                      className="e"
                      style={{
                        borderColor: data.settings.cats[ev.cat]?.color ?? 'var(--personal)',
                      }}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {dayItems.length > 0 && (
                    <div className="dots">
                      {dayItems.slice(0, 6).map((it) => (
                        <i key={it.id} style={{ background: it.color }} />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="wk">
            {weekDays.map((dk) => {
              const { d } = parseDateKey(dk);
              const isNow = dk === todayKey;
              const items = getItemsForDay(dk);
              return (
                <button
                  key={dk}
                  type="button"
                  className="wk-col"
                  onClick={() => onOpenDayInToday(dk)}
                >
                  <span className={`cd-num num${isNow ? ' now' : ''}`}>{d}</span>
                  {items.map((it) => (
                    <div key={it.id} className="wk-item" style={{ borderColor: it.color }}>
                      {it.time ? `${formatTime12(it.time)} ` : ''}
                      {it.title}
                    </div>
                  ))}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2 columns: Add event + Events this month */}
      <div className="c2 mt">
        <section className="card">
          <h2>{tr.addEvent}</h2>
          <form onSubmit={handleAddSubmit}>
            <div className="fld">
              <label htmlFor="ev-title">{tr.title}</label>
              <input
                id="ev-title"
                type="text"
                className="fi"
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
              />
            </div>
            <div className="c2" style={{ gap: 10 }}>
              <div className="fld">
                <label htmlFor="ev-date">{tr.date}</label>
                <input
                  id="ev-date"
                  type="date"
                  className="fi"
                  required
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                />
              </div>
              <div className="fld">
                <label htmlFor="ev-time">{tr.time}</label>
                <input
                  id="ev-time"
                  type="time"
                  className="fi"
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                />
              </div>
            </div>
            <div className="fld">
              <label htmlFor="ev-cat">{tr.category}</label>
              <select
                id="ev-cat"
                className="fi"
                style={{ width: '100%' }}
                value={evCat}
                onChange={(e) => setEvCat(e.target.value as CategoryId)}
              >
                {(['work', 'fitness', 'self', 'home', 'personal'] as CategoryId[]).map((cid) => (
                  <option key={cid} value={cid}>
                    {data.settings.cats[cid].name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn p" style={{ width: '100%', marginTop: 18 }}>
              {tr.addEvent}
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-hd">
            <h2>{tr.eventsThisMonth}</h2>
            <span className="muted num">{monthEvents.length}</span>
          </div>
          <div className="list">
            {monthEvents.length === 0 ? (
              <div className="muted" style={{ fontSize: 13.5, padding: '8px 0' }}>
                {tr.noUpcoming}
              </div>
            ) : (
              monthEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  className="li"
                  style={{ width: '100%', textAlign: 'left' }}
                  onClick={() => onEditEvent(ev)}
                >
                  <i
                    className="cat-dot"
                    style={{ background: data.settings.cats[ev.cat]?.color ?? 'var(--personal)' }}
                  />
                  <span className="tx">{ev.title}</span>
                  <span className="tm">
                    {formatShortDayDate(ev.date, lang)}
                    {ev.time ? `, ${formatTime12(ev.time)}` : ''}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
