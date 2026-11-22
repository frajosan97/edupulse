import { useMemo } from "react";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import {
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RechartsTooltip,
    ResponsiveContainer,
    ScatterChart,
    Scatter,
    Cell,
    PieChart,
    Pie,
    Legend,
    AreaChart,
    Area,
    ComposedChart,
    Line,
    ReferenceLine,
} from "recharts";
import {
    Activity,
    PieChart as PieIcon,
    ChartNoAxesCombined,
} from "lucide-react";

import type { ClassDistribution, SubjectStat } from "@/types/results";

interface AnalysisOverviewTabProps {
    subjects: SubjectStat[];
    distribution: ClassDistribution | null;
}

const COLORS = {
    primary: "#3b82f6",
    secondary: "#0d9488",
    success: "#16a34a",
    warning: "#d97706",
    danger: "#dc2626",
    slate: "#64748b",
    muted: "#94a3b8",
};

const CBC_GRADES: Record<string, { min: number; max: number }> = {
    EE1: { min: 90, max: 100 },
    EE2: { min: 75, max: 89 },
    ME1: { min: 58, max: 74 },
    ME2: { min: 41, max: 57 },
    AE1: { min: 31, max: 40 },
    AE2: { min: 21, max: 30 },
    BE1: { min: 11, max: 20 },
    BE2: { min: 1, max: 10 },
};

const getPerformanceColor = (score: number) => {
    if (score >= 75) return COLORS.success;
    if (score >= 50) return COLORS.warning;
    return COLORS.danger;
};

const getGradeScore = (grade: string): number | null => {
    const range = CBC_GRADES[grade.toUpperCase()];

    if (!range) return null;

    return (range.min + range.max) / 2;
};

const formatNumber = (value: number) =>
    Number.isInteger(value) ? value.toString() : value.toFixed(1);

const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;

    return (
        <div className="rounded-lg border bg-background p-3 shadow-lg">
            {label && <p className="mb-2 text-sm font-semibold">{label}</p>}

            {payload.map((item: any, index: number) => (
                <div
                    key={index}
                    className="flex items-center justify-between gap-5 text-sm"
                >
                    <span className="text-muted-foreground">{item.name}</span>

                    <span className="font-semibold tabular-nums">
                        {typeof item.value === "number"
                            ? formatNumber(item.value)
                            : item.value}
                        {item.name?.toLowerCase().includes("rate") ? "%" : ""}
                    </span>
                </div>
            ))}
        </div>
    );
};

