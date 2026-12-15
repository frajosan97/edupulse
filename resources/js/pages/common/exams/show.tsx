import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useState } from "react";
import {
    Award,
    CheckCircle2,
    ClipboardList,
    Eye,
    Layers,
    Link2,
    Loader2,
    Pencil,
    Plus,
    Rocket,
    Trash2,
    Users,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { index as examsIndex } from "@/routes/exams";
import { index as marksEntryIndex } from "@/routes/exams/marks";

import type { Exam } from "@/types/exam";

interface Props {
    exam: Exam;
    marks: any;
    markFilters: any;
    scopeOptions: Record<string, { id: number; name: string; code: string }[]>;
    can: {
        update: boolean;
        delete: boolean;
        publish: boolean;
        enterMarks: boolean;
    };
}

export default function ExamShow({ exam, marks, scopeOptions, can }: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    useEffect(() => {
        const n = flash?.toast;
        if (!n?.message) return;
        switch (n.type) {
            case "success":
                toast.success(n.message);
                break;
            case "warning":
                toast.warning(n.message);
                break;
            case "info":
                toast.info(n.message);
                break;
            default:
                toast.error(n.message);
        }
    }, [flash?.toast?.message, flash?.toast?.type]);

    const [publishing, setPublishing] = useState(false);

    const handlePublish = useCallback(() => {
        if (publishing) return;
        setPublishing(true);
        router.post(
            `/exams/${exam.id}/publish`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setPublishing(false),
            },
        );
    }, [exam.id, publishing]);

    return (
        <>
            <Head title={`${exam.name} · Exam`} />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={exam.name}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <ClipboardList className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            <span className="font-mono">{exam.code}</span>
                            <Badge variant="outline" className="capitalize">
                                {exam.exam_type.replace(/_/g, " ")}
                            </Badge>
                            <Badge variant="outline">{exam.status}</Badge>
                            {exam.is_general === true && (
                                <Badge
                                    variant="outline"
                                    className="border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
                                >
                                    General exam
                                </Badge>
                            )}
                        </div>
                    }
                    backHref={examsIndex().url}
                    actions={
                        <>
                            {can.enterMarks && (
                                <Button asChild variant="outline">
                                    <Link href={marksEntryIndex(exam.id).url}>
                                        <Eye className="mr-2 h-4 w-4" />
                                        Enter Marks
                                    </Link>
                                </Button>
                            )}
                            {can.publish && exam.status !== "published" && (
                                <Button
                                    onClick={handlePublish}
                                    disabled={publishing}
                                >
                                    {publishing ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />{" "}
                                            Publishing...
                                        </>
                                    ) : (
                                        <>
                                            <Rocket className="mr-2 h-4 w-4" />{" "}
                                            Publish
                                        </>
                                    )}
                                </Button>
                            )}
                        </>
                    }
                />

                <Tabs defaultValue="marks" className="w-full">
                    <TabsList className="grid w-full max-w-md grid-cols-2">
                        <TabsTrigger value="marks" className="gap-2">
                            <ClipboardList className="h-4 w-4" /> Marks
                            <Badge
                                variant="secondary"
                                className="ml-1 h-5 px-1.5 text-xs"
                            >
                                {marks?.meta?.total ?? marks?.data?.length ?? 0}
                            </Badge>
                        </TabsTrigger>
                        <TabsTrigger value="scopes" className="gap-2">
                            <Link2 className="h-4 w-4" /> Scopes
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="marks" className="mt-4">
                        {/* Marks table — a simplified list; the real grid lives in marks-entry.tsx */}
                        <div className="overflow-hidden rounded-lg border">
                            <table className="w-full text-sm">
                                <thead className="border-b bg-muted/40 text-left text-xs uppercase">
                                    <tr>
                                        <th className="px-3 py-2">Student</th>
                                        <th className="px-3 py-2">Total</th>
                                        <th className="px-3 py-2">%</th>
                                        <th className="px-3 py-2">Grade</th>
                                        <th className="px-3 py-2">Pos</th>
                                        <th className="px-3 py-2">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(marks?.data ?? []).map((m: any) => (
                                        <tr key={m.id} className="border-t">
                                            <td className="px-3 py-2">
                                                <div className="font-medium">
                                                    {m.student?.name ?? "—"}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {
                                                        m.student
                                                            ?.admission_number
                                                    }
                                                </div>
                                            </td>
                                            <td className="px-3 py-2 tabular-nums">
                                                {m.total_score ?? "—"} /{" "}
                                                {m.maximum_score ?? "—"}
                                            </td>
                                            <td className="px-3 py-2 tabular-nums">
                                                {m.percentage != null
                                                    ? `${m.percentage}%`
                                                    : "—"}
                                            </td>
                                            <td className="px-3 py-2">
                                                {m.grade ?? "—"}
                                            </td>
                                            <td className="px-3 py-2">
                                                {m.position ?? "—"}{" "}
                                                {m.class_size
                                                    ? `/ ${m.class_size}`
                                                    : ""}
                                            </td>
                                            <td className="px-3 py-2">
                                                <Badge variant="outline">
                                                    {m.status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </TabsContent>

                    <TabsContent value="scopes" className="mt-4 space-y-3">
                        {(exam.scopes ?? []).length === 0 ? (
                            <div className="rounded-lg border border-dashed p-8 text-center">
                                <Users className="mx-auto h-8 w-8 text-muted-foreground" />
                                <p className="mt-2 text-sm font-medium">
                                    General exam
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    No scopes attached — this exam applies to
                                    all students.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {(exam.scopes ?? []).map((s) => (
                                    <div
                                        key={s.id}
                                        className="flex items-center gap-2 rounded-md border px-3 py-2"
                                    >
                                        <Badge
                                            variant="outline"
                                            className="capitalize"
                                        >
                                            {s.scope_type}
                                        </Badge>
                                        <span className="font-medium">
                                            {s.scope?.name ?? `#${s.scope_id}`}
                                        </span>
                                        {s.scope?.code && (
                                            <span className="text-xs text-muted-foreground">
                                                {s.scope.code}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
}

ExamShow.layout = {
    breadcrumbs: [
        { title: "Exams", href: "/exams" },
        { title: "Details", href: "#" },
    ],
};
