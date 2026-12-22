import { Head, Link } from "@inertiajs/react";
import { BookOpen, ClipboardList, School } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section } from "@/components/dashboard/section";
import { formatDate } from "@/components/dashboard/currency";
import { ModuleGate } from "@/components/dashboard/module-gate";

interface Props {
    modules: Record<string, boolean>;
    teacher: { id: number; employee_number: string | null } | null;
    assignments: Array<{
        id: number;
        subject?: { id: number; name: string; code: string } | null;
        class?: { id: number; name: string; code: string } | null;
    }>;
    upcomingExams: Array<{
        id: number;
        name: string;
        code: string;
        exam_type: string;
        status: string;
        start_date: string | null;
        end_date: string | null;
    }>;
    pendingMarks: number;
}

export default function TeacherDashboard({
    modules,
    teacher,
    assignments,
    upcomingExams,
    pendingMarks,
}: Props) {
    return (
        <>
            <Head title="Teacher Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                <header>
                    <h1 className="text-2xl font-semibold">
                        Teaching Dashboard
                    </h1>
                    {teacher?.employee_number && (
                        <p className="text-sm text-muted-foreground">
                            Employee #{teacher.employee_number}
                        </p>
                    )}
                </header>

                <div className="grid gap-4 md:grid-cols-3">
                    <StatCard
                        title="Assignments"
                        value={assignments.length}
                        icon={BookOpen}
                    />
                    <StatCard
                        title="Upcoming Exams"
                        value={upcomingExams.length}
                        icon={ClipboardList}
                    />
                    <StatCard
                        title="Pending Marks"
                        value={pendingMarks}
                        icon={School}
                    />
                </div>

                {modules.academics ? (
                    <Section
                        title="My Assignments"
                        description="Subjects and classes you teach"
                    >
                        {assignments.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No assignments yet.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="text-left text-xs uppercase text-muted-foreground">
                                        <tr>
                                            <th className="pb-2">Subject</th>
                                            <th className="pb-2">Class</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {assignments.map((a) => (
                                            <tr key={a.id}>
                                                <td className="py-2 font-medium">
                                                    {a.subject?.name ?? "—"}
                                                </td>
                                                <td className="py-2">
                                                    {a.class?.name ?? "—"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </Section>
                ) : (
                    <ModuleGate enabled={false} moduleName="Academics" />
                )}

                {modules.exams ? (
                    <Section
                        title="Upcoming Exams"
                        action={
                            <Link
                                href="/exams"
                                className="text-xs text-primary hover:underline"
                            >
                                View all
                            </Link>
                        }
                    >
                        {upcomingExams.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                No upcoming exams.
                            </p>
                        ) : (
                            <ul className="divide-y divide-border">
                                {upcomingExams.map((e) => (
                                    <li
                                        key={e.id}
                                        className="flex items-center justify-between py-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-medium">
                                                {e.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {e.code} ·{" "}
                                                {e.exam_type.replace(/_/g, " ")}
                                            </p>
                                        </div>
                                        <div className="text-right text-xs text-muted-foreground">
                                            <p>
                                                {formatDate(e.start_date)} →{" "}
                                                {formatDate(e.end_date)}
                                            </p>
                                            <span className="mt-0.5 inline-block rounded-full bg-muted px-2 py-0.5 capitalize">
                                                {e.status}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>
                ) : (
                    <ModuleGate enabled={false} moduleName="Exams" />
                )}
            </div>
        </>
    );
}

TeacherDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
