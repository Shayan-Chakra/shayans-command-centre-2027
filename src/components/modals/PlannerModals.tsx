import React, { useEffect, useRef, useState } from 'react';
import {
  BillItem,
  BlockKind,
  CalendarEvent,
  CategoryId,
  ExpenseCategory,
  ExpenseItem,
  GoalItem,
  HabitItem,
  PlannerData,
  PlannerProject,
  PlannerTask,
  RoutineStep,
  ScheduleBlock,
  SupplementItem,
  VisionItem,
  VisionSize,
} from '../../types/planner';
import { addDays, formatMonthYear } from '../../utils/dates';
import { t } from '../../utils/i18n';
import { WorkoutItem } from '../../types/planner';

export type ActiveModal =
  | { type: 'settings' }
  | { type: 'install' }
  | { type: 'block'; block?: ScheduleBlock }
  | { type: 'habit'; habit?: HabitItem }
  | { type: 'task'; task: PlannerTask }
  | { type: 'project'; project: PlannerProject }
  | { type: 'event'; event: CalendarEvent }
  | { type: 'step'; kind: 'morning' | 'evening'; step: RoutineStep }
  | { type: 'supp'; supp?: SupplementItem }
  | { type: 'workout'; workout: WorkoutItem }
  | { type: 'budget'; monthKey: string }
  | { type: 'expense'; expense: ExpenseItem }
  | { type: 'bill'; bill?: BillItem }
  | { type: 'goal'; goal?: GoalItem }
  | { type: 'vision'; card?: VisionItem; mode: 'txt' | 'img' }
  | { type: 'confirmReset2027' }
  | { type: 'confirmBlank' }
  | {
      type: 'confirmImport';
      imported: PlannerData;
      summary: { tasks: number; notes: number; events: number };
    }
  | null;

