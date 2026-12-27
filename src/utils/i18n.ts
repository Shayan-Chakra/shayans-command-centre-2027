import { LangCode, RouteId } from '../types/planner';

export interface Translations {
  tabs: Record<RouteId, string>;
  saved: string;
  sampleBanner: string;
  startMyOwn: string;
  todayBtn: string;
  openArrow: string;
  calendarArrow: string;
  nothingPlanned: string;
  allCaughtUp: string;
  dayLabelPlaceholder: string;
  breakdown: {
    trackers: string;
    work: string;
    wellness: string;
    schedule: string;
    homePersonal: string;
  };
  scheduleTitle: (weekday: string) => string;
  addBlock: string;
  useForNewDays: string;
  trackers: string;
  water: string;
  supplements: string;
  mood: string;
  energy: string;
  of5: string;
  moodLabels: [string, string, string, string, string];
  comingUp: string;
  noUpcoming: string;
  tasksReminders: string;
  addTaskPlaceholder: string;
  addBtn: string;
  habits: string;
  addHabit: string;
  workSubtitle: (done: number, total: number, weekday: string) => string;
  planForDay: string;
  top3: string;
  top3Empty: string;
  focusTimer: string;
  todayCount: (n: number) => string;
  readyPrompt: string;
  stayWithIt: string;
  paused: string;
  sessionDone: string;
  start: string;
  pause: string;
  reset: string;
  projects: string;
  newProject: string;
  addProject: string;
  noProject: string;
  someday: string;
  addTaskToProject: (name: string) => string;
  calendarSubtitle: string;
  month: string;
  week: string;
  addEvent: string;
  eventsThisMonth: string;
  title: string;
  date: string;
  time: string;
  category: string;
  groceriesSubtitle: (done: number, total: number) => string;
  groceryList: string;
  clearChecked: string;
  addItemPlaceholder: string;
  qty: string;
  nothingHere: string;
  mealPlan: string;
  breakfast: string;
  lunch: string;
  dinner: string;
  selfSubtitle: (pct: number, done: number, total: number, weekday: string) => string;
  morningRoutine: string;
  eveningRoutine: string;
  ofTotal: (done: number, total: number) => string;
  addStepPlaceholder: string;
  moodEnergy: string;
  fitnessSubtitle: (done: number, total: number) => string;
  minutesThisWeek: string;
  ofPlanned: (planned: number) => string;
  completed: string;
  todayCardNote: string;
  workoutLog: string;
  workoutTypePlaceholder: string;
  addWorkout: string;
  workoutsPerWeek: string;
  workoutsPerWeekNote: string;
  notebookSubtitle: string;
  newNote: string;
  searchNotes: string;
  untitled: string;
  lastEdited: (ts: string) => string;
  deleteBtn: string;
  startWriting: string;
  noNotes: string;
  blankPage: string;
  createNoteHint: string;
  moneySubtitle: string;
  leftThisMonth: string;
  income: string;
  spent: string;
  budgetUsed: (pct: number, budget: string) => string;
  noBudgetSet: string;
  editIncomeBudget: string;
  expenses: string;
  whatWasIt: string;
  amount: string;
  addExpense: string;
  noExpenses: string;
  whereItWent: string;
  nothingSpent: string;
  billsSubscriptions: string;
  noBills: string;
  due: (label: string) => string;
  goalsSubtitle: string;
  newGoal: string;
  noGoals: string;
  daysToGo: (n: number) => string;
  targetToday: string;
  pastTarget: string;
  addMilestone: string;
  visionSubtitle: string;
  addAffirmation: string;
  addImage: string;
  assistantSubtitle: string;
  assistantPlaceholder: string;
  send: string;
  quickPrompts: [string, string, string, string];
  settings: string;
  yourName: string;
  categoriesAndColors: string;
  cancel: string;
  save: string;
  yourData: string;
  exportJson: string;
  importJson: string;
  addToHomeScreen: string;
  resetDemoData: string;
  startBlankPlanner: string;
  noSupplements: string;
}

