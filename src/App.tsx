import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BlockKind,
  CategoryId,
  CurrencyCode,
  ExpenseCategory,
  GroceryCategory,
  LangCode,
  PlannerData,
  RouteId,
  WeekdayKey,
} from './types/planner';
import { buildDefaultScheduleForDate, getDaySnapshot } from './utils/calculations';
import {
  addDays,
  formatMinutesSeconds,
  getInitialSelectedDate,
  getKolkataTodayKey,
  getWeekdayKey,
  isPhase2Date,
} from './utils/dates';
import {
  buildExportPayload,
  loadStoredPlanner,
  parseAndValidateBackup,
  saveStoredPlanner,
} from './utils/storage';
import { runAssistantCommand } from './utils/assistant';
import {
  createBlankPlanner,
  createSeed2027Planner,
  PHASE2_TEMPLATES_BY_WEEKDAY,
} from './data/seed2027';
import { Header } from './components/Header';
import { TodayView } from './components/views/TodayView';
import { WorkView } from './components/views/WorkView';
import { CalendarView } from './components/views/CalendarView';
import { GroceriesView } from './components/views/GroceriesView';
import { SelfCareView } from './components/views/SelfCareView';
import { FitnessView } from './components/views/FitnessView';
import { NotebookView } from './components/views/NotebookView';
import { MoneyView } from './components/views/MoneyView';
import { GoalsView } from './components/views/GoalsView';
import { VisionBoardView } from './components/views/VisionBoardView';
import { AssistantView } from './components/views/AssistantView';
import { ActiveModal, PlannerModals } from './components/modals/PlannerModals';

const VALID_ROUTES: RouteId[] = [
  'today',
  'work',
  'calendar',
  'groceries',
  'self',
  'fitness',
  'notes',
  'money',
  'goals',
  'vision',
  'assistant',
];

