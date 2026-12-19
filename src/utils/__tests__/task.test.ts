import { describe, expect, it } from 'vitest';
import { Task } from '../../types';
import {
  formatTaskDate,
  isOverdueTask,
  isValidTaskDate,
  normalizeTaskTime,
  sortTasks,
  taskDateKey,
} from '../task';

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Task',
  folder: 'Pribadi',
  time: '09.00',
  priority: 'medium',
  notes: '',
  dueDate: null,
  completed: false,
  ...overrides,
});

describe('task utils', () => {
  it('normalizes and validates task time', () => {
    expect(normalizeTaskTime('9:5')).toBeNull();
    expect(normalizeTaskTime('9.05')).toBe('09.05');
    expect(normalizeTaskTime(' 23:59 ')).toBe('23.59');
    expect(normalizeTaskTime('24.00')).toBeNull();
    expect(normalizeTaskTime('12.60')).toBeNull();
    expect(normalizeTaskTime('abc')).toBeNull();
  });

  it('validates calendar dates', () => {
    expect(isValidTaskDate('2026-12-20')).toBe(true);
    expect(isValidTaskDate('2026-02-30')).toBe(false);
    expect(isValidTaskDate('20-12-2026')).toBe(false);
    expect(isValidTaskDate(null)).toBe(false);
  });

  it('formats relative dates consistently', () => {
    expect(formatTaskDate(null, 'en')).toBe('No date');
    expect(formatTaskDate(null, 'id')).toBe('Tanpa tanggal');
    expect(formatTaskDate(taskDateKey(), 'en')).toBe('Today');
    expect(formatTaskDate(taskDateKey(), 'id')).toBe('Hari ini');
    expect(formatTaskDate(taskDateKey(1), 'en')).toBe('Tomorrow');
    expect(formatTaskDate(taskDateKey(1), 'id')).toBe('Besok');
  });

  it('detects overdue incomplete tasks', () => {
    const yesterday = taskDateKey(-1);
    expect(isOverdueTask(makeTask({ dueDate: yesterday }))).toBe(true);
    expect(isOverdueTask(makeTask({ dueDate: yesterday, completed: true }))).toBe(false);
    expect(isOverdueTask(makeTask({ dueDate: taskDateKey() }))).toBe(false);
    expect(isOverdueTask(makeTask({ dueDate: null }))).toBe(false);
  });

  it('sorts active tasks by date, priority, and time', () => {
    const tasks = [
      makeTask({ id: 'done', completed: true, dueDate: '2026-01-01' }),
      makeTask({ id: 'today-low', dueDate: taskDateKey(), priority: 'low', time: '08.00' }),
      makeTask({ id: 'today-high', dueDate: taskDateKey(), priority: 'high', time: '10.00' }),
      makeTask({ id: 'today-high-early', dueDate: taskDateKey(), priority: 'high', time: '07.00' }),
      makeTask({ id: 'no-date', dueDate: null }),
    ];
    expect(sortTasks(tasks).map((task) => task.id)).toEqual([
      'today-high-early',
      'today-high',
      'today-low',
      'no-date',
      'done',
    ]);
  });
});
