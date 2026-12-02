import { useState } from 'react';
import { formatCurrency } from '../lib/format';

/**
 * Inspired by Metric Flow (Image 2) & Numora (Image 3):
 * Daily Spending Activity Heatmap with hatched zero-spend tiles and glowing intensity cells.
 */
export default function SpendingHeatmap({ dailySpending = [], month = '', currency = 'INR' }) {
  const [hoveredDay, setHoveredDay] = useState(null);

  const [y, m] = (month || '2026-11').split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();

  const dayMap = new Map(dailySpending.map((d) => [d.day, d]));
  const maxDaySpend = Math.max(1, ...dailySpending.map((d) => d.amount));

  const cells = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const entry = dayMap.get(day);
    const amount = entry?.amount || 0;
    const ratio = amount / maxDaySpend;
    let level = 0;
    if (amount > 0) {
      if (ratio >= 0.72) level = 4;
      else if (ratio >= 0.42) level = 3;
      else if (ratio >= 0.18) level = 2;
      else level = 1;
    }
    return { day, amount, count: entry?.count || 0, level };
  });

  const levelClasses = {
    0: 'bg-[#171A20] hatched-cell border-white/[0.05] text-[#555E68]',
    1: 'bg-[#12362B] border-[#1D5443] text-[#8CE6C0]',
    2: 'bg-[#1B5C47] border-[#2C8266] text-[#D7FAEA]',
    3: 'bg-[#E56B4E]/80 border-[#F07E63] text-white',
    4: 'bg-[#F06449] border-[#FF947D] text-white shadow-[0_0_12px_rgba(240,100,73,0.45)]',
  };

  const activeCell = hoveredDay ? cells[hoveredDay - 1] : null;

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs text-[#98A2AD]">
          {activeCell ? (
            <>
              Day <strong className="font-mono-num text-[#F4F6F8]">{activeCell.day}</strong> ·{' '}
              <strong className="font-mono-num text-[#7AE3B6]">
                {formatCurrency(activeCell.amount, currency)}
              </strong>{' '}
              ({activeCell.count} {activeCell.count === 1 ? 'tx' : 'txs'})
            </>
          ) : (
            'Hover any day tile to inspect spend intensity'
          )}
        </span>

        <div className="flex items-center gap-1 text-[10px] text-[#656E78]">
          <span>Low</span>
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#171A20] hatched-cell border border-white/10" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#12362B]" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#1B5C47]" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#F06449]" />
          <span>Peak</span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell) => (
          <button
            key={cell.day}
            type="button"
            onMouseEnter={() => setHoveredDay(cell.day)}
            onMouseLeave={() => setHoveredDay(null)}
            onFocus={() => setHoveredDay(cell.day)}
            className={`aspect-square rounded-lg border text-[10px] font-mono-num font-medium flex items-center justify-center transition-transform hover:scale-110 cursor-default ${levelClasses[cell.level]}`}
            aria-label={`Day ${cell.day}: ${formatCurrency(cell.amount, currency)}`}
          >
            {cell.day}
          </button>
        ))}
      </div>
    </div>
  );
}