function parseHashRoute(): RouteId {
  const hash = window.location.hash.replace(/^#/, '') as RouteId;
  return VALID_ROUTES.includes(hash) ? hash : 'today';
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const App: React.FC = () => {
  const [data, setData] = useState<PlannerData>(() => loadStoredPlanner());
  const [route, setRoute] = useState<RouteId>(() => parseHashRoute());
  const [selectedDate, setSelectedDate] = useState<string>(() => getInitialSelectedDate());
  const [modal, setModal] = useState<ActiveModal>(null);
  const [savedFlash, setSavedFlash] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastOn, setToastOn] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastOn(false), 3200);
  }, []);

  const commit = useCallback((updater: (prev: PlannerData) => PlannerData) => {
    setData((prev) => {
      const next = updater(prev);
      saveStoredPlanner(next);
      return next;
    });
    setSavedFlash(true);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setSavedFlash(false), 900);
  }, []);

  // Hash routing sync
  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: RouteId) => {
    window.location.hash = nextRoute;
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Apply theme and customizable category colors to CSS variables
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', data.settings.theme === 'dark' ? '#1D1A18' : '#FAF7F2');
    }
    for (const cid of ['work', 'fitness', 'self', 'home', 'personal'] as CategoryId[]) {
      root.style.setProperty(`--${cid}`, data.settings.cats[cid].color);
    }
  }, [data.settings.theme, data.settings.cats]);

  // Focus timer ticking
  useEffect(() => {
    if (data.timer.st !== 'run') {
      document.title = "Shayan's Personal Command Centre 2027";
      return;
    }

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((data.timer.end - Date.now()) / 1000));
      if (remaining > 0) {
        document.title = `${formatMinutesSeconds(remaining)} · Focus`;
        setData((prev) => ({
          ...prev,
          timer: { ...prev.timer, left: remaining },
        }));
      } else {
        document.title = "Shayan's Personal Command Centre 2027";
        const todayKey = getKolkataTodayKey();
        commit((prev) => {
          const snap = getDaySnapshot(prev, todayKey);
          return {
            ...prev,
            days: {
              ...prev.days,
              [todayKey]: { ...snap, pomo: snap.pomo + 1 },
            },
            timer: {
              ...prev.timer,
              left: 0,
              end: 0,
              st: 'idle',
            },
          };
        });
        showToast('Focus session logged.');
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [data.timer.st, data.timer.end, commit, showToast]);

  // Export & Import JSON
  const handleExportJson = () => {
    const json = buildExportPayload(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `life-planner-${getKolkataTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported. Keep it somewhere safe.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = parseAndValidateBackup(text);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      setModal({
        type: 'confirmImport',
        imported: res.data,
        summary: res.summary,
      });
    };
    reader.readAsText(file);
  };

  // Mutators
  const updateDay = (dateKey: string, fn: (snap: ReturnType<typeof getDaySnapshot>) => ReturnType<typeof getDaySnapshot>) => {
    commit((prev) => {
      const snap = getDaySnapshot(prev, dateKey);
      return {
        ...prev,
        days: { ...prev.days, [dateKey]: fn(snap) },
      };
    });
  };

  const handleJumpToday = () => {
    const todayKey = getKolkataTodayKey();
    setSelectedDate(todayKey);
  };

  const handleToggleTask = (taskId: string) => {
    commit((prev) => ({
      ...prev,
      tasks: prev.tasks.map((tk) => (tk.id === taskId ? { ...tk, done: !tk.done } : tk)),
    }));
  };

  const handleAddTask = (title: string, cat: CategoryId, time: string, date: string, project = '') => {
    commit((prev) => ({
      ...prev,
      tasks: [
        {
          id: uid('t'),
          title,
          date,
          time,
          cat,
          project,
          pri: 2,
          done: false,
          top: false,
        },
        ...prev.tasks,
      ],
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    commit((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((tk) => tk.id !== taskId),
    }));
  };

  const handleToggleWorkout = (workoutId: string) => {
    commit((prev) => ({
      ...prev,
      workouts: prev.workouts.map((w) => (w.id === workoutId ? { ...w, done: !w.done } : w)),
    }));
  };

  const handleSendAssistant = (text: string) => {
    commit((prev) => {
      const userMsg = { id: uid('cu'), who: 'u' as const, text };
      const res = runAssistantCommand(text, prev, selectedDate);
      const botMsg = { id: uid('ca'), who: 'a' as const, text: res.reply };
      if (res.navigateTo) {
        window.setTimeout(() => navigate(res.navigateTo!), 450);
      }
      return {
        ...res.nextData,
        chat: [...res.nextData.chat, userMsg, botMsg],
      };
    });
  };

  return (
    <div>
      <Header
        data={data}
        route={route}
        savedFlash={savedFlash}
        onNavigate={navigate}
        onOpenSettings={() => setModal({ type: 'settings' })}
        onChangeLang={(lang: LangCode) =>
          commit((prev) => ({ ...prev, settings: { ...prev.settings, lang } }))
        }
        onToggleTheme={() =>
          commit((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
            },
          }))
        }
        onStartOwn={() => setModal({ type: 'confirmBlank' })}
      />

      <main className="wrap">
        {route === 'today' && (
          <TodayView
            data={data}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onJumpToday={handleJumpToday}
            onNavigate={navigate}
            onUpdateDayLabel={(dk, label) => updateDay(dk, (s) => ({ ...s, label }))}
            onToggleBlock={(dk, blockId) =>
              updateDay(dk, (s) => ({
                ...s,
                sched: s.sched.map((b) => (b.id === blockId ? { ...b, done: !b.done } : b)),
              }))
            }
            onUseTemplateForNewDays={(dk) => {
              const snap = getDaySnapshot(data, dk);
              const blocks = snap.sched.map((b) => ({
                time: b.time,
                ...(b.endTime ? { endTime: b.endTime } : {}),
                title: b.title,
                ...(b.kind ? { kind: b.kind } : {}),
              }));
              if (isPhase2Date(dk)) {
                const wk: WeekdayKey = getWeekdayKey(dk);
                commit((prev) => ({
                  ...prev,
                  templatePhase2ByWeekday: {
                    ...(prev.templatePhase2ByWeekday ?? PHASE2_TEMPLATES_BY_WEEKDAY),
                    [wk]: blocks,
                  },
                  templatePhase2: blocks,
                }));
                showToast(`Saved as Phase 2 ${wk} default schedule.`);
              } else {
                commit((prev) => ({
                  ...prev,
                  template: blocks,
                }));
                showToast('Saved as Phase 1 (Jan 1–18) default schedule.');
              }
            }}
            onApplyLatestRoutine={(dk: string) => {
              commit((prev) => {
                const snap = getDaySnapshot(prev, dk);
                const nextDay = {
                  ...snap,
                  sched: buildDefaultScheduleForDate(prev, dk),
                };
                delete nextDay.legacyCustom;
                return {
                  ...prev,
                  days: {
                    ...prev.days,
                    [dk]: nextDay,
                  },
                };
              });
              showToast('Updated day to latest routine.');
            }}
            onSetWater={(dk, water) => updateDay(dk, (s) => ({ ...s, water }))}
            onSetWaterGoal={(dk, wg) => updateDay(dk, (s) => ({ ...s, wg }))}
            onToggleSupp={(dk, suppId) =>
              updateDay(dk, (s) => ({
                ...s,
                supps: { ...s.supps, [suppId]: !s.supps[suppId] },
              }))
            }
            onSetMood={(dk, mood) => updateDay(dk, (s) => ({ ...s, mood }))}
            onSetEnergy={(dk, energy) => updateDay(dk, (s) => ({ ...s, energy }))}
            onToggleTask={handleToggleTask}
            onAddTask={(title, cat, time, date) => handleAddTask(title, cat, time, date)}
            onDeleteTask={handleDeleteTask}
            onToggleWorkout={handleToggleWorkout}
            onToggleRoutineStep={(dk, stepId) =>
              updateDay(dk, (s) => ({
                ...s,
                rt: { ...s.rt, [stepId]: !s.rt[stepId] },
              }))
            }
            onToggleHabitDay={(habitId, dk) =>
              commit((prev) => {
                const cur = prev.habitLog[habitId] ?? {};
                return {
                  ...prev,
                  habitLog: {
                    ...prev.habitLog,
                    [habitId]: { ...cur, [dk]: !cur[dk] },
                  },
                };
              })
            }
            modals={{
              openAddBlock: () => setModal({ type: 'block' }),
              openEditBlock: (block) => setModal({ type: 'block', block }),
              openAddHabit: () => setModal({ type: 'habit' }),
              openEditHabit: (habit) => setModal({ type: 'habit', habit }),
              openEditTask: (task) => setModal({ type: 'task', task }),
              openEditEvent: (eventId) => {
                const ev = data.events.find((x) => x.id === eventId);
                if (ev) setModal({ type: 'event', event: ev });
              },
            }}
          />
        )}

        {route === 'work' && (
          <WorkView
            data={data}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onJumpToday={handleJumpToday}
            onToggleTask={handleToggleTask}
            onToggleTop3={(taskId) =>
              commit((prev) => {
                const target = prev.tasks.find((t) => t.id === taskId);
                if (!target) return prev;
                if (!target.top) {
                  const dateForTop = target.date || selectedDate;
                  const countOnDay = prev.tasks.filter(
                    (t) => t.date === dateForTop && t.cat === 'work' && t.top
                  ).length;
                  if (countOnDay >= 3) {
                    showToast('Top 3 already has three tasks for that day.');
                    return prev;
                  }
                  return {
                    ...prev,
                    tasks: prev.tasks.map((t) =>
                      t.id === taskId ? { ...t, top: true, date: dateForTop } : t
                    ),
                  };
                }
                return {
                  ...prev,
                  tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, top: false } : t)),
                };
              })
            }
            onCyclePriority={(taskId) =>
              commit((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === taskId
                    ? { ...t, pri: t.pri === 3 ? 1 : ((t.pri + 1) as 1 | 2 | 3) }
                    : t
                ),
              }))
            }
            onAddProject={(name) =>
              commit((prev) => ({
                ...prev,
                projects: [...prev.projects, { id: uid('p'), name }],
              }))
            }
            onAddTaskToProject={(title, projectId, date) =>
              handleAddTask(title, 'work', '', date, projectId)
            }
            onEditTask={(task) => setModal({ type: 'task', task })}
            onEditProject={(project) => setModal({ type: 'project', project })}
            onSelectTimerMins={(mins) =>
              commit((prev) => ({
                ...prev,
                timer: { mins, left: mins * 60, end: 0, st: 'idle' },
              }))
            }
            onToggleTimer={() =>
              commit((prev) => {
                if (prev.timer.st === 'run') {
                  return {
                    ...prev,
                    timer: { ...prev.timer, st: 'pause', end: 0 },
                  };
                }
                const secs = prev.timer.left > 0 ? prev.timer.left : prev.timer.mins * 60;
                return {
                  ...prev,
                  timer: {
                    ...prev.timer,
                    left: secs,
                    end: Date.now() + secs * 1000,
                    st: 'run',
                  },
                };
              })
            }
            onResetTimer={() =>
              commit((prev) => ({
                ...prev,
                timer: {
                  ...prev.timer,
                  left: prev.timer.mins * 60,
                  end: 0,
                  st: 'idle',
                },
              }))
            }
          />
        )}

        {route === 'calendar' && (
          <CalendarView
            data={data}
            selectedDate={selectedDate}
            onOpenDayInToday={(dk) => {
              setSelectedDate(dk);
              navigate('today');
            }}
            onAddEvent={(title, date, time, cat) =>
              commit((prev) => ({
                ...prev,
                events: [...prev.events, { id: uid('ev'), title, date, time, cat }],
              }))
            }
            onEditEvent={(event) => setModal({ type: 'event', event })}
          />
        )}

        {route === 'groceries' && (
          <GroceriesView
            data={data}
            selectedDate={selectedDate}
            onAddGrocery={(name, qty, cat: GroceryCategory) =>
              commit((prev) => ({
                ...prev,
                groceries: [
                  ...prev.groceries,
                  { id: uid('g'), name, qty, cat, done: false },
                ],
              }))
            }
            onToggleGrocery={(id) =>
              commit((prev) => ({
                ...prev,
                groceries: prev.groceries.map((g) => (g.id === id ? { ...g, done: !g.done } : g)),
              }))
            }
            onUpdateGroceryQty={(id, qty) =>
              commit((prev) => ({
                ...prev,
                groceries: prev.groceries.map((g) => (g.id === id ? { ...g, qty } : g)),
              }))
            }
            onClearCheckedGroceries={() =>
              commit((prev) => ({
                ...prev,
                groceries: prev.groceries.filter((g) => !g.done),
              }))
            }
            onUpdateMeal={(weekMon, key, value) =>
              commit((prev) => ({
                ...prev,
                meals: {
                  ...prev.meals,
                  [weekMon]: { ...(prev.meals[weekMon] ?? {}), [key]: value },
                },
              }))
            }
          />
        )}

        {route === 'self' && (
          <SelfCareView
            data={data}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onJumpToday={handleJumpToday}
            onToggleRoutineStep={(dk, stepId) =>
              updateDay(dk, (s) => ({
                ...s,
                rt: { ...s.rt, [stepId]: !s.rt[stepId] },
              }))
            }
            onAddRoutineStep={(kind, name, time, from) =>
              commit((prev) => ({
                ...prev,
                routines: {
                  ...prev.routines,
                  [kind]: [
                    ...prev.routines[kind],
                    { id: uid(kind === 'morning' ? 'm' : 'e'), name, time, from, until: '' },
                  ],
                },
              }))
            }
            onEditRoutineStep={(kind, step) => setModal({ type: 'step', kind, step })}
            onToggleSupp={(dk, suppId) =>
              updateDay(dk, (s) => ({
                ...s,
                supps: { ...s.supps, [suppId]: !s.supps[suppId] },
              }))
            }
            onAddSuppModal={() => setModal({ type: 'supp' })}
            onEditSuppModal={(supp) => setModal({ type: 'supp', supp })}
            onSetMood={(dk, mood) => updateDay(dk, (s) => ({ ...s, mood }))}
            onSetEnergy={(dk, energy) => updateDay(dk, (s) => ({ ...s, energy }))}
          />
        )}

        {route === 'fitness' && (
          <FitnessView
            data={data}
            selectedDate={selectedDate}
            onToggleWorkout={handleToggleWorkout}
            onAddWorkout={(date, type, mins) =>
              commit((prev) => ({
                ...prev,
                workouts: [
                  ...prev.workouts,
                  { id: uid('w'), date, type, mins, time: '18:00', done: false },
                ],
              }))
            }
            onEditWorkout={(workout) => setModal({ type: 'workout', workout })}
          />
        )}

        {route === 'notes' && (
          <NotebookView
            data={data}
            onAddNote={() => {
              const id = uid('n');
              commit((prev) => ({
                ...prev,
                notes: [{ id, title: '', body: '', at: Date.now() }, ...prev.notes],
              }));
              return id;
            }}
            onUpdateNote={(id, patch) =>
              commit((prev) => ({
                ...prev,
                notes: prev.notes.map((n) =>
                  n.id === id ? { ...n, ...patch, at: Date.now() } : n
                ),
              }))
            }
            onDeleteNote={(id) =>
              commit((prev) => ({
                ...prev,
                notes: prev.notes.filter((n) => n.id !== id),
              }))
            }
          />
        )}

        {route === 'money' && (
          <MoneyView
            data={data}
            selectedDate={selectedDate}
            onChangeCurrency={(currency: CurrencyCode) =>
              commit((prev) => ({ ...prev, settings: { ...prev.settings, currency } }))
            }
            onOpenBudgetModal={(monthKey) => setModal({ type: 'budget', monthKey })}
            onAddExpense={(name, amount, cat: ExpenseCategory, date) =>
              commit((prev) => ({
                ...prev,
                money: {
                  ...prev.money,
                  expenses: [{ id: uid('x'), name, amount, cat, date }, ...prev.money.expenses],
                },
              }))
            }
            onEditExpense={(expense) => setModal({ type: 'expense', expense })}
            onAddBillModal={() => setModal({ type: 'bill' })}
            onEditBillModal={(bill) => setModal({ type: 'bill', bill })}
            onToggleBillPaid={(billId, monthKey) =>
              commit((prev) => ({
                ...prev,
                money: {
                  ...prev.money,
                  bills: prev.money.bills.map((b) =>
                    b.id === billId
                      ? { ...b, paid: { ...b.paid, [monthKey]: !b.paid[monthKey] } }
                      : b
                  ),
                },
              }))
            }
          />
        )}

        {route === 'goals' && (
          <GoalsView
            data={data}
            onNewGoalModal={() => setModal({ type: 'goal' })}
            onEditGoalModal={(goal) => setModal({ type: 'goal', goal })}
            onUpdateGoalProgress={(goalId, pct) =>
              commit((prev) => ({
                ...prev,
                goals: prev.goals.map((g) => (g.id === goalId ? { ...g, p: pct } : g)),
              }))
            }
            onToggleMilestone={(goalId, msId) =>
              commit((prev) => ({
                ...prev,
                goals: prev.goals.map((g) => {
                  if (g.id !== goalId) return g;
                  const nextMs = g.ms.map((m) => (m.id === msId ? { ...m, done: !m.done } : m));
                  const doneCount = nextMs.filter((m) => m.done).length;
                  const nextPct = nextMs.length > 0 ? Math.round((doneCount / nextMs.length) * 100) : g.p;
                  return { ...g, ms: nextMs, p: nextPct };
                }),
              }))
            }
            onAddMilestone={(goalId, title) =>
              commit((prev) => ({
                ...prev,
                goals: prev.goals.map((g) => {
                  if (g.id !== goalId) return g;
                  const nextMs = [...g.ms, { id: uid('ms'), t: title, done: false }];
                  const doneCount = nextMs.filter((m) => m.done).length;
                  const nextPct = Math.round((doneCount / nextMs.length) * 100);
                  return { ...g, ms: nextMs, p: nextPct };
                }),
              }))
            }
          />
        )}

        {route === 'vision' && (
          <VisionBoardView
            data={data}
            onAddAffirmationModal={() => setModal({ type: 'vision', mode: 'txt' })}
            onAddImageModal={() => setModal({ type: 'vision', mode: 'img' })}
            onEditVisionCard={(card) =>
              setModal({ type: 'vision', card, mode: card.type === 'txt' ? 'txt' : 'img' })
            }
          />
        )}

        {route === 'assistant' && (
          <AssistantView data={data} onSendMessage={handleSendAssistant} />
        )}
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        style={{ display: 'none' }}
        onChange={handleImportFile}
      />

      <PlannerModals
        modal={modal}
        data={data}
        selectedDate={selectedDate}
        onClose={() => setModal(null)}
        onSaveSettings={(name, cats) =>
          commit((prev) => ({
            ...prev,
            settings: { ...prev.settings, name, cats },
          }))
        }
        onExportJson={handleExportJson}
        onTriggerImport={() => fileInputRef.current?.click()}
        onOpenInstall={() => setModal({ type: 'install' })}
        onRequestReset2027={() => setModal({ type: 'confirmReset2027' })}
        onRequestBlank={() => setModal({ type: 'confirmBlank' })}
        onConfirmReset2027={() => {
          commit(() => createSeed2027Planner());
          setSelectedDate(getInitialSelectedDate());
          showToast('Restored Shayan’s 2027 baseline plan.');
        }}
        onConfirmBlank={() => {
          commit(() => createBlankPlanner());
          showToast('Started a blank planner.');
        }}
        onConfirmImport={(imported) => {
          commit(() => imported);
          showToast('Backup imported.');
        }}
        onSaveBlock={(
          title: string,
          time: string,
          endTime: string,
          kind: BlockKind,
          existingId?: string
        ) =>
          updateDay(selectedDate, (snap) => {
            const trimmedEnd = endTime.trim();
            const nextSched = existingId
              ? snap.sched.map((b) => {
                  if (b.id !== existingId) return b;
                  const updated = { ...b, title, time, kind };
                  if (trimmedEnd) {
                    updated.endTime = trimmedEnd;
                  } else {
                    delete updated.endTime;
                  }
                  return updated;
                })
              : [
                  ...snap.sched,
                  {
                    id: uid('b'),
                    title,
                    time,
                    ...(trimmedEnd ? { endTime: trimmedEnd } : {}),
                    kind,
                    done: false,
                  },
                ];
            nextSched.sort((a, b) => a.time.localeCompare(b.time));
            return { ...snap, sched: nextSched };
          })
        }
        onDeleteBlock={(id) =>
          updateDay(selectedDate, (snap) => ({
            ...snap,
            sched: snap.sched.filter((b) => b.id !== id),
          }))
        }
        onSaveHabit={(name, cat, existingId) =>
          commit((prev) => ({
            ...prev,
            habits: existingId
              ? prev.habits.map((h) => (h.id === existingId ? { ...h, name, cat } : h))
              : [...prev.habits, { id: uid('h'), name, cat }],
          }))
        }
        onDeleteHabit={(id) =>
          commit((prev) => ({
            ...prev,
            habits: prev.habits.filter((h) => h.id !== id),
          }))
        }
        onSaveTask={(task) =>
          commit((prev) => ({
            ...prev,
            tasks: prev.tasks.map((tk) => (tk.id === task.id ? task : tk)),
          }))
        }
        onDeleteTask={handleDeleteTask}
        onSaveProject={(id, name) =>
          commit((prev) => ({
            ...prev,
            projects: prev.projects.map((p) => (p.id === id ? { ...p, name } : p)),
          }))
        }
        onDeleteProject={(id) =>
          commit((prev) => ({
            ...prev,
            projects: prev.projects.filter((p) => p.id !== id),
            tasks: prev.tasks.map((tk) => (tk.project === id ? { ...tk, project: '' } : tk)),
          }))
        }
        onSaveEvent={(ev) =>
          commit((prev) => ({
            ...prev,
            events: prev.events.map((e) => (e.id === ev.id ? ev : e)),
          }))
        }
        onDeleteEvent={(id) =>
          commit((prev) => ({
            ...prev,
            events: prev.events.filter((e) => e.id !== id),
          }))
        }
        onSaveStep={(kind, id, name, time) =>
          commit((prev) => ({
            ...prev,
            routines: {
              ...prev.routines,
              [kind]: prev.routines[kind].map((s) =>
                s.id === id ? { ...s, name, time } : s
              ),
            },
          }))
        }
        onDeleteStep={(kind, id) =>
          commit((prev) => ({
            ...prev,
            routines: {
              ...prev.routines,
              [kind]: prev.routines[kind]
                .map((s) => {
                  if (s.id !== id) return s;
                  if (s.from >= selectedDate) return null;
                  return { ...s, until: addDays(selectedDate, -1) };
                })
                .filter((x): x is NonNullable<typeof x> => x !== null),
            },
          }))
        }
        onSaveSupp={({ id, name, dose, time }) =>
          commit((prev) => ({
            ...prev,
            supps: id
              ? prev.supps.map((s) => (s.id === id ? { ...s, name, dose, time } : s))
              : [
                  ...prev.supps,
                  { id: uid('s'), name, dose, time, from: selectedDate, until: '' },
                ],
          }))
        }
        onDeleteSupp={(id) =>
          commit((prev) => ({
            ...prev,
            supps: prev.supps
              .map((s) => {
                if (s.id !== id) return s;
                if (s.from >= selectedDate) return null;
                return { ...s, until: addDays(selectedDate, -1) };
              })
              .filter((x): x is NonNullable<typeof x> => x !== null),
          }))
        }
        onSaveWorkout={(wk) =>
          commit((prev) => ({
            ...prev,
            workouts: prev.workouts.map((w) => (w.id === wk.id ? wk : w)),
          }))
        }
        onDeleteWorkout={(id) =>
          commit((prev) => ({
            ...prev,
            workouts: prev.workouts.filter((w) => w.id !== id),
          }))
        }
        onSaveBudget={(income, budget, scope, monthKey) =>
          commit((prev) => {
            if (scope === 'one') {
              return {
                ...prev,
                money: {
                  ...prev.money,
                  byMonth: { ...prev.money.byMonth, [monthKey]: { income, budget } },
                },
              };
            }
            return {
              ...prev,
              money: {
                ...prev.money,
                income,
                budget,
              },
            };
          })
        }
        onSaveExpense={(exp) =>
          commit((prev) => ({
            ...prev,
            money: {
              ...prev.money,
              expenses: prev.money.expenses.map((x) => (x.id === exp.id ? exp : x)),
            },
          }))
        }
        onDeleteExpense={(id) =>
          commit((prev) => ({
            ...prev,
            money: {
              ...prev.money,
              expenses: prev.money.expenses.filter((x) => x.id !== id),
            },
          }))
        }
        onSaveBill={({ id, name, amount, day }) =>
          commit((prev) => ({
            ...prev,
            money: {
              ...prev.money,
              bills: id
                ? prev.money.bills.map((b) =>
                    b.id === id ? { ...b, name, amount, day } : b
                  )
                : [...prev.money.bills, { id: uid('l'), name, amount, day, paid: {} }],
            },
          }))
        }
        onDeleteBill={(id) =>
          commit((prev) => ({
            ...prev,
            money: {
              ...prev.money,
              bills: prev.money.bills.filter((b) => b.id !== id),
            },
          }))
        }
        onSaveGoal={({ id, title, date, cat }) =>
          commit((prev) => ({
            ...prev,
            goals: id
              ? prev.goals.map((g) => (g.id === id ? { ...g, title, date, cat } : g))
              : [...prev.goals, { id: uid('g'), title, date, cat, p: 0, ms: [] }],
          }))
        }
        onDeleteGoal={(id) =>
          commit((prev) => ({
            ...prev,
            goals: prev.goals.filter((g) => g.id !== id),
          }))
        }
        onSaveVision={(card) =>
          commit((prev) => ({
            ...prev,
            vision: card.id
              ? prev.vision.map((v) =>
                  v.id === card.id ? { ...v, ...card, id: v.id } : v
                )
              : [...prev.vision, { ...card, id: uid('z') }],
          }))
        }
        onDeleteVision={(id) =>
          commit((prev) => ({
            ...prev,
            vision: prev.vision.filter((v) => v.id !== id),
          }))
        }
      />

      <div id="toast" className={`toast${toastOn ? ' on' : ''}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </div>
  );
};

export default App;
