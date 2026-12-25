import { useMemo, useState } from "react";
import type {
    EnrolmentTrendItemProp,
    FeeTrendItemProp,
} from "../../types/dashboard";
import { formatGenderLabel, formatMoney } from "../../lib/formatters";

/* -----------------------------------------------------------------
 | Shared SVG color tokens — resolved from CSS vars so light/dark
 | and tenant branding flow through automatically.
 |-----------------------------------------------------------------*/

const SVG = {
    primary: "var(--primary)",
    primaryStrong: "var(--primary)",
    primarySoft: "color-mix(in oklab, var(--primary) 22%, transparent)",
    primaryFaint: "color-mix(in oklab, var(--primary) 2%, transparent)",
    card: "var(--card)",
    border: "var(--border)",
    muted: "var(--muted)",
    mutedFg: "var(--muted-foreground)",
    fg: "var(--foreground)",
    chart1: "var(--chart-1)",
    chart2: "var(--chart-2)",
    chart3: "var(--chart-3)",
    chart4: "var(--chart-4)",
    chart5: "var(--chart-5)",
} as const;

/* -----------------------------------------------------------------
 | FeeCollectionAreaLineChart
 |-----------------------------------------------------------------*/

interface FeeCollectionAreaLineChartProps {
    data: FeeTrendItemProp[];
    currencySymbol: string;
}

