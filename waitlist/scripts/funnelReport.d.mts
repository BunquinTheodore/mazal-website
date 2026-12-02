export type FunnelCount = { source: string; event: string; count: number };
export function totalsBySource(rows: unknown): Map<string, { start: number; gate: number; result: number; confirmed: number }>;
export function formatFunnelReport(funnelRows: unknown, checkRows: unknown): string;
