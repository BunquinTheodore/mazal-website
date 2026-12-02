/**
 * Pure formatting for the funnel report, kept apart from the file reading so it can be tested.
 * Input is plain rows: funnel counters ({ source, event, count }) and saved Money Check rows ({ source, confirmed }).
 * Only source tags and numbers are ever printed. No address, name or income is read, let alone shown.
 */
const STEPS = ['start', 'gate', 'result', 'confirmed'];

const isRow = (row) => typeof row === 'object' && row !== null;
const isCount = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;

/** Sums the counters per source and step, skipping anything that is not a well formed row. */
export function totalsBySource(rows) {
  const totals = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!isRow(row) || typeof row.source !== 'string' || !STEPS.includes(row.event) || !isCount(row.count)) continue;
    const entry = totals.get(row.source) ?? { start: 0, gate: 0, result: 0, confirmed: 0 };
    totals.set(row.source, { ...entry, [row.event]: entry[row.event] + row.count });
  }
  return totals;
}

const percent = (value, previous) => (previous > 0 ? `${Math.round((value / previous) * 100)}%` : 'n/a');

function lineFor(label, t) {
  return [
    label,
    String(t.start),
    String(t.gate),
    percent(t.gate, t.start),
    String(t.result),
    percent(t.result, t.gate),
    String(t.confirmed),
    percent(t.confirmed, t.result),
  ];
}

const HEADER = ['Source', 'Start', 'Gate', '%', 'Result', '%', 'Confirmed', '%'];

function align(lines) {
  const widths = HEADER.map((_, i) => Math.max(...lines.map((line) => line[i].length)));
  return lines.map((line) => line.map((cell, i) => (i === 0 ? cell.padEnd(widths[i]) : cell.padStart(widths[i]))).join('  ').trimEnd());
}

/** Saved leads per source, and how many of them confirmed their address. */
function leadLines(checkRows) {
  const leads = new Map();
  for (const row of Array.isArray(checkRows) ? checkRows : []) {
    if (!isRow(row)) continue;
    const source = typeof row.source === 'string' && row.source ? row.source : 'direct';
    const entry = leads.get(source) ?? { saved: 0, confirmed: 0 };
    leads.set(source, { saved: entry.saved + 1, confirmed: entry.confirmed + (row.confirmed === 'yes' ? 1 : 0) });
  }
  return [...leads].sort(([a], [b]) => a.localeCompare(b)).map(([source, e]) => `  ${source}: ${e.saved} saved, ${e.confirmed} confirmed`);
}

/**
 * Percentages are each step against the step before it. Result counts new leads only (a retake of the quiz
 * by a known address is not counted again), so Confirmed over Result compares like with like.
 */
export function formatFunnelReport(funnelRows, checkRows) {
  const totals = totalsBySource(funnelRows);
  if (totals.size === 0) return 'No funnel data yet.';
  const sources = [...totals].sort(([a, x], [b, y]) => y.start - x.start || a.localeCompare(b));
  const sum = { start: 0, gate: 0, result: 0, confirmed: 0 };
  for (const [, t] of sources) STEPS.forEach((step) => (sum[step] += t[step]));
  const lines = align([HEADER, ...sources.map(([source, t]) => lineFor(source, t)), lineFor('Total', sum)]);
  const leads = leadLines(checkRows);
  const parts = [lines.join('\n')];
  if (leads.length) parts.push('', 'Saved Money Check rows by source:', ...leads);
  return parts.join('\n');
}
