import { Head } from "@inertiajs/react";
import { GraduationCap, Wallet, Award } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section } from "@/components/dashboard/section";
import { formatCurrency } from "@/components/dashboard/currency";
import { ModuleGate } from "@/components/dashboard/module-gate";

interface Props {
    modules: Record<string, boolean>;
    student: {
        id: number;
        admission_number: string;
        class?: { id: number; name: string; code: string } | null;
        programme?: { id: number; name: string; code: string } | null;
    } | null;
    finance: {
        invoiced: number;
        paid: number;
        balance: number;
        available: boolean;
    };
    recentMarks: Array<{
        id: number;
        exam: string;
        exam_type: string;
        percentage: number | null;
        grade: string | null;
        position: number | null;
        class_size: number | null;
        status: string;
    }>;
    currentYear?: { id: number; name: string; code: string } | null;
}

export default function StudentDashboard({
    modules,
    student,
    finance,
    recentMarks,
    currentYear,
}: Props) {
    if (!student) {
        return (
            <>
                <Head title="Student Dashboard" />
                <div className="p-4">
                    <p className="text-muted-foreground">
                        No student profile linked to your account.
                    </p>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Student Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                <header>
                    <h1 className="text-2xl font-semibold">Welcome back</h1>
                    <p className="text-sm text-muted-foreground">
                        {student.admission_number}
                        {student.class && ` · ${student.class.name}`}
                        {student.programme && ` · ${student.programme.name}`}
                        {currentYear && ` · ${currentYear.name}`}
                    </p>
                </header>

                <div className="grid gap-4 md:grid-cols-3">
                    {modules.finance && finance.available && (
                        <>
                            <StatCard
                                title="Balance"
                                value={formatCurrency(finance.balance)}
                                icon={Wallet}
                            />
                            <StatCard
                                title="Paid"
                                value={formatCurrency(finance.paid)}
                                icon={Wallet}
                            />
                        </>
                    )}
                    {modules.exams && (
                        <StatCard
                            title="Recent Exams"
                            value={recentMarks.length}
                            icon={Award}
                        />
                    )}
                    {!modules.finance && !modules.exams && (
                        <StatCard
                            title="Admission #"
                            value={student.admission_number}
                            icon={GraduationCap}
                        />
                    )}
                </div>

                {modules.exams && (
                    <Section title="Recent Results">
                        {recentMarks.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No results yet.
                            </p>
                        ) : (
                            <ul className="divide-y divide-border">
                                {recentMarks.map((m) => (
                                    <li
                                        key={m.id}
                                        className="flex items-center justify-between py-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-medium">
                                                {m.exam}
                                            </p>
                                            <p className="text-xs text-muted-foreground capitalize">
                                                {m.exam_type?.replace(
                                                    /_/g,
                                                    " ",
                                                )}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <span className="text-sm tabular-nums">
                                                {m.percentage !== null
                                                    ? `${m.percentage}%`
                                                    : "—"}
                                            </span>
                                            {m.grade && (
                                                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                                    {m.grade}
                                                </span>
                                            )}
                                            {m.position && m.class_size && (
                                                <span className="text-xs text-muted-foreground">
                                                    #{m.position} /{" "}
                                                    {m.class_size}
                                                </span>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                )}

                {modules.finance && (
                    <Section title="Account">
                        {finance.balance > 0 ? (
                            <p className="text-sm">
                                You have an outstanding balance of{" "}
                                <span className="font-semibold text-rose-600">
                                    {formatCurrency(finance.balance)}
                                </span>
                                .
                            </p>
                        ) : (
                            <p className="text-sm text-emerald-600">
                                Your account is fully paid. 🎉
                            </p>
                        )}
                    </Section>
                )}

                {!modules.finance && !modules.exams && (
                    <ModuleGate enabled={false} moduleName="Academics" />
                )}
            </div>
        </>
    );
}

StudentDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
