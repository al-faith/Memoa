import { describe, expect, it, vi } from 'vitest';
import {
  DRAWING_VIEWBOX_HEIGHT,
  DRAWING_VIEWBOX_WIDTH,
  MAX_CHECKLIST_ITEMS,
  MAX_DRAWING_POINTS,
  MAX_DRAWING_STROKES,
  MAX_LIST_ITEMS,
  MAX_MEMO_BLOCKS,
  MAX_TABLE_COLS,
  MAX_TABLE_ROWS,
  checklistFromBlocks,
  drawingPathFromPoints,
  drawingPointFromTouch,
  normalizeMemoBlocks,
} from '../memoBlocks';

vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));

describe('drawing helpers', () => {
  it('maps touches into the fixed drawing viewBox', () => {
    expect(drawingPointFromTouch(100, 50, 200, 100)).toEqual({ x: 160, y: 82 });
    expect(drawingPointFromTouch(-20, 500, 200, 100)).toEqual({ x: 0, y: DRAWING_VIEWBOX_HEIGHT });
    expect(drawingPointFromTouch(500, -10, 200, 100)).toEqual({ x: DRAWING_VIEWBOX_WIDTH, y: 0 });
  });

  it('returns origin for zero-sized layouts', () => {
    expect(drawingPointFromTouch(10, 10, 0, 100)).toEqual({ x: 0, y: 0 });
    expect(drawingPointFromTouch(10, 10, 100, 0)).toEqual({ x: 0, y: 0 });
  });

  it('serializes points into an SVG path', () => {
    expect(drawingPathFromPoints([])).toBe('');
    expect(drawingPathFromPoints([{ x: 1, y: 2 }])).toBe('M 1.0 2.0 L 1.0 2.0');
    expect(drawingPathFromPoints([{ x: 1, y: 2 }, { x: 3.55, y: 4 }])).toBe('M 1.0 2.0 L 3.5 4.0');
  });
});

describe('normalizeMemoBlocks limits', () => {
  it('caps the number of blocks', () => {
    const input = Array.from({ length: MAX_MEMO_BLOCKS + 25 }, (_, index) => ({ type: 'text', text: `line ${index}` }));
    expect(normalizeMemoBlocks(input, '')).toHaveLength(MAX_MEMO_BLOCKS);
  });

  it('caps list and checklist items', () => {
    const list = normalizeMemoBlocks(
      [{ type: 'list', items: Array.from({ length: MAX_LIST_ITEMS + 10 }, (_, i) => ({ id: `i${i}`, text: `item ${i}` })) }],
      '',
    );
    expect(list[0].type).toBe('list');
    if (list[0].type === 'list') expect(list[0].items).toHaveLength(MAX_LIST_ITEMS);

    const checklist = normalizeMemoBlocks(
      [{ type: 'task', title: 'Todo', items: Array.from({ length: MAX_CHECKLIST_ITEMS + 10 }, (_, i) => ({ id: `i${i}`, text: `task ${i}`, completed: i % 2 === 0 })) }],
      '',
    );
    expect(checklist[0].type).toBe('task');
    if (checklist[0].type === 'task') expect(checklist[0].items).toHaveLength(MAX_CHECKLIST_ITEMS);
    expect(checklist[0].type === 'task' ? checklist[0].items[0].completed : false).toBe(true);
  });

  it('caps table rows and columns', () => {
    const rows = Array.from({ length: MAX_TABLE_ROWS + 5 }, () => Array.from({ length: MAX_TABLE_COLS + 4 }, () => 'cell'));
    const [table] = normalizeMemoBlocks([{ type: 'table', rows, hasHeader: true }], '');
    expect(table.type).toBe('table');
    if (table.type === 'table') {
      expect(table.rows).toHaveLength(MAX_TABLE_ROWS);
      expect(table.rows.every((row) => row.length === MAX_TABLE_COLS)).toBe(true);
    }
  });

  it('caps drawing strokes and points per stroke', () => {
    const strokes = Array.from({ length: MAX_DRAWING_STROKES + 5 }, () => ({
      color: '#000000',
      width: 3,
      points: Array.from({ length: MAX_DRAWING_POINTS + 20 }, (_, i) => ({ x: i, y: i })),
    }));
    const [drawing] = normalizeMemoBlocks([{ type: 'drawing', strokes }], '');
    expect(drawing.type).toBe('drawing');
    if (drawing.type === 'drawing') {
      expect(drawing.strokes).toHaveLength(MAX_DRAWING_STROKES);
      expect(drawing.strokes[0].points).toHaveLength(MAX_DRAWING_POINTS);
    }
  });

  it('clamps layout values into a safe range', () => {
    const [block] = normalizeMemoBlocks(
      [{ type: 'text', text: 'hello', x: -40, y: 99999, width: 400, height: 5 }],
      '',
    );
    expect(block.x).toBeGreaterThanOrEqual(0);
    expect(block.x).toBeLessThanOrEqual(100);
    expect(block.y).toBeGreaterThanOrEqual(0);
    expect(block.y).toBeLessThanOrEqual(20000);
    expect(block.width).toBeGreaterThanOrEqual(1);
    expect(block.height).toBeGreaterThanOrEqual(48);
  });

  it('extracts checklist items from task blocks', () => {
    const blocks = normalizeMemoBlocks(
      [{ type: 'task', title: 'Todo', items: [{ id: 'a', text: 'first', completed: true }] }],
      '',
    );
    expect(checklistFromBlocks(blocks)).toEqual([{ id: 'a', text: 'first', completed: true }]);
  });

  it('falls back to legacy excerpt block when input is empty', () => {
    const blocks = normalizeMemoBlocks([], 'hello world');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].type).toBe('text');
    if (blocks[0].type === 'text') expect(blocks[0].text).toBe('hello world');
  });
});
