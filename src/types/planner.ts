export type RouteId =
  | 'today'
  | 'work'
  | 'calendar'
  | 'groceries'
  | 'self'
  | 'fitness'
  | 'notes'
  | 'money'
  | 'goals'
  | 'vision'
  | 'assistant';

export type CategoryId = 'work' | 'fitness' | 'self' | 'home' | 'personal';
export type LangCode = 'en' | 'hi' | 'es';
export type ThemeMode = 'light' | 'dark';
export type CurrencyCode = 'INR' | 'USD' | 'EUR';
export type GroceryCategory = 'Produce' | 'Dairy' | 'Pantry' | 'Other';
export type ExpenseCategory = 'Food' | 'Transport' | 'Shopping' | 'Home' | 'Health' | 'Fun' | 'Other';
export type VisionSize = 'normal' | 'tall' | 'wide';
export type BlockKind =
  | 'college'
  | 'study'
  | 'fitness'
  | 'rest'
  | 'meal'
  | 'travel'
  | 'career'
  | 'personal'
  | 'sleep'
  | 'break';
export type WeekdayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface CategoryConfig {
  name: string;
  color: string;
}

export interface PlannerSettings {
  name: string;
  lang: LangCode;
  theme: ThemeMode;
  currency: CurrencyCode;
  water: number;
  cats: Record<CategoryId, CategoryConfig>;
  started: string;
  demo: boolean;
  backup: string;
}

export interface PlannerTask {
  id: string;
  title: string;
  date: string;
  time: string;
  cat: CategoryId;
  project: string;
  pri: 1 | 2 | 3;
  done: boolean;
  top: boolean;
}

export interface PlannerProject {
  id: string;
  name: string;
}

export interface ScheduleBlock {
  id: string;
  time: string;
  endTime?: string;
  title: string;
  kind?: BlockKind;
  done: boolean;
}

export interface DayData {
  label: string;
  water: number;
  wg: number;
  mood: number;
  energy: number;
  supps: Record<string, boolean>;
  rt: Record<string, boolean>;
  pomo: number;
  sched: ScheduleBlock[];
  legacyCustom?: boolean;
}

export interface ScheduleTemplateItem {
  time: string;
  endTime?: string;
  title: string;
  kind?: BlockKind;
}

export interface RoutineStep {
  id: string;
  name: string;
  time: string;
  from: string;
  until: string;
}

export interface SupplementItem {
  id: string;
  name: string;
  dose: string;
  time: string;
  from: string;
  until: string;
}

export interface HabitItem {
  id: string;
  name: string;
  cat: CategoryId;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  cat: CategoryId;
}

export interface GroceryItem {
  id: string;
  name: string;
  qty: string;
  cat: GroceryCategory;
  done: boolean;
}

export interface WorkoutItem {
  id: string;
  date: string;
  type: string;
  mins: number;
  time: string;
  done: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  body: string;
  at: number;
}

export interface ExpenseItem {
  id: string;
  name: string;
  amount: number;
  cat: ExpenseCategory;
  date: string;
}

export interface BillItem {
  id: string;
  name: string;
  amount: number;
  day: number;
  paid: Record<string, boolean>;
}

export interface MoneyOverride {
  income: number;
  budget: number;
}

export interface MoneyData {
  income: number;
  budget: number;
  byMonth: Record<string, MoneyOverride>;
  expenses: ExpenseItem[];
  bills: BillItem[];
}

export interface GoalMilestone {
  id: string;
  t: string;
  done: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  date: string;
  cat: CategoryId;
  p: number;
  ms: GoalMilestone[];
}

export interface VisionItem {
  id: string;
  url: string;
  type: 'img' | 'txt';
  emoji?: string;
  cap?: string;
  g?: number;
  text?: string;
  size: VisionSize;
}

export interface ChatMessage {
  id: string;
  who: 'a' | 'u';
  text: string;
}

export interface FocusTimerState {
  mins: number;
  left: number;
  end: number;
  st: 'idle' | 'run' | 'pause';
}

export interface PlannerData {
  v: number;
  fresh: boolean;
  settings: PlannerSettings;
  tasks: PlannerTask[];
  projects: PlannerProject[];
  days: Record<string, DayData>;
  template: ScheduleTemplateItem[];
  templatePhase2?: ScheduleTemplateItem[];
  templatePhase2ByWeekday?: Record<WeekdayKey, ScheduleTemplateItem[]>;
  migrationVersion?: number;
  routines: {
    morning: RoutineStep[];
    evening: RoutineStep[];
  };
  supps: SupplementItem[];
  habits: HabitItem[];
  habitLog: Record<string, Record<string, boolean>>;
  events: CalendarEvent[];
  groceries: GroceryItem[];
  meals: Record<string, Record<string, string>>;
  workouts: WorkoutItem[];
  notes: NoteItem[];
  money: MoneyData;
  goals: GoalItem[];
  vision: VisionItem[];
  chat: ChatMessage[];
  timer: FocusTimerState;
}