interface PlannerModalsProps {
  modal: ActiveModal;
  data: PlannerData;
  selectedDate: string;
  onClose: () => void;
  onSaveSettings: (name: string, cats: PlannerData['settings']['cats']) => void;
  onExportJson: () => void;
  onTriggerImport: () => void;
  onOpenInstall: () => void;
  onRequestReset2027: () => void;
  onRequestBlank: () => void;
  onConfirmReset2027: () => void;
  onConfirmBlank: () => void;
  onConfirmImport: (imported: PlannerData) => void;
  onSaveBlock: (
    title: string,
    time: string,
    endTime: string,
    kind: BlockKind,
    existingId?: string
  ) => void;
  onDeleteBlock: (id: string) => void;
  onSaveHabit: (name: string, cat: CategoryId, existingId?: string) => void;
  onDeleteHabit: (id: string) => void;
  onSaveTask: (task: PlannerTask) => void;
  onDeleteTask: (id: string) => void;
  onSaveProject: (id: string, name: string) => void;
  onDeleteProject: (id: string) => void;
  onSaveEvent: (ev: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onSaveStep: (kind: 'morning' | 'evening', id: string, name: string, time: string) => void;
  onDeleteStep: (kind: 'morning' | 'evening', id: string) => void;
  onSaveSupp: (supp: { id?: string; name: string; dose: string; time: string }) => void;
  onDeleteSupp: (id: string) => void;
  onSaveWorkout: (wk: WorkoutItem) => void;
  onDeleteWorkout: (id: string) => void;
  onSaveBudget: (income: number, budget: number, scope: 'all' | 'one', monthKey: string) => void;
  onSaveExpense: (exp: ExpenseItem) => void;
  onDeleteExpense: (id: string) => void;
  onSaveBill: (bill: { id?: string; name: string; amount: number; day: number }) => void;
  onDeleteBill: (id: string) => void;
  onSaveGoal: (goal: { id?: string; title: string; date: string; cat: CategoryId }) => void;
  onDeleteGoal: (id: string) => void;
  onSaveVision: (card: Omit<VisionItem, 'id'> & { id?: string }) => void;
  onDeleteVision: (id: string) => void;
}

const CAT_IDS: CategoryId[] = ['work', 'fitness', 'self', 'home', 'personal'];
const BLOCK_KINDS: { value: BlockKind; label: string }[] = [
  { value: 'college', label: 'College' },
  { value: 'study', label: 'Study' },
  { value: 'fitness', label: 'Fitness' },
  { value: 'rest', label: 'Rest' },
  { value: 'meal', label: 'Meal' },
  { value: 'travel', label: 'Travel' },
  { value: 'career', label: 'Career' },
  { value: 'personal', label: 'Personal' },
  { value: 'sleep', label: 'Sleep' },
  { value: 'break', label: 'Break' },
];
const EXP_CATS: ExpenseCategory[] = ['Food', 'Transport', 'Shopping', 'Home', 'Health', 'Fun', 'Other'];
const GRAD_NAMES = ['Sea', 'Sage', 'Coral', 'Honey', 'Peach', 'Rose'];

export const PlannerModals: React.FC<PlannerModalsProps> = ({
  modal,
  data,
  selectedDate,
  onClose,
  onSaveSettings,
  onExportJson,
  onTriggerImport,
  onOpenInstall,
  onRequestReset2027,
  onRequestBlank,
  onConfirmReset2027,
  onConfirmBlank,
  onConfirmImport,
  onSaveBlock,
  onDeleteBlock,
  onSaveHabit,
  onDeleteHabit,
  onSaveTask,
  onDeleteTask,
  onSaveProject,
  onDeleteProject,
  onSaveEvent,
  onDeleteEvent,
  onSaveStep,
  onDeleteStep,
  onSaveSupp,
  onDeleteSupp,
  onSaveWorkout,
  onDeleteWorkout,
  onSaveBudget,
  onSaveExpense,
  onDeleteExpense,
  onSaveBill,
  onDeleteBill,
  onSaveGoal,
  onDeleteGoal,
  onSaveVision,
  onDeleteVision,
}) => {
  const dlgRef = useRef<HTMLDialogElement>(null);
  const tr = t(data.settings.lang);

  // Local form state hydrated whenever modal opens
  const [name, setName] = useState('');
  const [cats, setCats] = useState(data.settings.cats);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [blockKind, setBlockKind] = useState<BlockKind>('personal');
  const [cat, setCat] = useState<CategoryId>('personal');
  const [project, setProject] = useState('');
  const [pri, setPri] = useState<1 | 2 | 3>(2);
  const [dose, setDose] = useState('');
  const [mins, setMins] = useState('30');
  const [amount, setAmount] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>('Food');
  const [billDay, setBillDay] = useState('1');
  const [incomeVal, setIncomeVal] = useState('0');
  const [budgetVal, setBudgetVal] = useState('0');
  const [budgetScope, setBudgetScope] = useState<'all' | 'one'>('all');

  const [vText, setVText] = useState('');
  const [vUrl, setVUrl] = useState('');
  const [vEmoji, setVEmoji] = useState('✨');
  const [vGrad, setVGrad] = useState(2);
  const [vSize, setVSize] = useState<VisionSize>('normal');

  useEffect(() => {
    const el = dlgRef.current;
    if (!el) return;
    if (modal) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [modal]);

  useEffect(() => {
    if (!modal) return;
    switch (modal.type) {
      case 'settings':
        setName(data.settings.name);
        setCats(JSON.parse(JSON.stringify(data.settings.cats)));
        break;
      case 'block':
        setTitle(modal.block?.title ?? '');
        setTime(modal.block?.time ?? '12:00');
        setEndTime(modal.block?.endTime ?? '');
        setBlockKind(modal.block?.kind ?? 'personal');
        break;
      case 'habit':
        setTitle(modal.habit?.name ?? '');
        setCat(modal.habit?.cat ?? 'personal');
        break;
      case 'task':
        setTitle(modal.task.title);
        setDate(modal.task.date);
        setTime(modal.task.time);
        setCat(modal.task.cat);
        setProject(modal.task.project);
        setPri(modal.task.pri);
        break;
      case 'project':
        setTitle(modal.project.name);
        break;
      case 'event':
        setTitle(modal.event.title);
        setDate(modal.event.date);
        setTime(modal.event.time);
        setCat(modal.event.cat);
        break;
      case 'step':
        setTitle(modal.step.name);
        setTime(modal.step.time);
        break;
      case 'supp':
        setTitle(modal.supp?.name ?? '');
        setDose(modal.supp?.dose ?? '');
        setTime(modal.supp?.time ?? '09:00');
        break;
      case 'workout':
        setTitle(modal.workout.type);
        setDate(modal.workout.date);
        setTime(modal.workout.time);
        setMins(String(modal.workout.mins));
        break;
      case 'budget': {
        const ov = data.money.byMonth[modal.monthKey];
        setIncomeVal(String(ov ? ov.income : data.money.income));
        setBudgetVal(String(ov ? ov.budget : data.money.budget));
        setBudgetScope(ov ? 'one' : 'all');
        break;
      }
      case 'expense':
        setTitle(modal.expense.name);
        setAmount(String(modal.expense.amount));
        setExpCat(modal.expense.cat);
        setDate(modal.expense.date);
        break;
      case 'bill':
        setTitle(modal.bill?.name ?? '');
        setAmount(modal.bill ? String(modal.bill.amount) : '');
        setBillDay(modal.bill ? String(modal.bill.day) : '1');
        break;
      case 'goal':
        setTitle(modal.goal?.title ?? '');
        setDate(modal.goal?.date ?? addDays(selectedDate, 90));
        setCat(modal.goal?.cat ?? 'work');
        break;
      case 'vision':
        if (modal.mode === 'txt') {
          setVText(modal.card?.text ?? '');
          setVSize(modal.card?.size ?? 'normal');
        } else {
          setTitle(modal.card?.cap ?? '');
          setVUrl(modal.card?.url ?? '');
          setVEmoji(modal.card?.emoji ?? '✨');
          setVGrad(modal.card?.g ?? 2);
          setVSize(modal.card?.size ?? 'normal');
        }
        break;
    }
  }, [modal, data, selectedDate]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dlgRef.current) onClose();
  };

  if (!modal) {
    return <dialog ref={dlgRef} />;
  }

  return (
    <dialog ref={dlgRef} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={handleBackdropClick}>
      {modal.type === 'settings' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveSettings(name.trim() || 'Shayan', cats);
            onClose();
          }}
        >
          <h2>{tr.settings}</h2>
          <div className="fld">
            <label htmlFor="set-name">{tr.yourName}</label>
            <input
              id="set-name"
              type="text"
              className="fi"
              maxLength={40}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="lab" style={{ marginTop: 18 }}>
            {tr.categoriesAndColors}
          </div>
          {CAT_IDS.map((cid) => (
            <div key={cid} className="cat-edit-row">
              <input
                type="color"
                className="col-swatch"
                aria-label={`${cid} color`}
                value={cats[cid].color}
                onChange={(e) =>
                  setCats((prev) => ({ ...prev, [cid]: { ...prev[cid], color: e.target.value } }))
                }
              />
              <input
                type="text"
                className="fi"
                maxLength={20}
                aria-label={`${cid} name`}
                value={cats[cid].name}
                onChange={(e) =>
                  setCats((prev) => ({ ...prev, [cid]: { ...prev[cid], name: e.target.value } }))
                }
              />
            </div>
          ))}

          <div className="dlg-foot">
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>

          <div className="lab" style={{ marginTop: 22, marginBottom: 10 }}>
            {tr.yourData}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn sm" onClick={onExportJson}>
              {tr.exportJson}
            </button>
            <button type="button" className="btn sm" onClick={onTriggerImport}>
              {tr.importJson}
            </button>
            <button type="button" className="btn sm" onClick={onOpenInstall}>
              {tr.addToHomeScreen}
            </button>
            <button type="button" className="btn sm" onClick={onRequestReset2027}>
              {tr.resetDemoData}
            </button>
            <button type="button" className="btn sm d" onClick={onRequestBlank}>
              {tr.startBlankPlanner}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'install' && (
        <div>
          <h2>Add it to your Home Screen</h2>
          <ol style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
            <li>On your phone, open this same link in Safari or Chrome.</li>
            <li>
              iPhone: tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.
            </li>
            <li>
              Android: tap <strong>⋮</strong>, then <strong>Add to Home screen</strong>.
            </li>
          </ol>
          <div className="dlg-foot">
            <button type="button" className="btn p" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      )}