const EN: Translations = {
  tabs: {
    today: 'Today',
    work: 'Work',
    calendar: 'Calendar',
    groceries: 'Groceries',
    self: 'Self-care',
    fitness: 'Fitness',
    notes: 'Notebook',
    money: 'Money',
    goals: 'Goals',
    vision: 'Vision Board',
    assistant: 'Assistant',
  },
  saved: 'Saved ✓',
  sampleBanner: 'You’re looking at sample data.',
  startMyOwn: 'Start my own',
  todayBtn: 'Today',
  openArrow: 'Open →',
  calendarArrow: 'Calendar →',
  nothingPlanned: 'Nothing planned yet',
  allCaughtUp: 'All routine steps done',
  dayLabelPlaceholder: 'Add a day note…',
  breakdown: {
    trackers: 'Trackers',
    work: 'Work',
    wellness: 'Wellness',
    schedule: 'Schedule',
    homePersonal: 'Home & personal',
  },
  scheduleTitle: (w) => `${w} schedule`,
  addBlock: '+ Add block',
  useForNewDays: 'Use for new days',
  trackers: 'Trackers',
  water: 'Water',
  supplements: 'Supplements',
  mood: 'Mood',
  energy: 'Energy',
  of5: 'of 5',
  moodLabels: ['Awful', 'Low', 'Okay', 'Good', 'Great'],
  comingUp: 'Coming up',
  noUpcoming: 'No upcoming events',
  tasksReminders: 'Tasks & reminders',
  addTaskPlaceholder: 'Add a task…',
  addBtn: 'Add',
  habits: 'Habits',
  addHabit: '+ Add habit',
  workSubtitle: (d, t, w) => `${d} of ${t} work tasks done on ${w}`,
  planForDay: 'Plan for the day',
  top3: 'TOP 3',
  top3Empty: 'Star up to 3 tasks below to focus your day.',
  focusTimer: 'Focus timer',
  todayCount: (n) => `${n} today`,
  readyPrompt: 'Ready when you are',
  stayWithIt: 'Stay with it',
  paused: 'Paused',
  sessionDone: 'Session logged — take a breath',
  start: 'Start',
  pause: 'Pause',
  reset: 'Reset',
  projects: 'Projects',
  newProject: 'New project',
  addProject: 'Add project',
  noProject: 'No project',
  someday: 'Someday',
  addTaskToProject: (name) => `Add a task to ${name}`,
  calendarSubtitle: 'Pick a day to open it in Today.',
  month: 'Month',
  week: 'Week',
  addEvent: 'Add event',
  eventsThisMonth: 'Events this month',
  title: 'Title',
  date: 'Date',
  time: 'Time',
  category: 'Category',
  groceriesSubtitle: (d, t) => `${d} of ${t} items in the basket`,
  groceryList: 'Grocery list',
  clearChecked: 'Clear checked',
  addItemPlaceholder: 'Add an item…',
  qty: 'Qty',
  nothingHere: 'Nothing here',
  mealPlan: 'Meal plan',
  breakfast: 'BREAKFAST',
  lunch: 'LUNCH',
  dinner: 'DINNER',
  selfSubtitle: (p, d, t, w) => `${p}% complete · ${d} of ${t} steps on ${w}`,
  morningRoutine: 'Morning routine',
  eveningRoutine: 'Evening routine',
  ofTotal: (d, t) => `${d} of ${t}`,
  addStepPlaceholder: 'Add a step…',
  moodEnergy: 'Mood & energy',
  fitnessSubtitle: (d, t) => `${d} of ${t} workouts done this week`,
  minutesThisWeek: 'MINUTES THIS WEEK',
  ofPlanned: (p) => `of ${p} planned`,
  completed: 'COMPLETED',
  todayCardNote: 'This is the number on your Today card',
  workoutLog: 'Workout log',
  workoutTypePlaceholder: 'Workout type',
  addWorkout: 'Add workout',
  workoutsPerWeek: 'Workouts per week',
  workoutsPerWeekNote: 'Finished workouts, by week starting Monday',
  notebookSubtitle: 'Notes save as you type.',
  newNote: '+ New note',
  searchNotes: 'Search notes',
  untitled: 'Untitled',
  lastEdited: (ts) => `Last edited ${ts}`,
  deleteBtn: 'Delete',
  startWriting: 'Start writing…',
  noNotes: 'No notes yet.',
  blankPage: 'A blank page',
  createNoteHint: 'Create a note to start writing.',
  moneySubtitle: 'Spent counts your expenses plus any bill you mark as paid.',
  leftThisMonth: 'LEFT THIS MONTH',
  income: 'INCOME',
  spent: 'SPENT',
  budgetUsed: (p, b) => `${p}% of your ${b} budget used`,
  noBudgetSet: 'No budget set',
  editIncomeBudget: 'Edit income & budget',
  expenses: 'Expenses',
  whatWasIt: 'What was it?',
  amount: 'Amount',
  addExpense: 'Add expense',
  noExpenses: 'No expenses this month.',
  whereItWent: 'Where it went',
  nothingSpent: 'Nothing spent yet.',
  billsSubscriptions: 'Bills & subscriptions',
  noBills: 'No bills yet.',
  due: (l) => `Due ${l}`,
  goalsSubtitle: 'Drag a slider, or tick a milestone and the percentage follows.',
  newGoal: '+ New goal',
  noGoals: 'No goals yet. Add the first one.',
  daysToGo: (n) => `${n} days to go`,
  targetToday: 'Target today',
  pastTarget: 'Past target date',
  addMilestone: 'Add a milestone…',
  visionSubtitle: 'Tap any card to change its words, picture or size.',
  addAffirmation: '+ Add affirmation',
  addImage: '+ Add image',
  assistantSubtitle: 'Simple built-in commands. Nothing leaves this device.',
  assistantPlaceholder: 'Try: add task call mom at 6pm',
  send: 'Send',
  quickPrompts: ['Plan my day', 'What’s left today?', 'Remind me to drink water at 4pm', 'Help'],
  settings: 'Settings',
  yourName: 'Your name',
  categoriesAndColors: 'CATEGORIES AND COLORS',
  cancel: 'Cancel',
  save: 'Save',
  yourData: 'YOUR DATA',
  exportJson: 'Export JSON',
  importJson: 'Import JSON',
  addToHomeScreen: 'Add to Home Screen',
  resetDemoData: 'Reset 2027 baseline',
  startBlankPlanner: 'Start with a blank planner',
  noSupplements: 'None added yet',
};

