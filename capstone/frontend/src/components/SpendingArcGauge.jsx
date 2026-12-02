import { useState } from 'react';
import { formatCurrency } from '../lib/format';

const ARC_PALETTE = ['#7AE3B6', '#60A5FA', '#C084FC', '#F06449', '#F5B041'];

export default function SpendingArcGauge({ items = [], totalExpense = 0, currency = 'INR' }) {
  const [activeIdx, setActiveIdx] = useState(null);

  const topItems = items.slice(0, 4);
  const topSum = topItems.reduce((s, i) => s + i.amount, 0);
  const otherAmount = Math.max(0, totalExpense - topSum);
  const segments =
    otherAmount > 0 && topItems.length >= 4
      ? [
          ...topItems.slice(0, 3),
          {
            category: 'Other',
            amount: otherAmount + topItems[3].amount,
            share: Math.round(
              ((otherAmount + topItems[3].amount) / Math.max(1, totalExpense)) * 100
            ),
          },
        ]
      : topItems;

  const r = 82;
  const cx = 110;
  const cy = 100;
  const semiCircumference = Math.PI * r;
  const gapPx = 7;

  let cursor = 0;
  const computedSegments = segments.map((seg, idx) => {
    const frac = totalExpense > 0 ? seg.amount / totalExpense : 0;
    const rawLen = Math.max(8, frac * semiCircumference - gapPx);
    const offset = cursor;
    cursor += frac * semiCircumference;
    return {
      ...seg,
      color: ARC_PALETTE[idx % ARC_PALETTE.length],
      len: rawLen,
      offset,
    };
  });

  const activeSeg = activeIdx !== null ? computedSegments[activeIdx] : null;

  return (
    <div>
      <div className="relative flex flex-col items-center">
        <svg viewBox="0 0 220 116" className="w-full max-w-[235px] overflow-visible">
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="10"
            strokeLinecap="round"
          />

          <path
            d={`M ${cx - 32} ${cy - 36} A 48 48 0 0 1 ${cx + 32} ${cy - 36} L ${cx + 18} ${cy - 18} A 26 26 0 0 0 ${cx - 18} ${cy - 18} Z`}
            fill="rgba(255,255,255,0.05)"
          />

          {computedSegments.map((seg, idx) => {
            const isActive = activeIdx === idx;
            return (
              <path
                key={seg.category}
                d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                fill="none"
                stroke={seg.color}
                strokeWidth={isActive ? 12.5 : 9.5}
                strokeLinecap="round"
                strokeDasharray={`${seg.len} ${semiCircumference * 2}`}
                strokeDashoffset={-seg.offset}
                style={{ opacity: activeIdx === null || isActive ? 1 : 0.35 }}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
              />
            );
          })}
        </svg>

        <div className="-mt-11 text-center">
          <p className="font-mono-num text-xl font-bold text-[#F4F6F8]">
            {formatCurrency(activeSeg ? activeSeg.amount : totalExpense, currency)}
          </p>
          <p className="text-[11px] text-[#98A2AD] mt-0.5 truncate max-w-[160px]">
            {activeSeg ? `${activeSeg.category} (${activeSeg.share}%)` : 'Total monthly spend'}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {computedSegments.length === 0 ? (
          <p className="text-xs text-[#656E78] text-center py-4">No expenses this month.</p>
        ) : (
          computedSegments.map((seg, idx) => (
            <div
              key={seg.category}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg transition-colors cursor-default ${
                activeIdx === idx ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-[#D2D8DF] font-medium truncate">{seg.category}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono-num">
                <span className="text-[#656E78]">{seg.share}%</span>
                <span className="text-[#F4F6F8] font-semibold">
                  {formatCurrency(seg.amount, currency)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
