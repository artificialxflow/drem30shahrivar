'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import type { AdminSearchHit } from '@/lib/admin/adminQuickSearch';

export function AdminGlobalSearch({ className = '' }: { className?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AdminSearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(() => {
      fetch(`/api/admin/search?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((d) => setResults(d.results || []))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 280);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQuery('');
    setResults([]);
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && results[0]) {
      e.preventDefault();
      go(results[0].href);
    }
    if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="جستجو در پنل…"
        className="w-full bg-slate-100 border-none rounded-lg py-2 pr-10 pl-4 text-sm focus:ring-2 focus:ring-primary/20"
        aria-label="جستجوی سراسری پنل"
        autoComplete="off"
      />
      {open && query.trim().length >= 2 ? (
        <div className="absolute z-50 top-full mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto">
          {loading ? (
            <p className="text-xs text-slate-500 p-3">در حال جستجو…</p>
          ) : results.length === 0 ? (
            <p className="text-xs text-slate-500 p-3">نتیجه‌ای نیست</p>
          ) : (
            <ul>
              {results.map((r) => (
                <li key={`${r.type}-${r.href}-${r.label}`}>
                  <button
                    type="button"
                    className="w-full text-right px-3 py-2.5 text-sm hover:bg-slate-50 flex flex-col gap-0.5"
                    onClick={() => go(r.href)}
                  >
                    <span className="font-medium text-slate-800">{r.label}</span>
                    {r.hint ? <span className="text-[11px] text-slate-500">{r.hint}</span> : null}
                    <span className="text-[10px] text-slate-400">{r.type === 'page' ? 'صفحه' : 'کاربر'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}