      {modal.type === 'block' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSaveBlock(title.trim(), time || '12:00', endTime, blockKind, modal.block?.id);
            onClose();
          }}
        >
          <h2>{modal.block ? 'Edit block' : 'Add block'}</h2>
          <div className="fld">
            <label htmlFor="blk-title">{tr.title}</label>
            <input id="blk-title" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="blk-time">Start time</label>
            <input id="blk-time" type="time" className="fi" required value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="blk-end-time">End time</label>
            <input id="blk-end-time" type="time" className="fi" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="blk-kind">Block kind</label>
            <select
              id="blk-kind"
              className="fi"
              style={{ width: '100%' }}
              value={blockKind}
              onChange={(e) => setBlockKind(e.target.value as BlockKind)}
            >
              {BLOCK_KINDS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="dlg-foot">
            {modal.block && (
              <button
                type="button"
                className="btn d del-left"
                onClick={() => {
                  onDeleteBlock(modal.block!.id);
                  onClose();
                }}
              >
                {tr.deleteBtn}
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'habit' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSaveHabit(title.trim(), cat, modal.habit?.id);
            onClose();
          }}
        >
          <h2>{modal.habit ? 'Edit habit' : 'Add habit'}</h2>
          <div className="fld">
            <label htmlFor="hab-name">Name</label>
            <input id="hab-name" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="hab-cat">{tr.category}</label>
            <select id="hab-cat" className="fi" style={{ width: '100%' }} value={cat} onChange={(e) => setCat(e.target.value as CategoryId)}>
              {CAT_IDS.map((cid) => (
                <option key={cid} value={cid}>
                  {data.settings.cats[cid].name}
                </option>
              ))}
            </select>
          </div>
          <div className="dlg-foot">
            {modal.habit && (
              <button
                type="button"
                className="btn d del-left"
                onClick={() => {
                  onDeleteHabit(modal.habit!.id);
                  onClose();
                }}
              >
                {tr.deleteBtn}
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'task' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSaveTask({
              ...modal.task,
              title: title.trim(),
              date,
              time,
              cat,
              project: cat === 'work' ? project : '',
              pri,
            });
            onClose();
          }}
        >
          <h2>Edit task</h2>
          <div className="fld">
            <label htmlFor="tk-title">{tr.title}</label>
            <input id="tk-title" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="tk-date">{tr.date}</label>
            <input id="tk-date" type="date" className="fi" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="tk-time">{tr.time}</label>
            <input id="tk-time" type="time" className="fi" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="tk-cat">{tr.category}</label>
            <select id="tk-cat" className="fi" style={{ width: '100%' }} value={cat} onChange={(e) => setCat(e.target.value as CategoryId)}>
              {CAT_IDS.map((cid) => (
                <option key={cid} value={cid}>
                  {data.settings.cats[cid].name}
                </option>
              ))}
            </select>
          </div>
          <div className="fld">
            <label htmlFor="tk-proj">Project (work tasks)</label>
            <select id="tk-proj" className="fi" style={{ width: '100%' }} value={project} onChange={(e) => setProject(e.target.value)}>
              <option value="">None</option>
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="fld">
            <label htmlFor="tk-pri">Priority</label>
            <select id="tk-pri" className="fi" style={{ width: '100%' }} value={pri} onChange={(e) => setPri(Number(e.target.value) as 1 | 2 | 3)}>
              <option value={1}>Low</option>
              <option value={2}>Medium</option>
              <option value={3}>High</option>
            </select>
          </div>
          <div className="dlg-foot">
            <button
              type="button"
              className="btn d del-left"
              onClick={() => {
                onDeleteTask(modal.task.id);
                onClose();
              }}
            >
              {tr.deleteBtn}
            </button>
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'project' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSaveProject(modal.project.id, title.trim());
            onClose();
          }}
        >
          <h2>Edit project</h2>
          <div className="fld">
            <label htmlFor="pr-name">Name</label>
            <input id="pr-name" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="dlg-foot">
            <button
              type="button"
              className="btn d del-left"
              onClick={() => {
                onDeleteProject(modal.project.id);
                onClose();
              }}
            >
              {tr.deleteBtn}
            </button>
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'event' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !date) return;
            onSaveEvent({ ...modal.event, title: title.trim(), date, time, cat });
            onClose();
          }}
        >
          <h2>Edit event</h2>
          <div className="fld">
            <label htmlFor="eev-title">{tr.title}</label>
            <input id="eev-title" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="eev-date">{tr.date}</label>
            <input id="eev-date" type="date" className="fi" required value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="eev-time">{tr.time}</label>
            <input id="eev-time" type="time" className="fi" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="eev-cat">{tr.category}</label>
            <select id="eev-cat" className="fi" style={{ width: '100%' }} value={cat} onChange={(e) => setCat(e.target.value as CategoryId)}>
              {CAT_IDS.map((cid) => (
                <option key={cid} value={cid}>
                  {data.settings.cats[cid].name}
                </option>
              ))}
            </select>
          </div>
          <div className="dlg-foot">
            <button
              type="button"
              className="btn d del-left"
              onClick={() => {
                onDeleteEvent(modal.event.id);
                onClose();
              }}
            >
              {tr.deleteBtn}
            </button>
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'step' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSaveStep(modal.kind, modal.step.id, title.trim(), time);
            onClose();
          }}
        >
          <h2>Edit step</h2>
          <div className="fld">
            <label htmlFor="stp-name">Name</label>
            <input id="stp-name" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="stp-time">{tr.time}</label>
            <input id="stp-time" type="time" className="fi" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="dlg-foot">
            <button
              type="button"
              className="btn d del-left"
              onClick={() => {
                onDeleteStep(modal.kind, modal.step.id);
                onClose();
              }}
            >
              {tr.deleteBtn}
            </button>
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'supp' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSaveSupp({ id: modal.supp?.id, name: title.trim(), dose: dose.trim(), time });
            onClose();
          }}
        >
          <h2>{modal.supp ? 'Edit supplement' : 'Add supplement'}</h2>
          <div className="fld">
            <label htmlFor="sp-name">Name</label>
            <input id="sp-name" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="sp-dose">Dose</label>
            <input id="sp-dose" type="text" className="fi" placeholder="1 tablet" value={dose} onChange={(e) => setDose(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="sp-time">{tr.time}</label>
            <input id="sp-time" type="time" className="fi" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="dlg-foot">
            {modal.supp && (
              <button
                type="button"
                className="btn d del-left"
                onClick={() => {
                  onDeleteSupp(modal.supp!.id);
                  onClose();
                }}
              >
                {tr.deleteBtn}
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'workout' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !date) return;
            onSaveWorkout({
              ...modal.workout,
              type: title.trim(),
              date,
              time,
              mins: Math.max(1, Math.min(600, Number(mins) || 30)),
            });
            onClose();
          }}
        >
          <h2>Edit workout</h2>
          <div className="fld">
            <label htmlFor="wk-type">Workout type</label>
            <input id="wk-type" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="wk-date">{tr.date}</label>
            <input id="wk-date" type="date" className="fi" required value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="wk-time">{tr.time}</label>
            <input id="wk-time" type="time" className="fi" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="wk-mins">Minutes</label>
            <input id="wk-mins" type="number" className="fi" min={1} max={600} step="any" required value={mins} onChange={(e) => setMins(e.target.value)} />
          </div>
          <div className="dlg-foot">
            <button
              type="button"
              className="btn d del-left"
              onClick={() => {
                onDeleteWorkout(modal.workout.id);
                onClose();
              }}
            >
              {tr.deleteBtn}
            </button>
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'budget' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveBudget(
              Math.max(0, Number(incomeVal) || 0),
              Math.max(0, Number(budgetVal) || 0),
              budgetScope,
              modal.monthKey
            );
            onClose();
          }}
        >
          <h2>Income &amp; budget</h2>
          <div className="fld">
            <label htmlFor="bd-inc">Monthly income</label>
            <input id="bd-inc" type="number" className="fi" min={0} step="any" value={incomeVal} onChange={(e) => setIncomeVal(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="bd-bud">Monthly budget</label>
            <input id="bd-bud" type="number" className="fi" min={0} step="any" value={budgetVal} onChange={(e) => setBudgetVal(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="bd-scope">Apply to</label>
            <select id="bd-scope" className="fi" style={{ width: '100%' }} value={budgetScope} onChange={(e) => setBudgetScope(e.target.value as 'all' | 'one')}>
              <option value="all">Every month</option>
              <option value="one">Only {formatMonthYear(modal.monthKey, data.settings.lang)}</option>
            </select>
          </div>
          <div className="dlg-foot">
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'expense' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !date) return;
            onSaveExpense({
              ...modal.expense,
              name: title.trim(),
              amount: Math.max(0, Number(amount) || 0),
              cat: expCat,
              date,
            });
            onClose();
          }}
        >
          <h2>Edit expense</h2>
          <div className="fld">
            <label htmlFor="ex-name">Name</label>
            <input id="ex-name" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="ex-amt">{tr.amount}</label>
            <input id="ex-amt" type="number" className="fi" min={0} step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="ex-cat">{tr.category}</label>
            <select id="ex-cat" className="fi" style={{ width: '100%' }} value={expCat} onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}>
              {EXP_CATS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="fld">
            <label htmlFor="ex-date">{tr.date}</label>
            <input id="ex-date" type="date" className="fi" required value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="dlg-foot">
            <button
              type="button"
              className="btn d del-left"
              onClick={() => {
                onDeleteExpense(modal.expense.id);
                onClose();
              }}
            >
              {tr.deleteBtn}
            </button>
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'bill' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSaveBill({
              id: modal.bill?.id,
              name: title.trim(),
              amount: Math.max(0, Number(amount) || 0),
              day: Math.min(31, Math.max(1, Math.round(Number(billDay) || 1))),
            });
            onClose();
          }}
        >
          <h2>{modal.bill ? 'Edit bill' : 'Add bill'}</h2>
          <div className="fld">
            <label htmlFor="bl-name">Name</label>
            <input id="bl-name" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="bl-amt">{tr.amount}</label>
            <input id="bl-amt" type="number" className="fi" min={0} step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="bl-day">Due on day of the month (1–31)</label>
            <input id="bl-day" type="number" className="fi" min={1} max={31} required value={billDay} onChange={(e) => setBillDay(e.target.value)} />
          </div>
          <div className="dlg-foot">
            {modal.bill && (
              <button
                type="button"
                className="btn d del-left"
                onClick={() => {
                  onDeleteBill(modal.bill!.id);
                  onClose();
                }}
              >
                {tr.deleteBtn}
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'goal' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onSaveGoal({
              id: modal.goal?.id,
              title: title.trim(),
              date,
              cat,
            });
            onClose();
          }}
        >
          <h2>{modal.goal ? 'Edit goal' : 'New goal'}</h2>
          <div className="fld">
            <label htmlFor="gl-title">{tr.title}</label>
            <input id="gl-title" type="text" className="fi" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="gl-date">Target date</label>
            <input id="gl-date" type="date" className="fi" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="gl-cat">{tr.category}</label>
            <select id="gl-cat" className="fi" style={{ width: '100%' }} value={cat} onChange={(e) => setCat(e.target.value as CategoryId)}>
              {CAT_IDS.map((cid) => (
                <option key={cid} value={cid}>
                  {data.settings.cats[cid].name}
                </option>
              ))}
            </select>
          </div>
          <div className="dlg-foot">
            {modal.goal && (
              <button
                type="button"
                className="btn d del-left"
                onClick={() => {
                  onDeleteGoal(modal.goal!.id);
                  onClose();
                }}
              >
                {tr.deleteBtn}
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'vision' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (modal.mode === 'txt') {
              if (!vText.trim()) return;
              onSaveVision({
                id: modal.card?.id,
                type: 'txt',
                url: '',
                text: vText.trim(),
                size: vSize,
              });
            } else {
              onSaveVision({
                id: modal.card?.id,
                type: 'img',
                url: vUrl.trim(),
                cap: title.trim(),
                emoji: vEmoji.trim() || '✨',
                g: vGrad,
                size: vSize,
              });
            }
            onClose();
          }}
        >
          <h2>
            {modal.mode === 'txt'
              ? modal.card
                ? 'Edit affirmation'
                : 'Add affirmation'
              : modal.card
              ? 'Edit card'
              : 'Add image'}
          </h2>

          {modal.mode === 'txt' ? (
            <div className="fld">
              <label htmlFor="v-words">Words</label>
              <textarea id="v-words" className="fi" rows={4} required value={vText} onChange={(e) => setVText(e.target.value)} />
            </div>
          ) : (
            <>
              <div className="fld">
                <label htmlFor="v-cap">Caption</label>
                <input id="v-cap" type="text" className="fi" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="fld">
                <label htmlFor="v-url">Image link</label>
                <input id="v-url" type="url" className="fi" placeholder="https://…" value={vUrl} onChange={(e) => setVUrl(e.target.value)} />
              </div>
              <div className="fld">
                <label htmlFor="v-emoji">Emoji, shown when there is no image</label>
                <input id="v-emoji" type="text" className="fi" value={vEmoji} onChange={(e) => setVEmoji(e.target.value)} />
              </div>
              <div className="fld">
                <label htmlFor="v-grad">Background</label>
                <select id="v-grad" className="fi" style={{ width: '100%' }} value={vGrad} onChange={(e) => setVGrad(Number(e.target.value))}>
                  {GRAD_NAMES.map((gn, idx) => (
                    <option key={gn} value={idx}>
                      {gn}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="fld">
            <label htmlFor="v-size">Size</label>
            <select id="v-size" className="fi" style={{ width: '100%' }} value={vSize} onChange={(e) => setVSize(e.target.value as VisionSize)}>
              <option value="normal">Normal</option>
              <option value="tall">Tall</option>
              <option value="wide">Wide</option>
            </select>
          </div>

          <div className="dlg-foot">
            {modal.card && (
              <button
                type="button"
                className="btn d del-left"
                onClick={() => {
                  onDeleteVision(modal.card!.id);
                  onClose();
                }}
              >
                {tr.deleteBtn}
              </button>
            )}
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button type="submit" className="btn p">
              {tr.save}
            </button>
          </div>
        </form>
      )}

      {modal.type === 'confirmBlank' && (
        <div>
          <h2>Start with a blank planner?</h2>
          <p className="muted" style={{ marginTop: 10 }}>
            This clears all tasks, notes, goals, schedules and events on this device so you can start completely fresh.
          </p>
          <div className="dlg-foot">
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button
              type="button"
              className="btn p"
              onClick={() => {
                onConfirmBlank();
                onClose();
              }}
            >
              Start my planner
            </button>
          </div>
        </div>
      )}

      {modal.type === 'confirmReset2027' && (
        <div>
          <h2>Reset to 2027 baseline?</h2>
          <p className="muted" style={{ marginTop: 10 }}>
            This restores Shayan’s initial 2027 Command Centre plan, routines, goals and skills matrix.
          </p>
          <div className="dlg-foot">
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button
              type="button"
              className="btn p"
              onClick={() => {
                onConfirmReset2027();
                onClose();
              }}
            >
              Reset 2027 baseline
            </button>
          </div>
        </div>
      )}

      {modal.type === 'confirmImport' && (
        <div>
          <h2>Import this backup?</h2>
          <p className="muted" style={{ marginTop: 10 }}>
            It replaces what is in your planner now with {modal.summary.tasks} tasks,{' '}
            {modal.summary.notes} notes and {modal.summary.events} events.
          </p>
          <div className="dlg-foot">
            <button type="button" className="btn" onClick={onClose}>
              {tr.cancel}
            </button>
            <button
              type="button"
              className="btn p"
              onClick={() => {
                onConfirmImport(modal.imported);
                onClose();
              }}
            >
              Import backup
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
};