export function FeeCollectionAreaLineChart({
    data,
    currencySymbol,
}: FeeCollectionAreaLineChartProps) {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

    const width = 560;
    const height = 220;
    const padLeft = 52;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 32;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    const maxVal =
        Math.max(...data.map((d) => Math.max(d.invoiced, d.collected)), 1) *
        1.1;

    const xAt = (idx: number) =>
        data.length <= 1
            ? padLeft + chartW / 2
            : padLeft + (idx / (data.length - 1)) * chartW;
    const yAt = (val: number) => padTop + chartH - (val / maxVal) * chartH;

    const collectedPoints = data.map(
        (d, i) => `${xAt(i).toFixed(1)},${yAt(d.collected).toFixed(1)}`,
    );
    const invoicedPoints = data.map(
        (d, i) => `${xAt(i).toFixed(1)},${yAt(d.invoiced).toFixed(1)}`,
    );

    const collectedLine =
        data.length > 0 ? `M ${collectedPoints.join(" L ")}` : "";
    const collectedArea =
        data.length > 0
            ? `${collectedLine} L ${xAt(data.length - 1).toFixed(1)},${(padTop + chartH).toFixed(1)} L ${xAt(0).toFixed(1)},${(padTop + chartH).toFixed(1)} Z`
            : "";
    const invoicedLine =
        data.length > 0 ? `M ${invoicedPoints.join(" L ")}` : "";

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) =>
        Math.round(maxVal * ratio),
    );
    const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

    if (data.length === 0) {
        return (
            <div className="w-full py-12 text-center text-xs text-muted-foreground">
                No fee collection trend data returned for this period.
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span
                            className="w-3 h-0.5 inline-block"
                            style={{ backgroundColor: SVG.primary }}
                        />
                        Collected (area)
                    </span>
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                        <span
                            className="w-3 h-0 inline-block border-t-2 border-dashed"
                            style={{ borderColor: SVG.mutedFg }}
                        />
                        Invoiced (line)
                    </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-card-foreground h-5">
                    {activePoint ? (
                        <span>
                            {activePoint.label}:{" "}
                            {formatMoney(activePoint.collected, currencySymbol)}{" "}
                            /{" "}
                            {formatMoney(activePoint.invoiced, currencySymbol)}{" "}
                            (
                            {(
                                (activePoint.collected /
                                    Math.max(1, activePoint.invoiced)) *
                                100
                            ).toFixed(1)}
                            %)
                        </span>
                    ) : (
                        <span className="text-muted-foreground/70">
                            Hover chart to inspect month
                        </span>
                    )}
                </div>
            </div>

            <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-56 overflow-visible"
                role="img"
                aria-label="Fee collection trend combined line and area graph"
            >
                <defs>
                    <linearGradient
                        id="feeAreaFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                    >
                        <stop
                            offset="0%"
                            stopColor={SVG.primary}
                            stopOpacity="0.22"
                        />
                        <stop
                            offset="100%"
                            stopColor={SVG.primary}
                            stopOpacity="0.02"
                        />
                    </linearGradient>
                </defs>

                {ticks.map((tick) => {
                    const y = yAt(tick);
                    return (
                        <g key={tick}>
                            <line
                                x1={padLeft}
                                y1={y}
                                x2={width - padRight}
                                y2={y}
                                stroke={SVG.border}
                                strokeWidth={1}
                            />
                            <text
                                x={padLeft - 8}
                                y={y + 4}
                                textAnchor="end"
                                className="fill-muted-foreground text-[10px] font-mono tabular-nums"
                            >
                                {tick >= 1_000_000
                                    ? `${(tick / 1_000_000).toFixed(1)}M`
                                    : tick >= 1000
                                      ? `${Math.round(tick / 1000)}k`
                                      : tick}
                            </text>
                        </g>
                    );
                })}

                <path d={collectedArea} fill="url(#feeAreaFill)" />
                <path
                    d={invoicedLine}
                    fill="none"
                    stroke={SVG.mutedFg}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                />
                <path
                    d={collectedLine}
                    fill="none"
                    stroke={SVG.primary}
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                />

                {data.map((d, idx) => {
                    const x = xAt(idx);
                    const yCol = yAt(d.collected);
                    const yInv = yAt(d.invoiced);
                    const isHovered = hoveredIdx === idx;
                    return (
                        <g key={d.label}>
                            {isHovered && (
                                <line
                                    x1={x}
                                    y1={padTop}
                                    x2={x}
                                    y2={padTop + chartH}
                                    stroke={SVG.border}
                                    strokeWidth={1}
                                />
                            )}
                            <circle
                                cx={x}
                                cy={yInv}
                                r={isHovered ? 4 : 2.5}
                                fill={SVG.card}
                                stroke={SVG.mutedFg}
                                strokeWidth={1.75}
                            />
                            <circle
                                cx={x}
                                cy={yCol}
                                r={isHovered ? 5 : 3.5}
                                fill={SVG.primary}
                                stroke={SVG.card}
                                strokeWidth={1.5}
                            />
                            <text
                                x={x}
                                y={height - 10}
                                textAnchor="middle"
                                className={`text-[11px] font-mono ${
                                    isHovered
                                        ? "fill-foreground font-semibold"
                                        : "fill-muted-foreground"
                                }`}
                            >
                                {d.label}
                            </text>
                            <rect
                                x={x - chartW / Math.max(data.length, 1) / 2}
                                y={padTop}
                                width={chartW / Math.max(data.length, 1)}
                                height={chartH + 24}
                                fill="transparent"
                                onMouseEnter={() => setHoveredIdx(idx)}
                                onMouseLeave={() => setHoveredIdx(null)}
                            />
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

/* -----------------------------------------------------------------
 | EnrollmentBarChart
 |-----------------------------------------------------------------*/

interface EnrollmentBarChartProps {
    data: EnrolmentTrendItemProp[];
}

export function EnrollmentBarChart({ data }: EnrollmentBarChartProps) {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
    const maxVal = Math.max(...data.map((d) => d.value), 1);

    if (data.length === 0) {
        return (
            <div className="w-full py-12 text-center text-xs text-muted-foreground">
                No enrolment trend records returned.
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="flex items-center justify-between gap-4 mb-4">
                <span className="text-xs text-muted-foreground">
                    New student enrolments (last 6 months)
                </span>
                <div className="h-5 text-xs font-mono tabular-nums text-card-foreground text-right">
                    {hoveredIdx !== null ? (
                        <span>
                            {data[hoveredIdx].label}:{" "}
                            {data[hoveredIdx].value.toLocaleString()} new
                            students
                        </span>
                    ) : (
                        <span className="text-muted-foreground/70">
                            Hover bar to inspect
                        </span>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-6 gap-3 sm:gap-6 items-end h-48 border-b border-border pt-4">
                {data.map((point, idx) => {
                    const pct = (point.value / maxVal) * 100;
                    const isHovered = hoveredIdx === idx;
                    const isLatest = idx === data.length - 1;
                    return (
                        <button
                            key={point.label}
                            type="button"
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                            onFocus={() => setHoveredIdx(idx)}
                            onBlur={() => setHoveredIdx(null)}
                            className="flex flex-col items-center h-full justify-end gap-1.5 focus:outline-none"
                            aria-label={`${point.label}: ${point.value} new students`}
                        >
                            <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                                {point.value}
                            </span>
                            <div
                                className={`w-full max-w-[44px] rounded-t-[4px] transition-colors ${
                                    isHovered
                                        ? "bg-primary"
                                        : isLatest
                                          ? "bg-primary/85"
                                          : "bg-muted"
                                }`}
                                style={{
                                    height: `${Math.max(pct * 0.85, 10)}%`,
                                }}
                            />
                        </button>
                    );
                })}
            </div>

            <div className="grid grid-cols-6 gap-3 sm:gap-6 mt-2.5">
                {data.map((point, idx) => (
                    <div
                        key={point.label}
                        className={`text-center text-xs font-mono tabular-nums ${
                            hoveredIdx === idx
                                ? "text-foreground font-semibold"
                                : "text-muted-foreground"
                        }`}
                    >
                        {point.label}
                    </div>
                ))}
            </div>
        </div>
    );
}

/* -----------------------------------------------------------------
 | GenderPieChart
 |-----------------------------------------------------------------*/

const GENDER_COLOR_KEYS: Record<string, keyof typeof SVG> = {
    female: "chart1",
    male: "chart2",
    unknown: "muted",
};

const FALLBACK_COLOR_KEYS: Array<keyof typeof SVG> = [
    "chart1",
    "chart2",
    "chart3",
    "chart4",
    "chart5",
];

interface GenderPieChartProps {
    breakdown: Record<string, number>;
}

export function GenderPieChart({ breakdown }: GenderPieChartProps) {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

    const items = useMemo(() => {
        return Object.entries(breakdown).map(([key, count], idx) => ({
            key,
            label: formatGenderLabel(key),
            count: Number(count) || 0,
            color: SVG[
                GENDER_COLOR_KEYS[key] ??
                    FALLBACK_COLOR_KEYS[idx % FALLBACK_COLOR_KEYS.length]
            ],
        }));
    }, [breakdown]);

    const total = Math.max(
        items.reduce((sum, item) => sum + item.count, 0),
        1,
    );
    const radius = 58;
    const strokeWidth = 22;
    const circumference = 2 * Math.PI * radius;

    let cumulativeOffset = 0;
    const segments = items.map((item) => {
        const fraction = item.count / total;
        const dashLength = fraction * circumference;
        const dashOffset = -cumulativeOffset;
        cumulativeOffset += dashLength;
        return { ...item, fraction, dashLength, dashOffset };
    });

    if (items.length === 0) {
        return (
            <div className="py-12 text-center text-xs text-muted-foreground">
                No gender breakdown data returned.
            </div>
        );
    }

    const active = hoveredIdx !== null ? segments[hoveredIdx] : null;

    return (
        <div className="flex flex-col items-center gap-5">
            <div className="relative w-44 h-44 flex items-center justify-center">
                <svg
                    viewBox="0 0 160 160"
                    className="w-full h-full -rotate-90"
                    role="img"
                    aria-label="Gender-based enrolment pie chart"
                >
                    {segments.map((seg, idx) => (
                        <circle
                            key={seg.key}
                            cx="80"
                            cy="80"
                            r={radius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={
                                hoveredIdx === idx
                                    ? strokeWidth + 4
                                    : strokeWidth
                            }
                            strokeDasharray={`${seg.dashLength} ${circumference}`}
                            strokeDashoffset={seg.dashOffset}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                            className="transition-all duration-150 cursor-pointer"
                        />
                    ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-xl font-semibold font-mono tabular-nums text-foreground">
                        {active
                            ? `${(active.fraction * 100).toFixed(1)}%`
                            : total.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                        {active ? active.label : "Total students"}
                    </span>
                </div>
            </div>

            <div className="w-full divide-y divide-border text-xs">
                {segments.map((seg, idx) => (
                    <button
                        key={seg.key}
                        type="button"
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="w-full flex items-center justify-between py-2 text-left hover:bg-muted/50 px-1 rounded transition-colors"
                    >
                        <span className="inline-flex items-center gap-2 text-card-foreground font-medium">
                            <span
                                className="w-2.5 h-2.5 rounded-[2px] inline-block shrink-0"
                                style={{ backgroundColor: seg.color }}
                            />
                            {seg.label}
                        </span>
                        <span className="font-mono tabular-nums text-muted-foreground">
                            {seg.count.toLocaleString()} ·{" "}
                            {(seg.fraction * 100).toFixed(1)}%
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
}
