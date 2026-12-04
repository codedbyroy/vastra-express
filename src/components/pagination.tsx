'use client';

import { useState, type ReactNode } from 'react';

export async function fetchAllPages<T>(loadPage: (page: number) => Promise<T[]>): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; page <= 1001; page++) {
    const batch = await loadPage(page);
    if (!Array.isArray(batch)) throw new Error('Invalid page response');
    items.push(...batch);
    if (batch.length < 100) return items;
  }
  throw new Error('Too many records to load');
}

export function PaginatedList<T>({ items, render, className }: { items: T[]; render: (item: T) => ReactNode; className: string }) {
  const [page, setPage] = useState(1);
  const count = Math.max(1, Math.ceil(items.length / 10));
  const current = Math.min(page, count);
  return <><div className={className}>{items.slice((current - 1) * 10, current * 10).map(render)}</div>{count > 1 && <nav aria-label="Pagination / पृष्ठ" className="mt-4 flex items-center justify-between gap-3"><button type="button" disabled={current <= 1} onClick={() => setPage(current - 1)} className="min-h-11 rounded-lg border px-4 font-bold disabled:opacity-50">Previous / पिछला</button><span aria-live="polite">Page / पृष्ठ {current} / {count}</span><button type="button" disabled={current >= count} onClick={() => setPage(current + 1)} className="min-h-11 rounded-lg border px-4 font-bold disabled:opacity-50">Next / अगला</button></nav>}</>;
}
