import { Priority, Task } from '../types';

const priorityWeight: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function taskDateKey(daysFromToday = 0) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysFromToday);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function normalizeTaskTime(value: string) {
  const match = value.trim().replace(':', '.').match(/^(\d{1,2})\.(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, '0')}.${String(minutes).padStart(2, '0')}`;
}

export function isValidTaskDate(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function formatTaskDate(dueDate: string | null, language: 'id' | 'en') {
  if (!dueDate) return language === 'en' ? 'No date' : 'Tanpa tanggal';
  const today = taskDateKey();
  if (dueDate === today) return language === 'en' ? 'Today' : 'Hari ini';
  if (dueDate === taskDateKey(1)) return language === 'en' ? 'Tomorrow' : 'Besok';

  const [year, month, day] = dueDate.split('-').map(Number);
  if (!year || !month || !day) return dueDate;
  return new Date(year, month - 1, day).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

export function isOverdueTask(task: Task) {
  return Boolean(task.dueDate && task.dueDate < taskDateKey() && !task.completed);
}

export function sortTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
    const aDate = a.dueDate ?? '9999-12-31';
    const bDate = b.dueDate ?? '9999-12-31';
    if (aDate !== bDate) return aDate.localeCompare(bDate);
    const priority = priorityWeight[a.priority] - priorityWeight[b.priority];
    if (priority !== 0) return priority;
    return a.time.localeCompare(b.time);
  });
}
