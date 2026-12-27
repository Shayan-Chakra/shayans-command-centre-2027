import {
  CategoryId,
  ExpenseCategory,
  GroceryCategory,
  PlannerData,
} from '../types/planner';
import { computeDayScore, getDaySnapshot } from './calculations';
import { addDays, formatTime12, formatWeekdayLong, getDayOfWeek } from './dates';

export interface AssistantActionResult {
  reply: string;
  nextData: PlannerData;
  navigateTo?: 'work';
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function parseClockTime(raw: string): string {
  const m = raw.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m) return '';
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const ap = m[3]?.toLowerCase();
  if (min > 59 || h > 24) return '';
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  if (h > 23) return '';
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function extractTimeAndDate(
  text: string,
  baseDate: string
): { clean: string; time: string; date: string; dayLabel: 'today' | 'tomorrow' | string } {
  let clean = text.trim();
  let date = baseDate;
  let dayLabel: string = 'today';

  if (/\btomorrow\b/i.test(clean)) {
    clean = clean.replace(/\btomorrow\b/gi, '').trim();
    date = addDays(baseDate, 1);
    dayLabel = 'tomorrow';
  } else {
    const weekdayMatch = clean.match(
      /\bon\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i
    );
    if (weekdayMatch) {
      const targetNames = [
        'sunday',
        'monday',
        'tuesday',
        'wednesday',
        'thursday',
        'friday',
        'saturday',
      ];
      const targetDow = targetNames.indexOf(weekdayMatch[1].toLowerCase());
      const curDow = getDayOfWeek(baseDate);
      let delta = (targetDow - curDow + 7) % 7;
      if (delta === 0) delta = 7;
      date = addDays(baseDate, delta);
      dayLabel = weekdayMatch[1];
      clean = clean.replace(weekdayMatch[0], '').trim();
    } else {
      const isoMatch = clean.match(/\bon\s+(\d{4}-\d{2}-\d{2})\b/i);
      if (isoMatch) {
        date = isoMatch[1];
        dayLabel = isoMatch[1];
        clean = clean.replace(isoMatch[0], '').trim();
      }
    }
  }

  let time = '';
  const timeMatch = clean.match(/\bat\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\b/i);
  if (timeMatch) {
    const parsed = parseClockTime(timeMatch[1]);
    if (parsed) {
      time = parsed;
      clean = clean.replace(timeMatch[0], '').trim();
    }
  }

  clean = clean.replace(/\s{2,}/g, ' ').replace(/^[,\s]+|[,\s]+$/g, '');
  return { clean, time, date, dayLabel };
}

function capitalizeSentence(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function inferCategory(title: string): CategoryId {
  const lower = title.toLowerCase();
  if (
    /(water|stretch|skin|sunscreen|sleep|nap|rest|journal|meditat|breathe|supplement)/.test(
      lower
    )
  ) {
    return 'self';
  }
  if (/(workout|run|walk|gym|exercise|yoga|cardio|lift|fitness)/.test(lower)) {
    return 'fitness';
  }
  if (
    /(soc|sqlite|study|bank|quant|reasoning|english|forensic|college|wazuh|cyberchef|siem|apply|resume|interview|lab|research|work)/.test(
      lower
    )
  ) {
    return 'work';
  }
  if (/(bill|rent|clean|laundry|grocery|groceries|pg|cook|market)/.test(lower)) {
    return 'home';
  }
  return 'personal';
}

function inferGroceryCategory(name: string): GroceryCategory {
  const l = name.toLowerCase();
  if (/(spinach|banana|apple|tomato|onion|potato|fruit|veg|greens|lemon|coriander|chilli)/.test(l)) {
    return 'Produce';
  }
  if (/(milk|curd|yogurt|paneer|cheese|butter|ghee|egg)/.test(l)) {
    return 'Dairy';
  }
  if (/(rice|dal|oat|flour|atta|oil|salt|sugar|tea|coffee|lentil|chickpea|spice|bread)/.test(l)) {
    return 'Pantry';
  }
  return 'Other';
}

function inferExpenseCategory(name: string): ExpenseCategory {
  const l = name.toLowerCase();
  if (/(lunch|dinner|breakfast|coffee|tea|food|grocer|snack|meal|milk)/.test(l)) return 'Food';
  if (/(metro|cab|uber|ola|auto|bus|train|petrol|fuel|travel)/.test(l)) return 'Transport';
  if (/(shirt|shoe|bag|amazon|book|cloth|shop)/.test(l)) return 'Shopping';
  if (/(medicine|pharmacy|doctor|gym|health|clinic)/.test(l)) return 'Health';
  if (/(movie|cinema|game|ticket|outing)/.test(l)) return 'Fun';
  if (/(lamp|chair|pg|room|detergent|home)/.test(l)) return 'Home';
  return 'Other';
}

export function runAssistantCommand(
  inputRaw: string,
  data: PlannerData,
  selectedDate: string
): AssistantActionResult {
  const input = inputRaw.trim();
  const lower = input.toLowerCase();

  // 1. Help
  if (lower === 'help' || lower === '?' || lower === 'commands') {
    return {
      nextData: data,
      reply: [
        'Here is what I understand:',
        '• add task call mom at 6pm',
        '• remind me to stretch tomorrow at 9am',
        '• add event dinner on Friday at 8pm',
        '• add milk, eggs to groceries',
        '• spent 250 on lunch',
        '• note: idea for the balcony',
        '• drank 2 glasses of water',
        '• mood 4, energy 3',
        '• done call mom',
        '• start timer 25',
        '• plan my day',
      ].join('\n'),
    };
  }

  // 2. Plan my day / What's left today?
  if (
    lower.includes('plan my day') ||
    lower.includes("what's left") ||
    lower.includes('what’s left') ||
    lower.includes('whats left')
  ) {
    const score = computeDayScore(data, selectedDate);
    const weekday = formatWeekdayLong(selectedDate, data.settings.lang);
    const events = data.events
      .filter((e) => e.date === selectedDate)
      .sort((a, b) => a.time.localeCompare(b.time));
    const pendingTasks = data.tasks
      .filter((t) => t.date === selectedDate && !t.done)
      .sort((a, b) => a.time.localeCompare(b.time));
    const pendingWorkouts = data.workouts.filter((w) => w.date === selectedDate && !w.done);

    const lines: string[] = [`${weekday} is ${score.pct}% complete.`];
    if (events.length > 0) {
      lines.push('', 'Events');
      for (const ev of events) {
        const tm = ev.time ? `${formatTime12(ev.time)}  ` : '';
        lines.push(`• ${tm}${ev.title}`);
      }
    }
    if (pendingTasks.length > 0) {
      lines.push('', 'Tasks to do');
      for (const tk of pendingTasks) {
        const tm = tk.time ? `${formatTime12(tk.time)}  ` : '';
        lines.push(`• ${tm}${tk.title}`);
      }
    }
    if (pendingWorkouts.length > 0) {
      lines.push('', 'Movement');
      for (const wk of pendingWorkouts) {
        lines.push(`• ${wk.type}, ${wk.mins} min`);
      }
    }

    const firstStep = pendingTasks[0]?.title ?? pendingWorkouts[0]?.type;
    if (firstStep) {
      lines.push('', `Start with “${firstStep}”.`);
    } else if (events.length === 0 && pendingTasks.length === 0 && pendingWorkouts.length === 0) {
      lines.push('', 'Nothing unfinished on your plate for this day.');
    }

    return { nextData: data, reply: lines.join('\n') };
  }

  // 3. Add task / Remind me to
  const taskMatch = input.match(/^(?:add\s+task|remind\s+me\s+to)\s+(.+)$/i);
  if (taskMatch) {
    const { clean, time, date, dayLabel } = extractTimeAndDate(taskMatch[1], selectedDate);
    const title = capitalizeSentence(clean);
    if (!title) {
      return { nextData: data, reply: 'Tell me what the task should be called.' };
    }
    const cat = inferCategory(title);
    const catName = data.settings.cats[cat].name;
    const newTask = {
      id: uid('t'),
      title,
      date,
      time,
      cat,
      project: '',
      pri: 2 as const,
      done: false,
      top: false,
    };
    const nextData: PlannerData = {
      ...data,
      tasks: [newTask, ...data.tasks],
    };
    const whenText = time ? `${dayLabel} at ${formatTime12(time)}` : dayLabel;
    return {
      nextData,
      reply: `Added “${title}” ${whenText}, under ${catName}.`,
    };
  }

  // 4. Add event
  const eventMatch = input.match(/^add\s+event\s+(.+)$/i);
  if (eventMatch) {
    const { clean, time, date, dayLabel } = extractTimeAndDate(eventMatch[1], selectedDate);
    const title = capitalizeSentence(clean);
    if (!title) {
      return { nextData: data, reply: 'Tell me the event title.' };
    }
    const cat = inferCategory(title);
    const newEvent = {
      id: uid('ev'),
      title,
      date,
      time,
      cat,
    };
    const nextData: PlannerData = {
      ...data,
      events: [...data.events, newEvent],
    };
    const whenText = time ? `${dayLabel} at ${formatTime12(time)}` : dayLabel;
    return {
      nextData,
      reply: `Added event “${title}” on ${whenText}.`,
    };
  }

  // 5. Add groceries
  const grocMatch = input.match(/^add\s+(.+?)\s+to\s+grocer(?:y|ies)$/i);
  if (grocMatch) {
    const rawItems = grocMatch[1]
      .split(/,|\band\b/i)
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawItems.length === 0) {
      return { nextData: data, reply: 'Tell me which grocery items to add.' };
    }
    const added = rawItems.map((name) => ({
      id: uid('g'),
      name: capitalizeSentence(name),
      qty: '1',
      cat: inferGroceryCategory(name),
      done: false,
    }));
    return {
      nextData: { ...data, groceries: [...data.groceries, ...added] },
      reply: `Added ${added.map((g) => `“${g.name}”`).join(', ')} to groceries.`,
    };
  }

  // 6. Spent <amount> on <item>
  const spentMatch = input.match(/^spent\s+[₹$€]?\s*(\d+(?:\.\d+)?)\s+(?:on|for)\s+(.+)$/i);
  if (spentMatch) {
    const amount = Math.round(Number(spentMatch[1]));
    const name = capitalizeSentence(spentMatch[2].trim());
    const cat = inferExpenseCategory(name);
    const expense = {
      id: uid('x'),
      name,
      amount,
      cat,
      date: selectedDate,
    };
    const sym =
      data.settings.currency === 'INR' ? '₹' : data.settings.currency === 'EUR' ? '€' : '$';
    return {
      nextData: {
        ...data,
        money: {
          ...data.money,
          expenses: [expense, ...data.money.expenses],
        },
      },
      reply: `Logged ${sym}${amount} for “${name}” (${cat}).`,
    };
  }

  // 7. Note: <text>
  const noteMatch = input.match(/^note\s*:\s*(.+)$/i);
  if (noteMatch) {
    const body = noteMatch[1].trim();
    const title = capitalizeSentence(body.split(/\s+/).slice(0, 5).join(' '));
    const note = {
      id: uid('n'),
      title,
      body,
      at: Date.now(),
    };
    return {
      nextData: { ...data, notes: [note, ...data.notes] },
      reply: `Saved note “${title}” in Notebook.`,
    };
  }

  // 8. Water
  const waterMatch = input.match(/(?:drank|water)\s+(\d+)/i);
  if (waterMatch) {
    const count = Math.min(16, Math.max(0, Number(waterMatch[1])));
    const snap = getDaySnapshot(data, selectedDate);
    return {
      nextData: {
        ...data,
        days: {
          ...data.days,
          [selectedDate]: {
            ...snap,
            water: count,
          },
        },
      },
      reply: `Updated water to ${count} of ${snap.wg} glasses.`,
    };
  }

  // 9. Mood & Energy
  const moodMatch = input.match(/mood\s+(\d)/i);
  const energyMatch = input.match(/energy\s+(\d)/i);
  if (moodMatch || energyMatch) {
    const snap = getDaySnapshot(data, selectedDate);
    const nextMood = moodMatch ? Math.min(5, Math.max(1, Number(moodMatch[1]))) : snap.mood;
    const nextEnergy = energyMatch
      ? Math.min(5, Math.max(1, Number(energyMatch[1])))
      : snap.energy;
    const parts: string[] = [];
    if (moodMatch) parts.push(`mood ${nextMood}/5`);
    if (energyMatch) parts.push(`energy ${nextEnergy}/5`);
    return {
      nextData: {
        ...data,
        days: {
          ...data.days,
          [selectedDate]: {
            ...snap,
            mood: nextMood,
            energy: nextEnergy,
          },
        },
      },
      reply: `Logged ${parts.join(' and ')}.`,
    };
  }

  // 10. Done <task>
  const doneMatch = input.match(/^done\s+(.+)$/i);
  if (doneMatch) {
    const query = doneMatch[1].trim().toLowerCase();
    const target = data.tasks.find(
      (t) => t.date === selectedDate && !t.done && t.title.toLowerCase().includes(query)
    ) ?? data.tasks.find((t) => !t.done && t.title.toLowerCase().includes(query));
    if (!target) {
      return { nextData: data, reply: `I couldn’t find an unfinished task matching “${doneMatch[1]}”.` };
    }
    return {
      nextData: {
        ...data,
        tasks: data.tasks.map((t) => (t.id === target.id ? { ...t, done: true } : t)),
      },
      reply: `Marked “${target.title}” as done.`,
    };
  }

  // 11. Start timer <mins>
  const timerMatch = input.match(/start\s+timer(?:\s+(\d+))?/i);
  if (timerMatch) {
    const mins = Math.min(180, Math.max(1, Number(timerMatch[1] || data.timer.mins || 25)));
    const secs = mins * 60;
    return {
      nextData: {
        ...data,
        timer: {
          mins,
          left: secs,
          end: Date.now() + secs * 1000,
          st: 'run',
        },
      },
      navigateTo: 'work',
      reply: `Started a ${mins}-minute focus timer.`,
    };
  }

  return {
    nextData: data,
    reply: 'I didn’t catch that. Tap “Help” to see the commands I understand.',
  };
}
