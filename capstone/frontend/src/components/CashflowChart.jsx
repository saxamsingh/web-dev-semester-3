import { useState, useId } from 'react';
import { formatCurrency } from '../lib/format';

/**
 * Clean dual-mode 6-Month Cashflow SVG chart (Curve & Bars) with zero chart library overhead.
 */
export default function CashflowChart({
  data = [],
  currency = 'INR',
  loading = false,
  defaultMode = 'spline',
}) {
  const gradId = useId().replace(/:/g, '');
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [mode, setMode] = useState(defaultMode); // 'spline' | 'bars'

  if (loading) {
    return <div className="h-[264px] w-full rounded-2xl bg-white/[0.03] animate-pulse" />;
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-[264px] flex items-center justify-center text-xs text-[#656E78]">
        Record transactions to generate your 6-month cashflow curve.
      </div>
    );
  }

  const W = 720;
  const H = 264;
  const padL = 56;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxVal = Math.max(
    1000,
    ...data.flatMap((d) => [Number(d.income || 0), Number(d.expense || 0)])
  );
  const yCeiling = Math.ceil((maxVal * 1.18) / 10000) * 10000 || maxVal * 1.15;

  const xFor = (i) =>
    data.length === 1 ? padL + innerW / 2 : padL + (i / (data.length - 1)) * innerW;
  const yFor = (val) => padT + innerH - (Math.max(0, Number(val || 0)) / yCeiling) * innerH;
  const bottomY = padT + innerH;

  const buildSmoothLine = (pts) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const incomePts = data.map((d, i) => ({ x: xFor(i), y: yFor(d.income), raw: d }));
  const expensePts = data.map((d, i) => ({ x: xFor(i), y: yFor(d.expense), raw: d }));
  const incomeLine = buildSmoothLine(incomePts);
  const expenseLine = buildSmoothLine(expensePts);
  const incomeArea = `${incomeLine} L ${incomePts[incomePts.length - 1].x} ${bottomY} L ${incomePts[0].x} ${bottomY} Z`;
  const expenseArea = `${expenseLine} L ${expensePts[expensePts.length - 1].x} ${bottomY} L ${expensePts[0].x} ${bottomY} Z`;

  const yTicks = [0, 0.33, 0.66, 1].map((ratio) => ({
    val: Math.round(yCeiling * ratio),
    y: padT + innerH * (1 - ratio),
  }));

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const activeX = hoveredIdx !== null ? xFor(hoveredIdx) : null;

  return (
    <div className="relative w-full select-none">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-4 text-xs font-medium text-[#98A2AD]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#7AE3B6]" />
            Inflow
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F06449]" />
            Outflow
          </span>
        </div>

        <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-[#0A0C0F] border border-white/[0.08] text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMode('spline')}
            className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
              mode === 'spline' ? 'bg-white text-[#08090B]' : 'text-[#98A2AD] hover:text-white'
            }`}
          >
            Curve
          </button>
          <button
            type="button"
            onClick={() => setMode('bars')}
            className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
              mode === 'bars' ? 'bg-white text-[#08090B]' : 'text-[#98A2AD] hover:text-white'
            }`}
          >
            Bars
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="6-month cashflow comparison chart"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id={`mint-area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7AE3B6" stopOpacity="0.26" />
            <stop offset="85%" stopColor="#7AE3B6" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#7AE3B6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`coral-area-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F06449" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#F06449" stopOpacity="0" />
          </linearGradient>
          <pattern
            id={`hatch-${gradId}`}
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(240,100,73,0.45)" strokeWidth="2.4" />
          </pattern>
        </defs>

        {yTicks.map((t, idx) => (
          <g key={idx}>
            <line
              x1={padL}
              x2={W - padR}
              y1={t.y}
              y2={t.y}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 4"
            />
            <text
              x={padL - 10}
              y={t.y + 4}
              textAnchor="end"
              fill="#656E78"
              fontSize="10.5"
              fontFamily="JetBrains Mono, monospace"
            >
              {formatCurrency(t.val, currency, { compact: true })}
            </text>
          </g>
        ))}

        {mode === 'spline' ? (
          <>
            <path d={incomeArea} fill={`url(#mint-area-${gradId})`} />
            <path d={expenseArea} fill={`url(#coral-area-${gradId})`} />
            <path
              d={incomeLine}
              fill="none"
              stroke="#7AE3B6"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d={expenseLine}
              fill="none"
              stroke="#F06449"
              strokeWidth="2.3"
              strokeLinecap="round"
            />

            {activeX !== null && (
              <line
                x1={activeX}
                x2={activeX}
                y1={padT}
                y2={bottomY}
                stroke="rgba(255,255,255,0.22)"
                strokeDasharray="3 3"
              />
            )}

            {data.map((d, i) => {
              const ix = incomePts[i].x;
              const iy = incomePts[i].y;
              const ey = expensePts[i].y;
              const isHovered = hoveredIdx === i;
              const colW = innerW / Math.max(1, data.length);
              return (
                <g key={d.monthKey}>
                  <text
                    x={ix}
                    y={H - 8}
                    textAnchor="middle"
                    fill={isHovered ? '#F4F6F8' : '#7E8894'}
                    fontSize="11"
                    fontWeight={isHovered ? '600' : '500'}
                  >
                    {d.label}
                  </text>
                  <circle
                    cx={ix}
                    cy={iy}
                    r={isHovered ? 6 : 3.6}
                    fill="#08090B"
                    stroke="#7AE3B6"
                    strokeWidth={isHovered ? 2.6 : 2}
                  />
                  <circle
                    cx={ix}
                    cy={ey}
                    r={isHovered ? 5.5 : 3.2}
                    fill="#08090B"
                    stroke="#F06449"
                    strokeWidth={isHovered ? 2.4 : 1.8}
                  />
                  <rect
                    x={ix - colW / 2}
                    y={padT}
                    width={colW}
                    height={innerH + 24}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredIdx(i)}
                  />
                </g>
              );
            })}
          </>
        ) : (
          data.map((d, i) => {
            const slotW = innerW / data.length;
            const centerX = padL + slotW * i + slotW / 2;
            const barW = Math.min(26, slotW * 0.28);
            const incH = Math.max(4, bottomY - yFor(d.income));
            const expH = Math.max(4, bottomY - yFor(d.expense));
            const isHovered = hoveredIdx === i;
            return (
              <g
                key={d.monthKey}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
              >
                <rect
                  x={centerX - barW - 3}
                  y={bottomY - incH}
                  width={barW}
                  height={incH}
                  rx={6}
                  fill={isHovered ? '#98F0CB' : '#7AE3B6'}
                  className="transition-colors duration-150"
                />
                <rect
                  x={centerX + 3}
                  y={bottomY - expH}
                  width={barW}
                  height={expH}
                  rx={6}
                  fill={`url(#hatch-${gradId})`}
                  stroke="#F06449"
                  strokeWidth="1.4"
                />
                <text
                  x={centerX}
                  y={H - 8}
                  textAnchor="middle"
                  fill={isHovered ? '#F4F6F8' : '#7E8894'}
                  fontSize="11"
                  fontWeight={isHovered ? '600' : '500'}
                >
                  {d.label}
                </text>
                <rect
                  x={padL + slotW * i}
                  y={padT}
                  width={slotW}
                  height={innerH + 24}
                  fill="transparent"
                />
              </g>
            );
          })
        )}
      </svg>

      {activePoint && hoveredIdx !== null && (
        <div
          className="pointer-events-none absolute top-11 z-20 px-3.5 py-2.5 rounded-xl bg-[#0B0D11]/95 border border-white/15 text-xs shadow-2xl backdrop-blur-md min-w-[172px]"
          style={{
            left:
              hoveredIdx >= data.length - 2
                ? 'auto'
                : `${Math.min(68, (hoveredIdx / Math.max(1, data.length - 1)) * 68 + 12)}%`,
            right: hoveredIdx >= data.length - 2 ? '24px' : 'auto',
          }}
        >
          <p className="font-semibold text-[#F4F6F8] mb-1.5">{activePoint.label}</p>
          <div className="space-y-1 font-mono-num">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#98A2AD] flex items-center gap-1.5 font-sans">
                <span className="w-2 h-2 rounded-full bg-[#7AE3B6]" /> Inflow
              </span>
              <span className="text-[#7AE3B6] font-semibold">
                {formatCurrency(activePoint.income, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#98A2AD] flex items-center gap-1.5 font-sans">
                <span className="w-2 h-2 rounded-full bg-[#F06449]" /> Outflow
              </span>
              <span className="text-[#F06449] font-semibold">
                {formatCurrency(activePoint.expense, currency)}
              </span>
            </div>
            <div className="pt-1 mt-1 border-t border-white/10 flex items-center justify-between gap-4">
              <span className="text-[#98A2AD] font-sans">Net Saved</span>
              <span className="text-[#F4F6F8] font-semibold">
                {formatCurrency(activePoint.net, currency, { signed: true })}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
