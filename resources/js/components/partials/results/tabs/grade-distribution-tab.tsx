import { useMemo } from "react";
import { PieChart } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/formatters";
import type {
    ClassDistribution,
    GroupBucket,
    SubjectBucket,
    SubjectDistributionByScope,
} from "@/types/results";

interface Props {
    distribution: ClassDistribution;
}

type SubjectRow = {
    label: string;
    bucket: SubjectBucket;
    isSubRow: boolean;
};

export function AnalysisGradeDistributionTab({ distribution }: Props) {
    const overallBuckets = Object.entries(distribution.overall ?? {});
    const firstBucket = overallBuckets[0]?.[1];
    const gradeKeys = firstBucket ? Object.keys(firstBucket.distribution) : [];

    const subjectsByScope: SubjectDistributionByScope =
        distribution.subjects ?? {};

    /**
     * Transpose scope → subject → bucket
     * into         subject → [{ label, bucket, isSubRow }].
     */
    const subjects = useMemo(() => {
        const order: string[] = [];
        const grouped = new Map<string, SubjectRow[]>();

        const primaryScope = Object.keys(distribution.overall ?? {})[0] ?? null;

        for (const [scopeName, subjectMap] of Object.entries(subjectsByScope)) {
            for (const [subjectName, bucket] of Object.entries(subjectMap)) {
                if (!grouped.has(subjectName)) {
                    grouped.set(subjectName, []);
                    order.push(subjectName);
                }
                grouped.get(subjectName)!.push({
                    label: scopeName,
                    bucket,
                    isSubRow:
                        primaryScope !== null && scopeName !== primaryScope,
                });
            }
        }

        return order.map((subjectName) => ({
            subjectName,
            rows: grouped.get(subjectName)!,
        }));
    }, [subjectsByScope, distribution.overall]);

    const defaultOpenSubject = subjects[0]?.subjectName;

    return (
        <div className="space-y-8">
            {/* 1. OVERALL DISTRIBUTION */}
            <section className="space-y-2">
                <SectionHeader
                    icon={<PieChart className="h-5 w-5 text-indigo-500" />}
                    title="Overall Performance Distribution"
                />

                <div className="overflow-hidden rounded-lg border bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-slate-50">
                                    <TableHead className="min-w-[150px] font-bold text-slate-800">
                                        Class / Stream
                                    </TableHead>
                                    {gradeKeys.map((g) => (
                                        <TableHead
                                            key={g}
                                            className="text-center font-bold text-slate-800"
                                        >
                                            {g}
                                        </TableHead>
                                    ))}
                                    <TableHead className="text-center font-bold text-slate-800">
                                        Total
                                    </TableHead>
                                    <TableHead className="text-center font-bold text-slate-800">
                                        Mean
                                    </TableHead>
                                    <TableHead className="text-center font-bold text-slate-800">
                                        Grade
                                    </TableHead>
                                    <TableHead className="font-bold text-slate-800">
                                        Teacher
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {overallBuckets.map(([groupName, bucket]) => (
                                    <DistributionRow
                                        key={`overall:${groupName}`}
                                        label={groupName}
                                        bucket={bucket}
                                        gradeKeys={gradeKeys}
                                    />
                                ))}

                                {Object.entries(distribution.gender ?? {}).map(
                                    ([gender, bucket]) => (
                                        <DistributionRow
                                            key={`gender:${gender}`}
                                            label={`↳ ${capitalise(gender)}`}
                                            bucket={bucket}
                                            gradeKeys={gradeKeys}
                                            isSubRow
                                        />
                                    ),
                                )}

                                {Object.entries(distribution.streams ?? {}).map(
                                    ([stream, bucket]) => (
                                        <DistributionRow
                                            key={`stream:${stream}`}
                                            label={`↳ ${stream}`}
                                            bucket={bucket}
                                            gradeKeys={gradeKeys}
                                            isSubRow
                                        />
                                    ),
                                )}

                                {Object.entries(
                                    distribution.pathways ?? {},
                                ).map(([pathway, bucket]) => (
                                    <DistributionRow
                                        key={`pathway:${pathway}`}
                                        label={`↳ ${pathway}`}
                                        bucket={bucket}
                                        gradeKeys={gradeKeys}
                                        isSubRow
                                    />
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </section>

            {/* 2. SUBJECT-WISE DISTRIBUTION */}
            <section className="space-y-2">
                <SectionHeader
                    icon={<PieChart className="h-5 w-5 text-indigo-500" />}
                    title="Subject-Wise Distribution"
                />

                {subjects.length === 0 ? (
                    <div className="rounded-lg border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
                        No subject data available for this class yet.
                    </div>
                ) : (
                    <Accordion
                        type="single"
                        collapsible
                        defaultValue={defaultOpenSubject}
                        className="space-y-3"
                    >
                        {subjects.map(({ subjectName, rows }) => {
                            const groupCount = rows.length;

                            return (
                                <AccordionItem
                                    key={subjectName}
                                    value={subjectName}
                                    className="overflow-hidden rounded-lg border bg-white shadow-sm"
                                >
                                    <AccordionTrigger className="px-4 py-3 hover:no-underline bg-indigo-50/60 hover:bg-indigo-50 data-[state=open]:border-b">
                                        <div className="flex w-full items-center gap-3 pr-4">
                                            <span className="font-bold text-indigo-900">
                                                {subjectName}
                                            </span>
                                            <span className="ml-auto rounded-md bg-slate-800 px-2 py-1 text-xs font-medium text-white">
                                                {groupCount} group
                                                {groupCount === 1 ? "" : "s"}
                                            </span>
                                        </div>
                                    </AccordionTrigger>

                                    <AccordionContent className="pb-0 pt-0">
                                        <div className="overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow className="bg-slate-50">
                                                        <TableHead className="min-w-[150px] font-bold text-slate-800">
                                                            Group
                                                        </TableHead>
                                                        {gradeKeys.map((g) => (
                                                            <TableHead
                                                                key={g}
                                                                className="text-center font-bold text-slate-800"
                                                            >
                                                                {g}
                                                            </TableHead>
                                                        ))}
                                                        <TableHead className="text-center font-bold text-slate-800">
                                                            Total
                                                        </TableHead>
                                                        <TableHead className="text-center font-bold text-slate-800">
                                                            Mean
                                                        </TableHead>
                                                        <TableHead className="text-center font-bold text-slate-800">
                                                            Grade
                                                        </TableHead>
                                                        <TableHead className="font-bold text-slate-800">
                                                            Teacher
                                                        </TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {rows.map(
                                                        (
                                                            {
                                                                label,
                                                                bucket,
                                                                isSubRow,
                                                            },
                                                            idx,
                                                        ) => (
                                                            <DistributionRow
                                                                key={`${subjectName}:${label}:${idx}`}
                                                                label={
                                                                    isSubRow
                                                                        ? `↳ ${label}`
                                                                        : label
                                                                }
                                                                bucket={bucket}
                                                                gradeKeys={
                                                                    gradeKeys
                                                                }
                                                                isSubRow={
                                                                    isSubRow
                                                                }
                                                            />
                                                        ),
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            );
                        })}
                    </Accordion>
                )}
            </section>
        </div>
    );
}

/* ---------------------------------------------------------------- */
/* Small presentational helpers                                      */
/* ---------------------------------------------------------------- */

function SectionHeader({
    icon,
    title,
}: {
    icon: React.ReactNode;
    title: string;
}) {
    return (
        <div className="flex items-center gap-2 rounded-lg border bg-slate-100 px-3 py-2">
            {icon}
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                {title}
            </h3>
        </div>
    );
}

interface DistributionRowProps {
    label: string;
    bucket: GroupBucket;
    gradeKeys: string[];
    isSubRow?: boolean;
}

function DistributionRow({
    label,
    bucket,
    gradeKeys,
    isSubRow = false,
}: DistributionRowProps) {
    return (
        <TableRow
            className={cn(
                isSubRow
                    ? "bg-slate-50/50 hover:bg-slate-50"
                    : "bg-white hover:bg-slate-50",
            )}
        >
            <TableCell
                className={cn(
                    "font-semibold text-slate-700",
                    isSubRow && "pl-6 font-medium text-slate-600",
                )}
            >
                {label}
            </TableCell>
            {gradeKeys.map((g) => (
                <TableCell
                    key={g}
                    className="text-center text-sm text-slate-600"
                >
                    {bucket.distribution[g] ?? 0}
                </TableCell>
            ))}
            <TableCell className="text-center font-bold text-slate-800">
                {bucket.total_students}
            </TableCell>
            <TableCell className="text-center font-bold text-slate-800">
                {formatNumber(bucket.mean_marks)}
            </TableCell>
            <TableCell className="text-center font-bold text-slate-800">
                {bucket.mean_grade}
            </TableCell>
            <TableCell className="text-slate-500">
                {bucket.teacher_name || "N/A"}
            </TableCell>
        </TableRow>
    );
}

function capitalise(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1);
}