export default function AnalysisOverviewTab({
    subjects,
    distribution,
}: AnalysisOverviewTabProps) {
    const subjectData = useMemo(
        () =>
            (subjects ?? [])
                .map((subject) => ({
                    subject_name: subject.subject_name,
                    mean: Number(subject.mean_marks ?? 0),
                    passRate: Number(subject.pass_rate ?? 0),
                }))
                .sort((a, b) => b.mean - a.mean),
        [subjects],
    );

    const classMean = useMemo(() => {
        if (!subjectData.length) return 0;

        return (
            subjectData.reduce((total, subject) => total + subject.mean, 0) /
            subjectData.length
        );
    }, [subjectData]);

    const gradeData = useMemo(() => {
        if (!distribution?.overall) return [];

        const overall = Object.values(distribution.overall)[0] as any;
        const gradeDistribution = overall?.distribution;

        if (!gradeDistribution) return [];

        return Object.entries(gradeDistribution)
            .map(([grade, count]) => {
                const score = getGradeScore(grade);

                return {
                    grade,
                    count: Number(count ?? 0),
                    score,
                    fill:
                        score !== null
                            ? getPerformanceColor(score)
                            : COLORS.slate,
                };
            })
            .filter((item) => item.count > 0)
            .sort((a, b) => {
                if (a.score !== null && b.score !== null) {
                    return b.score - a.score;
                }

                return a.grade.localeCompare(b.grade);
            });
    }, [distribution]);

    const totalLearners = useMemo(
        () => gradeData.reduce((total, item) => total + item.count, 0),
        [gradeData],
    );

    const areaData = useMemo(
        () =>
            [...subjectData].sort((a, b) =>
                a.subject_name.localeCompare(b.subject_name),
            ),
        [subjectData],
    );

    if (!subjectData.length) {
        return (
            <Card>
                <CardContent className="flex min-h-[250px] items-center justify-center">
                    <div className="text-center">
                        <ChartNoAxesCombined className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />

                        <p className="font-medium">
                            No analysis data available
                        </p>

                        <p className="mt-1 text-sm text-muted-foreground">
                            Subject performance data will appear here once
                            results are available.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            {/* Subject performance comparison and grade distribution */}
            <div className="grid gap-6 xl:grid-cols-2">
                {/* Mean vs pass rate */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Activity className="h-5 w-5 text-muted-foreground" />
                            Subject Performance Comparison
                        </CardTitle>

                        <CardDescription>
                            Compare average marks against pass rates across
                            subjects.
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        <div className="h-[320px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <ScatterChart
                                    margin={{
                                        top: 15,
                                        right: 20,
                                        bottom: 15,
                                        left: 0,
                                    }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                    />

                                    <XAxis
                                        type="number"
                                        dataKey="mean"
                                        name="Mean Score"
                                        domain={[0, 100]}
                                        tickFormatter={(value) => `${value}%`}
                                        label={{
                                            value: "Mean Score",
                                            position: "insideBottom",
                                            offset: -8,
                                        }}
                                    />

                                    <YAxis
                                        type="number"
                                        dataKey="passRate"
                                        name="Pass Rate"
                                        domain={[0, 100]}
                                        tickFormatter={(value) => `${value}%`}
                                    />

                                    <RechartsTooltip
                                        content={<CustomTooltip />}
                                    />

                                    <ReferenceLine
                                        x={classMean}
                                        stroke={COLORS.muted}
                                        strokeDasharray="5 5"
                                        label="Class Mean"
                                    />

                                    <ReferenceLine
                                        y={70}
                                        stroke={COLORS.muted}
                                        strokeDasharray="5 5"
                                    />

                                    <Scatter data={subjectData} name="Subjects">
                                        {subjectData.map((subject, index) => (
                                            <Cell
                                                key={index}
                                                fill={getPerformanceColor(
                                                    subject.mean,
                                                )}
                                            />
                                        ))}
                                    </Scatter>
                                </ScatterChart>
                            </ResponsiveContainer>
                        </div>

                        <div className="mt-3 flex flex-wrap justify-center gap-5 text-xs text-muted-foreground">
                            <span className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-green-600" />
                                High performance
                            </span>

                            <span className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
                                Moderate performance
                            </span>

                            <span className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                                Needs improvement
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {/* Grade distribution */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <PieIcon className="h-5 w-5 text-muted-foreground" />
                            Grade Distribution
                        </CardTitle>

                        <CardDescription>
                            Distribution of learners across grading categories.
                        </CardDescription>
                    </CardHeader>

                    <CardContent>
                        {gradeData.length ? (
                            <>
                                <div className="relative h-[280px]">
                                    <ResponsiveContainer
                                        width="100%"
                                        height="100%"
                                    >
                                        <PieChart>
                                            <Pie
                                                data={gradeData}
                                                dataKey="count"
                                                nameKey="grade"
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={72}
                                                outerRadius={105}
                                                paddingAngle={2}
                                                stroke="hsl(var(--background))"
                                                strokeWidth={2}
                                            >
                                                {gradeData.map(
                                                    (entry, index) => (
                                                        <Cell
                                                            key={index}
                                                            fill={entry.fill}
                                                        />
                                                    ),
                                                )}
                                            </Pie>

                                            <RechartsTooltip
                                                formatter={(value, name) => [
                                                    value ?? 0,
                                                    `Grade ${String(name)}`,
                                                ]}
                                            />

                                            <Legend
                                                verticalAlign="bottom"
                                                height={30}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>

                                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-8">
                                        <span className="text-3xl font-bold tabular-nums">
                                            {totalLearners}
                                        </span>

                                        <span className="text-xs text-muted-foreground">
                                            Learners
                                        </span>
                                    </div>
                                </div>

                                <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                                    {gradeData.map((item) => (
                                        <div
                                            key={item.grade}
                                            className="flex items-center gap-2 text-sm"
                                        >
                                            <span
                                                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                                style={{
                                                    backgroundColor: item.fill,
                                                }}
                                            />

                                            <span className="text-muted-foreground">
                                                {item.grade}
                                            </span>

                                            <span className="ml-auto font-semibold tabular-nums">
                                                {item.count}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                                Grade distribution is unavailable.
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Subject mean and pass rate */}
            <Card>
                <CardHeader>
                    <CardTitle>Subject Mean and Pass Rate</CardTitle>

                    <CardDescription>
                        A direct comparison of average marks and pass rates for
                        every subject.
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    <div className="h-[360px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart
                                data={subjectData}
                                margin={{
                                    top: 10,
                                    right: 15,
                                    bottom: 55,
                                    left: 0,
                                }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                />

                                <XAxis
                                    dataKey="subject_name"
                                    angle={-35}
                                    textAnchor="end"
                                    interval={0}
                                    height={75}
                                    tick={{ fontSize: 11 }}
                                />

                                <YAxis
                                    yAxisId="left"
                                    domain={[0, 100]}
                                    tickFormatter={(value) => `${value}%`}
                                />

                                <YAxis
                                    yAxisId="right"
                                    orientation="right"
                                    domain={[0, 100]}
                                    tickFormatter={(value) => `${value}%`}
                                />

                                <RechartsTooltip content={<CustomTooltip />} />

                                <Legend />

                                <ReferenceLine
                                    yAxisId="left"
                                    y={classMean}
                                    stroke={COLORS.muted}
                                    strokeDasharray="5 5"
                                />

                                <Bar
                                    yAxisId="left"
                                    dataKey="mean"
                                    name="Mean Score"
                                    fill={COLORS.primary}
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={38}
                                />

                                <Line
                                    yAxisId="right"
                                    type="monotone"
                                    dataKey="passRate"
                                    name="Pass Rate"
                                    stroke={COLORS.secondary}
                                    strokeWidth={2.5}
                                    dot={{
                                        r: 4,
                                        fill: COLORS.secondary,
                                    }}
                                    activeDot={{ r: 6 }}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Subject performance profile */}
            <Card>
                <CardHeader>
                    <CardTitle>Subject Performance Profile</CardTitle>

                    <CardDescription>
                        Visual comparison of subject mean scores and pass rates.
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    <div className="h-[320px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={areaData}
                                margin={{
                                    top: 10,
                                    right: 15,
                                    left: 0,
                                    bottom: 50,
                                }}
                            >
                                <defs>
                                    <linearGradient
                                        id="meanGradient"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor={COLORS.primary}
                                            stopOpacity={0.25}
                                        />

                                        <stop
                                            offset="95%"
                                            stopColor={COLORS.primary}
                                            stopOpacity={0}
                                        />
                                    </linearGradient>

                                    <linearGradient
                                        id="passGradient"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor={COLORS.secondary}
                                            stopOpacity={0.2}
                                        />

                                        <stop
                                            offset="95%"
                                            stopColor={COLORS.secondary}
                                            stopOpacity={0}
                                        />
                                    </linearGradient>
                                </defs>

                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                />

                                <XAxis
                                    dataKey="subject_name"
                                    angle={-35}
                                    textAnchor="end"
                                    interval={0}
                                    height={75}
                                    tick={{ fontSize: 11 }}
                                />

                                <YAxis
                                    domain={[0, 100]}
                                    tickFormatter={(value) => `${value}%`}
                                />

                                <RechartsTooltip content={<CustomTooltip />} />

                                <Legend />

                                <Area
                                    type="monotone"
                                    dataKey="mean"
                                    name="Mean Score"
                                    stroke={COLORS.primary}
                                    strokeWidth={2}
                                    fill="url(#meanGradient)"
                                />

                                <Area
                                    type="monotone"
                                    dataKey="passRate"
                                    name="Pass Rate"
                                    stroke={COLORS.secondary}
                                    strokeWidth={2}
                                    fill="url(#passGradient)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Subject performance heatmap */}
            <Card>
                <CardHeader>
                    <CardTitle>Subject Performance Heatmap</CardTitle>

                    <CardDescription>
                        Identify strong and weak subjects based on actual scores
                        and pass rates.
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    <div className="overflow-x-auto">
                        <div className="min-w-[500px]">
                            <div className="grid grid-cols-[minmax(150px,1fr)_1fr_1fr] gap-3 border-b pb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                <span>Subject</span>
                                <span className="text-center">Mean Score</span>
                                <span className="text-center">Pass Rate</span>
                            </div>

                            <div className="divide-y">
                                {subjectData.map((subject) => (
                                    <div
                                        key={subject.subject_name}
                                        className="grid grid-cols-[minmax(150px,1fr)_1fr_1fr] items-center gap-3 py-3"
                                    >
                                        <span className="truncate text-sm font-medium">
                                            {subject.subject_name}
                                        </span>

                                        <div
                                            className="rounded-md px-3 py-2 text-center text-sm font-semibold tabular-nums text-white"
                                            style={{
                                                backgroundColor:
                                                    getPerformanceColor(
                                                        subject.mean,
                                                    ),
                                            }}
                                        >
                                            {subject.mean.toFixed(1)}%
                                        </div>

                                        <div
                                            className="rounded-md px-3 py-2 text-center text-sm font-semibold tabular-nums text-white"
                                            style={{
                                                backgroundColor:
                                                    getPerformanceColor(
                                                        subject.passRate,
                                                    ),
                                            }}
                                        >
                                            {subject.passRate.toFixed(1)}%
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-5 border-t pt-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-sm bg-green-600" />
                            75–100% High
                        </span>

                        <span className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-sm bg-amber-600" />
                            50–74% Moderate
                        </span>

                        <span className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-sm bg-red-600" />
                            0–49% Low
                        </span>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
