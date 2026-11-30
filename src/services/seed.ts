import type {
  Activity, CategoryId, DailyReflection, Goal, GoalMilestone, Habit, HabitLog, InboxItem,
  JournalEntry, OrbitaData, PlanItem, Priority, Task, TimeBlock,
} from '@/types';
import { addDays, startOfWeek, today as todayIso, yearOf, startOfMonth, endOfMonth } from '@/utils/date';
import { uid } from '@/utils/id';

/** Deterministic pseudo-random so the demo looks the same on every reset. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const at = (date: string, hour = 9) => new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`).toISOString();

export function buildDemoData(weekStartsOn: 0 | 1): OrbitaData {
  const t = todayIso();
  const rand = rng(42);
  const tasks: Task[] = [];
  const planItems: PlanItem[] = [];

  const addTask = (
    date: string | null,
    title: string,
    category: CategoryId,
    priority: Priority,
    duration: number,
    block: TimeBlock,
    opts: { done?: boolean; focus?: boolean; goalId?: string | null; weekStart?: string | null; description?: string; start?: string } = {},
  ) => {
    const created = at(date ?? t, 7);
    const task: Task = {
      id: uid(), title, description: opts.description ?? '', category, priority,
      status: opts.done ? 'COMPLETED' : 'PENDING', dueDate: null, estimatedDuration: duration,
      timeBlock: block, isMainFocus: !!opts.focus, goalId: opts.goalId ?? null, weekStart: opts.weekStart ?? null,
      completedAt: opts.done ? at(date ?? t, 15) : null, createdAt: created, updatedAt: created,
    };
    tasks.push(task);
    if (date) {
      planItems.push({
        id: uid(), taskId: task.id, date, startTime: opts.start ?? null, endTime: null,
        order: planItems.length, isMainFocus: !!opts.focus, state: 'ACTIVE',
        movedTo: null, movedFrom: null, createdAt: created,
      });
    }
    return task;
  };

  // ---------- Goals ----------
  const year = yearOf(t);
  const yStart = `${year}-01-01`;
  const yEnd = `${year}-12-31`;
  const mk = (m: number) => `${year}-${String(m).padStart(2, '0')}-28`;
  const goals: Goal[] = [];
  const milestones: GoalMilestone[] = [];
  const goal = (g: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>, ms: [string, number, boolean][] = []) => {
    const id = uid();
    goals.push({ ...g, id, createdAt: at(yStart), updatedAt: at(t) });
    ms.forEach(([title, month, completed]) =>
      milestones.push({ id: uid(), goalId: id, title, targetDate: mk(month), completed, createdAt: at(yStart) }),
    );
    return id;
  };

  const javaGoal = goal(
    { title: 'Improve Java backend skills', description: 'Become confident building secure, production-ready Spring Boot services.', category: 'development', type: 'YEARLY', priority: 'HIGH', startDate: yStart, targetDate: yEnd, progress: 0, status: 'IN_PROGRESS', parentGoalId: null },
    [['Finish Spring Boot fundamentals', 3, true], ['Build a REST API with JPA and PostgreSQL', 6, true], ['Secure an API with Spring Security', 11, false], ['Deploy a full-stack project', 12, false]],
  );
  const englishGoal = goal(
    { title: 'Improve English speaking', description: 'Speak comfortably in meetings and everyday conversations.', category: 'study', type: 'YEARLY', priority: 'HIGH', startDate: yStart, targetDate: yEnd, progress: 0, status: 'IN_PROGRESS', parentGoalId: null },
    [['Reach 30 conversation sessions', 4, true], ['Give a short talk at work', 8, true], ['Hold a 30-minute call without notes', 12, false]],
  );
  const fitnessGoal = goal(
    { title: 'Build a consistent fitness routine', description: 'Train three times a week and keep it going all year.', category: 'health', type: 'YEARLY', priority: 'MEDIUM', startDate: yStart, targetDate: yEnd, progress: 0, status: 'IN_PROGRESS', parentGoalId: null },
    [['Train 3x a week for a full month', 2, true], ['Run 5 km without stopping', 5, true], ['Run a 10 km race', 10, true], ['Keep the routine through December', 12, false]],
  );
  const projectGoal = goal(
    { title: 'Complete an important personal project', description: 'Ship a first version of my life-management app and use it daily.', category: 'personal', type: 'YEARLY', priority: 'MEDIUM', startDate: yStart, targetDate: yEnd, progress: 0, status: 'IN_PROGRESS', parentGoalId: null },
    [['Define scope and design', 9, true], ['Build the MVP', 11, true], ['Use it every day for a month', 12, false]],
  );
  const mStart = startOfMonth(t);
  const mEnd = endOfMonth(t);
  goal({ title: 'Finish the Spring Security course', description: 'Modules 4–8, including JWT and method security.', category: 'development', type: 'MONTHLY', priority: 'HIGH', startDate: mStart, targetDate: mEnd, progress: 70, status: 'IN_PROGRESS', parentGoalId: javaGoal });
  goal({ title: 'Hold 4 English conversation sessions', description: 'One session each week with my tutor.', category: 'study', type: 'MONTHLY', priority: 'MEDIUM', startDate: mStart, targetDate: mEnd, progress: 50, status: 'IN_PROGRESS', parentGoalId: englishGoal });
  goal({ title: 'Exercise 12 times this month', description: 'Gym, running or home workouts all count.', category: 'health', type: 'MONTHLY', priority: 'MEDIUM', startDate: mStart, targetDate: mEnd, progress: 75, status: 'IN_PROGRESS', parentGoalId: fitnessGoal });

  // ---------- Tasks ----------
  const ws = startOfWeek(t, weekStartsOn);
  addTask(t, 'Complete project documentation', 'work', 'HIGH', 90, 'MORNING', { focus: true, start: '09:00', goalId: projectGoal, description: 'Architecture overview, setup guide and API notes.' });
  addTask(t, 'Exercise for 30 minutes', 'health', 'MEDIUM', 30, 'MORNING', { done: true, start: '07:00', goalId: fitnessGoal });
  addTask(t, 'Study Java Spring Security', 'study', 'HIGH', 60, 'AFTERNOON', { done: true, start: '13:00', goalId: javaGoal, description: 'Module 6: JWT authentication filter.' });
  addTask(t, 'Practice English listening', 'study', 'MEDIUM', 30, 'AFTERNOON', { done: true, goalId: englishGoal });
  addTask(t, 'Pay the electricity bill', 'finance', 'LOW', 10, 'ANYTIME');
  addTask(t, 'Read 20 pages of a book', 'personal', 'MEDIUM', 30, 'EVENING');
  addTask(t, 'Review weekly goals', 'personal', 'LOW', 15, 'EVENING');
  addTask(t, 'Plan tomorrow', 'personal', 'LOW', 10, 'EVENING');

  const tm = addDays(t, 1);
  addTask(tm, 'Refactor the authentication module', 'work', 'HIGH', 120, 'MORNING', { focus: true, goalId: javaGoal });
  addTask(tm, 'Call parents', 'family', 'MEDIUM', 20, 'EVENING');
  addTask(tm, 'Gym: upper body', 'health', 'MEDIUM', 45, 'AFTERNOON', { goalId: fitnessGoal });

  addTask(addDays(t, -1), 'Book a dentist appointment', 'health', 'MEDIUM', 10, 'ANYTIME');
  addTask(null, 'Prepare monthly budget review', 'finance', 'MEDIUM', 45, 'ANYTIME', { weekStart: ws });
  addTask(null, 'Update CV with recent projects', 'work', 'LOW', 60, 'ANYTIME', { weekStart: ws });
  addTask(null, 'Research a better office chair', 'personal', 'LOW', 30, 'ANYTIME');

  // History for the last two weeks, so charts have real data behind them.
  const pool: [string, CategoryId, Priority, number, TimeBlock][] = [
    ['Answer team emails', 'work', 'MEDIUM', 30, 'MORNING'],
    ['Code review for the payments service', 'work', 'HIGH', 60, 'MORNING'],
    ['Spring Security: watch lesson', 'study', 'HIGH', 45, 'AFTERNOON'],
    ['English podcast episode', 'study', 'MEDIUM', 30, 'AFTERNOON'],
    ['Evening run', 'health', 'MEDIUM', 40, 'EVENING'],
    ['Read 20 pages', 'personal', 'LOW', 30, 'EVENING'],
    ['Track expenses', 'finance', 'LOW', 15, 'ANYTIME'],
    ['Write project notes', 'development', 'MEDIUM', 45, 'AFTERNOON'],
    ['Video call with family', 'family', 'MEDIUM', 30, 'EVENING'],
  ];
  for (let d = 13; d >= 2; d--) {
    const date = addDays(t, -d);
    const count = 4 + Math.floor(rand() * 3);
    const rate = 0.45 + rand() * 0.5;
    const picks = [...pool].sort(() => rand() - 0.5).slice(0, count);
    picks.forEach(([title, cat, pr, dur, block], i) =>
      addTask(date, title, cat, pr, dur, block, { done: rand() < rate, focus: i === 0 }),
    );
  }
  // Older unfinished history items are deferred rather than overdue, so the demo isn't noisy.
  for (const p of planItems) {
    const task = tasks.find((x) => x.id === p.taskId)!;
    if (p.date < addDays(t, -1) && task.status === 'PENDING') task.status = 'DEFERRED';
  }

  // ---------- Habits ----------
  const habits: Habit[] = [
    { id: uid(), title: 'Exercise', description: 'Any workout of 30 minutes or more.', category: 'health', frequency: 'WEEKLY', targetPerWeek: 3, icon: '🏃', isActive: true, createdAt: at(addDays(t, -60)) },
    { id: uid(), title: 'Read a book', description: '20 pages a day.', category: 'personal', frequency: 'DAILY', targetPerWeek: 7, icon: '📖', isActive: true, createdAt: at(addDays(t, -60)) },
    { id: uid(), title: 'Drink water', description: '2 liters through the day.', category: 'health', frequency: 'DAILY', targetPerWeek: 7, icon: '💧', isActive: true, createdAt: at(addDays(t, -60)) },
    { id: uid(), title: 'Study English', description: 'Listening, speaking or vocabulary.', category: 'study', frequency: 'WEEKLY', targetPerWeek: 5, icon: '🗣️', isActive: true, createdAt: at(addDays(t, -60)) },
    { id: uid(), title: 'Wake up early', description: 'Up before 6:30.', category: 'personal', frequency: 'WEEKLY', targetPerWeek: 5, icon: '⏰', isActive: true, createdAt: at(addDays(t, -60)) },
  ];
  const probs = [0.45, 0.78, 0.85, 0.7, 0.66];
  const habitLogs: HabitLog[] = [];
  habits.forEach((h, hi) => {
    for (let d = 55; d >= 1; d--) {
      const date = addDays(t, -d);
      if (rand() < probs[hi]) habitLogs.push({ id: uid(), habitId: h.id, date, completed: true, completedAt: at(date, 8), createdAt: at(date, 8) });
    }
  });
  [0, 2].forEach((hi) => habitLogs.push({ id: uid(), habitId: habits[hi].id, date: t, completed: true, completedAt: at(t, 8), createdAt: at(t, 8) }));

  // ---------- Journal & reflections ----------
  const journal: JournalEntry[] = [
    { id: uid(), type: 'DAILY', title: 'A Productive Day', content: 'Today I focused on my priorities, completed several important tasks, and made progress toward my goals.', date: addDays(t, -1), tags: ['focus', 'work'], category: 'personal', image: null, createdAt: at(addDays(t, -1), 21), updatedAt: at(addDays(t, -1), 21) },
    { id: uid(), type: 'DAILY', title: 'Slow start, good finish', content: 'The morning was scattered — too many messages before I started real work. After lunch I closed notifications and finished the API tests in one go. Note to self: protect the first hour.', date: addDays(t, -4), tags: ['energy', 'lesson'], category: 'work', image: null, createdAt: at(addDays(t, -4), 22), updatedAt: at(addDays(t, -4), 22) },
    { id: uid(), type: 'MEMORY', title: 'Finished my first 10 km race', content: 'Crossed the line in 58 minutes. A year ago I could not run 2 km without stopping.', date: addDays(t, -24), tags: ['running', 'milestone'], category: 'health', image: null, createdAt: at(addDays(t, -24), 18), updatedAt: at(addDays(t, -24), 18) },
  ];
  const reflections: DailyReflection[] = [
    { id: uid(), date: addDays(t, -1), mood: 'good', energyLevel: 4, biggestAchievement: 'Finished the JWT filter and its tests.', improvement: 'Start deep work before checking messages.', lessonLearned: 'Small, focused sessions beat one long unfocused afternoon.', tomorrowFocus: 'Project documentation.', createdAt: at(addDays(t, -1), 21), updatedAt: at(addDays(t, -1), 21) },
    { id: uid(), date: addDays(t, -2), mood: 'okay', energyLevel: 3, biggestAchievement: 'Kept my evening run despite rain.', improvement: 'Go to bed earlier.', lessonLearned: 'Rest matters as much as effort.', tomorrowFocus: 'Spring Security module 6.', createdAt: at(addDays(t, -2), 21), updatedAt: at(addDays(t, -2), 21) },
  ];

  const activities: Activity[] = [
    { id: uid(), title: 'Helped a colleague debug a deployment issue', description: 'Turned out to be a missing environment variable.', category: 'work', date: t, duration: 30, createdAt: at(t, 11) },
    { id: uid(), title: 'Read an article on database indexing', description: '', category: 'study', date: t, duration: 20, createdAt: at(t, 12) },
    { id: uid(), title: 'Fixed the kitchen tap', description: '', category: 'personal', date: addDays(t, -1), duration: 40, createdAt: at(addDays(t, -1), 19) },
    { id: uid(), title: 'Learned IntelliJ refactoring shortcuts', description: 'Extract method, inline variable, change signature.', category: 'development', date: addDays(t, -3), duration: 15, createdAt: at(addDays(t, -3), 16) },
  ];

  const inbox: InboxItem[] = [
    { id: uid(), title: 'Look into a PostgreSQL performance course', description: '', type: 'TASK_IDEA', processed: false, processedAs: null, createdAt: at(t, 8) },
    { id: uid(), title: 'Template for a Sunday weekly review', description: 'Wins, misses, next week’s three priorities.', type: 'IDEA', processed: false, processedAs: null, createdAt: at(addDays(t, -1), 20) },
    { id: uid(), title: 'Gift idea for mom’s birthday', description: 'She mentioned a good pair of gardening gloves.', type: 'REMINDER', processed: false, processedAs: null, createdAt: at(addDays(t, -2), 9) },
  ];

  return { tasks, planItems, goals, milestones, habits, habitLogs, journal, reflections, activities, inbox };
}
