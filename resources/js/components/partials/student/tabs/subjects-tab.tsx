// resources/js/components/partials/student/tabs/subjects-tab.tsx
import { BookOpen, Loader2, Plus, Search, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

import students from "@/routes/students";
import type { Student } from "@/types/student";
import { AddStudentSubjectDialog } from "@/components/modals/tenant/add-student-subject-dialog";

type EnrolledSubject = NonNullable<
    NonNullable<Student["class_enrolment"]>["subjects"]
>[number];

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    active: {
        label: "Active",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    enrolled: {
        label: "Enrolled",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    completed: {
        label: "Completed",
        dot: "bg-sky-600",
        text: "text-sky-700 dark:text-sky-400",
    },
    dropped: {
        label: "Dropped",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
};

function StatusIndicator({ status }: { status: string }) {
    const key = status.trim().toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: key
            .replace(/[_-]+/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()),
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    };

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-[11px] font-medium",
                meta.text,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)}
                aria-hidden="true"
            />
            {meta.label}
        </span>
    );
}

export function SubjectsTab({ student }: { student: Student }) {
    const subjects = useMemo(
        () => student.class_enrolment?.subjects ?? [],
        [student.class_enrolment?.subjects],
    );

    const [addOpen, setAddOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [pendingDrop, setPendingDrop] = useState<EnrolledSubject | null>(
        null,
    );
    const [dropping, setDropping] = useState(false);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return subjects;
        return subjects.filter((s) => {
            const name = s.subject_name ?? s.subject_display_name ?? "";
            const code = s.subject_code ?? "";
            return (
                name.toLowerCase().includes(q) || code.toLowerCase().includes(q)
            );
        });
    }, [subjects, query]);

    const confirmDrop = useCallback(() => {
        if (!pendingDrop || dropping) return;

        const label =
            pendingDrop.subject_name ??
            pendingDrop.subject_display_name ??
            "Subject";

        setDropping(true);

        router.delete(
            students.subjects.destroy.url({
                student: student.id,
                studentSubject: pendingDrop.id,
            }),
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    toast.success(`${label} was dropped.`);
                    setPendingDrop(null);
                },
                onError: () => {
                    toast.error(`Failed to drop ${label}.`);
                },
                onFinish: () => {
                    setDropping(false);
                },
            },
        );
    }, [pendingDrop, dropping, student.id]);

    if (!student.is_school_level) {
        return null;
    }

    if (!student.class_enrolment) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <BookOpen className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                        No class enrolment
                    </p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Enrol the student in a class before managing subjects.
                    </p>
                </div>
            </div>
        );
    }

    const pendingName =
        pendingDrop?.subject_name ??
        pendingDrop?.subject_display_name ??
        "this subject";

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-medium text-muted-foreground tabular-nums">
                    {subjects.length} subject{subjects.length === 1 ? "" : "s"}{" "}
                    enrolled
                </p>

                <div className="flex flex-wrap items-center gap-2">
                    {subjects.length > 6 && (
                        <div className="relative w-full sm:w-52">
                            <Search
                                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Filter subjects…"
                                aria-label="Filter subjects"
                                className="h-8 pl-8 pr-7 text-xs"
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery("")}
                                    aria-label="Clear filter"
                                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    )}

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setAddOpen(true)}
                    >
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                        Add Subject
                    </Button>
                </div>
            </div>

            {subjects.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-12 text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <BookOpen className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">
                            No subjects enrolled
                        </p>
                        <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                            Subjects chosen for this student&apos;s current
                            class will appear here.
                        </p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setAddOpen(true)}
                    >
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                        Add first subject
                    </Button>
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center text-xs text-muted-foreground">
                    No subjects match &ldquo;{query.trim()}&rdquo;.
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((subject) => {
                        const label =
                            subject.subject_name ??
                            subject.subject_display_name ??
                            "Unknown subject";

                        return (
                            <div
                                key={subject.id}
                                className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors hover:bg-muted/30"
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <BookOpen
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                </div>

                                <div className="min-w-0 flex-1 space-y-1">
                                    <p className="truncate text-sm font-medium leading-5 text-foreground">
                                        {label}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
                                        <span className="font-mono">
                                            {subject.subject_code || "No code"}
                                        </span>
                                        {subject.status && (
                                            <>
                                                <span
                                                    className="text-border"
                                                    aria-hidden="true"
                                                >
                                                    ·
                                                </span>
                                                <StatusIndicator
                                                    status={subject.status}
                                                />
                                            </>
                                        )}
                                    </div>
                                </div>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setPendingDrop(subject)}
                                    aria-label={`Drop ${label}`}
                                >
                                    <X className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        );
                    })}
                </div>
            )}

            <AddStudentSubjectDialog
                open={addOpen}
                onOpenChange={setAddOpen}
                student={student}
            />

            {/* Confirm Drop Dialog */}
            <AlertDialog
                open={pendingDrop !== null}
                onOpenChange={(open) => {
                    if (!open && !dropping) setPendingDrop(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Drop subject?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to drop <strong>{pendingName}</strong>{" "}
                            from {student.name || "this student"}&apos;s current
                            class enrolment.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={dropping}>
                            Keep Subject
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmDrop();
                            }}
                            disabled={dropping}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {dropping ? (
                                <>
                                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                    Dropping…
                                </>
                            ) : (
                                "Drop Subject"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
