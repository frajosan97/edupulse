import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Bar Trend                                                                  */
/* -------------------------------------------------------------------------- */

export function BarTrend({
    data,
    color = "bg-primary",
    height = "h-44",
}: {
    data: { label: string; value: number }[];
    color?: string;
    height?: string;
}) {
    const max = Math.max(...data.map((d) => d.value), 1);
    return (
        <div className={cn("flex items-end gap-2", height)}>
            {data.map((d) => (
                <div
                    key={d.label}
                    className="flex flex-1 flex-col items-center gap-2"
                >
                    <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
                        {d.value > 0 ? d.value : ""}
                    </span>
                    <div className="relative flex w-full flex-1 items-end">
                        <div
                            className={cn(
                                "w-full rounded-t-md transition-all duration-500",
                                color,
                            )}
                            style={{
                                height: `${Math.max(6, (d.value / max) * 100)}%`,
                            }}
                            title={`${d.label}: ${d.value.toLocaleString("en-KE")}`}
                        />
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                        {d.label}
                    </span>
                </div>
            ))}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Combined Area + Line Chart                                                 */
/* -------------------------------------------------------------------------- */

export function AreaLineChart({
    data,
    height = 220,
}: {
    data: { label: string; collected: number; invoiced: number }[];
    height?: number;
}) {
    if (data.length === 0) return null;

    const max = Math.max(...data.flatMap((d) => [d.collected, d.invoiced]), 1);
    const w = 520;
    const h = height;
    const pad = { top: 16, right: 14, bottom: 28, left: 34 };
    const innerW = w - pad.left - pad.right;
    const innerH = h - pad.top - pad.bottom;
    const step = innerW / Math.max(data.length - 1, 1);

    const xOf = (i: number) => pad.left + step * i;
    const yOf = (v: number) => pad.top + innerH - (v / max) * innerH;

    const collectedPts = data
        .map((d, i) => `${xOf(i)},${yOf(d.collected)}`)
        .join(" ");
    const invoicedPts = data
        .map((d, i) => `${xOf(i)},${yOf(d.invoiced)}`)
        .join(" ");

    const collectedArea = `M ${xOf(0)},${pad.top + innerH} L ${collectedPts
        .split(" ")
        .join(" L ")} L ${xOf(data.length - 1)},${pad.top + innerH} Z`;

    const invoicedArea = `M ${xOf(0)},${pad.top + innerH} L ${invoicedPts
        .split(" ")
        .join(" L ")} L ${xOf(data.length - 1)},${pad.top + innerH} Z`;

    return (
        <div className="space-y-3">
            <svg
                viewBox={`0 0 ${w} ${h}`}
                className="w-full"
                preserveAspectRatio="none"
            >
                <defs>
                    <linearGradient
                        id="gradCollected"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                    >
                        <stop
                            offset="0%"
                            stopColor="hsl(var(--primary))"
                            stopOpacity="0.28"
                        />
                        <stop
                            offset="100%"
                            stopColor="hsl(var(--primary))"
                            stopOpacity="0.02"
                        />
                    </linearGradient>
                    <linearGradient
                        id="gradInvoiced"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                    >
                        <stop
                            offset="0%"
                            stopColor="#f59e0b"
                            stopOpacity="0.2"
                        />
                        <stop
                            offset="100%"
                            stopColor="#f59e0b"
                            stopOpacity="0.02"
                        />
                    </linearGradient>
                </defs>

                {/* Grid */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                    <line
                        key={t}
                        x1={pad.left}
                        x2={pad.left + innerW}
                        y1={pad.top + t * innerH}
                        y2={pad.top + t * innerH}
                        stroke="currentColor"
                        strokeOpacity={0.08}
                        strokeWidth={1}
                    />
                ))}

                {/* Areas */}
                <path d={invoicedArea} fill="url(#gradInvoiced)" />
                <path d={collectedArea} fill="url(#gradCollected)" />

                {/* Lines */}
                <polyline
                    points={invoicedPts}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <polyline
                    points={collectedPts}
                    fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* Dots */}
                {data.map((d, i) => (
                    <g key={i}>
                        <circle
                            cx={xOf(i)}
                            cy={yOf(d.invoiced)}
                            r={3.5}
                            fill="#f59e0b"
                        />
                        <circle
                            cx={xOf(i)}
                            cy={yOf(d.collected)}
                            r={4}
                            fill="hsl(var(--primary))"
                        />
                    </g>
                ))}

                {/* X labels */}
                {data.map((d, i) => (
                    <text
                        key={`l-${i}`}
                        x={xOf(i)}
                        y={h - 8}
                        textAnchor="middle"
                        fontSize={10}
                        fill="currentColor"
                        fillOpacity={0.55}
                    >
                        {d.label}
                    </text>
                ))}
            </svg>

            <div className="flex items-center justify-center gap-5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-primary" />{" "}
                    Collected
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />{" "}
                    Invoiced
                </span>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Pie Chart (for gender breakdown)                                           */
/* -------------------------------------------------------------------------- */

export function PieChart({
    data,
    size = 170,
}: {
    data: { label: string; value: number; color: string }[];
    size?: number;
}) {
    const total = data.reduce((s, d) => s + d.value, 0);
    if (total === 0) return null;

    const radius = size / 2;
    let angle = -Math.PI / 2;

    const slices = data.map((d) => {
        const slice = (d.value / total) * Math.PI * 2;
        const start = angle;
        const end = angle + slice;
        angle = end;
        const x1 = radius + radius * Math.cos(start);
        const y1 = radius + radius * Math.sin(start);
        const x2 = radius + radius * Math.cos(end);
        const y2 = radius + radius * Math.sin(end);
        const large = slice > Math.PI ? 1 : 0;
        const path = `M ${radius} ${radius} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2} Z`;
        const pct = Math.round((d.value / total) * 100);
        return { ...d, path, pct };
    });

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="relative">
                <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                    {slices.map((s, i) => (
                        <path
                            key={i}
                            d={s.path}
                            fill={s.color}
                            stroke="hsl(var(--background))"
                            strokeWidth={2}
                        />
                    ))}
                    <circle
                        cx={radius}
                        cy={radius}
                        r={radius * 0.42}
                        fill="hsl(var(--background))"
                    />
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-bold tabular-nums leading-none">
                        {total.toLocaleString("en-KE")}
                    </span>
                    <span className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                        Total
                    </span>
                </div>
            </div>

            <ul className="flex w-full flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs">
                {slices.map((s) => (
                    <li key={s.label} className="flex items-center gap-1.5">
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: s.color }}
                        />
                        <span className="capitalize text-muted-foreground">
                            {s.label}
                        </span>
                        <span className="font-medium tabular-nums">
                            {s.pct}%
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