const HI: Translations = {
  ...EN,
  tabs: {
    today: 'आज',
    work: 'काम',
    calendar: 'कैलेंडर',
    groceries: 'किराना',
    self: 'आत्म-देखभाल',
    fitness: 'फ़िटनेस',
    notes: 'नोटबुक',
    money: 'पैसा',
    goals: 'लक्ष्य',
    vision: 'विज़न बोर्ड',
    assistant: 'सहायक',
  },
  saved: 'सहेजा गया ✓',
  todayBtn: 'आज',
  openArrow: 'खोलें →',
  calendarArrow: 'कैलेंडर →',
  breakdown: {
    trackers: 'ट्रैकर',
    work: 'काम',
    wellness: 'स्वास्थ्य',
    schedule: 'समय-सारणी',
    homePersonal: 'घर और निजी',
  },
  scheduleTitle: (w) => `${w} समय-सारणी`,
  addBlock: '+ ब्लॉक जोड़ें',
  useForNewDays: 'नए दिनों के लिए उपयोग करें',
  trackers: 'ट्रैकर',
  water: 'पानी',
  supplements: 'सप्लीमेंट्स',
  mood: 'मूड',
  energy: 'ऊर्जा',
  of5: '5 में से',
  comingUp: 'आने वाले कार्यक्रम',
  tasksReminders: 'कार्य और रिमाइंडर',
  addTaskPlaceholder: 'नया कार्य जोड़ें…',
  addBtn: 'जोड़ें',
  habits: 'आदतें',
  addHabit: '+ आदत जोड़ें',
  settings: 'सेटिंग्स',
  cancel: 'रद्द करें',
  save: 'सहेजें',
};

const ES: Translations = {
  ...EN,
  tabs: {
    today: 'Hoy',
    work: 'Trabajo',
    calendar: 'Calendario',
    groceries: 'Compras',
    self: 'Autocuidado',
    fitness: 'Ejercicio',
    notes: 'Cuaderno',
    money: 'Dinero',
    goals: 'Metas',
    vision: 'Tablero de visión',
    assistant: 'Asistente',
  },
  saved: 'Guardado ✓',
  todayBtn: 'Hoy',
  openArrow: 'Abrir →',
  calendarArrow: 'Calendario →',
  breakdown: {
    trackers: 'Registros',
    work: 'Trabajo',
    wellness: 'Bienestar',
    schedule: 'Horario',
    homePersonal: 'Hogar y personal',
  },
  scheduleTitle: (w) => `Horario · ${w}`,
  addBlock: '+ Añadir bloque',
  useForNewDays: 'Usar para nuevos días',
  trackers: 'Registros',
  water: 'Agua',
  supplements: 'Suplementos',
  mood: 'Ánimo',
  energy: 'Energía',
  of5: 'de 5',
  comingUp: 'Próximamente',
  tasksReminders: 'Tareas y recordatorios',
  addTaskPlaceholder: 'Añadir tarea…',
  addBtn: 'Añadir',
  habits: 'Hábitos',
  addHabit: '+ Añadir hábito',
  settings: 'Ajustes',
  cancel: 'Cancelar',
  save: 'Guardar',
};

export const I18N: Record<LangCode, Translations> = {
  en: EN,
  hi: HI,
  es: ES,
};

export function t(lang: LangCode): Translations {
  return I18N[lang] ?? EN;
}
