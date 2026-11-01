'use client';

export type RagCitationItem = {
  index: number;
  sourceType: string;
  excerpt: string;
};

export function RagCitationList({ citations }: { citations?: RagCitationItem[] }) {
  if (!citations?.length) return null;
  return (
    <div className="border-t border-slate-200 pt-3 mt-3">
      <p className="text-xs font-medium text-slate-500 mb-2">منابع بازیابی‌شده (RAG)</p>
      <ul className="text-xs text-slate-600 space-y-2 list-none">
        {citations.map((c) => (
          <li key={c.index} className="bg-slate-50 rounded-lg p-2">
            <span className="font-mono text-slate-500">[{c.index}]</span>{' '}
            <span className="text-slate-700">{c.sourceType}</span>
            <span className="block mt-1 text-slate-600 leading-relaxed">{c.excerpt}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AiStatusHint({
  provider,
  mock,
}: {
  provider?: string;
  mock?: boolean;
}) {
  if (mock || provider === 'none') {
    return (
      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mb-3">
        حالت نمایشی — کلید GapGPT/Google را در env یا تنظیمات AI فعال کنید.
      </p>
    );
  }
  if (provider) {
    return (
      <p className="text-xs text-slate-500 mb-3">
        Provider: <span className="font-medium text-slate-700">{provider}</span>
      </p>
    );
  }
  return null;
}
