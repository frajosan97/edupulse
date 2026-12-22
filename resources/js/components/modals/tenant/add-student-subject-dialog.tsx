import { BookOpen, Loader2, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { router } from "@inertiajs/react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import { cn } from "@/lib/utils";
import students from "@/routes/students";
import type { Student } from "@/types/student";

export interface AvailableSubject {
    value: number;
    label: string;
    code: string | null;
    type: "core" | "elective" | null;
}

interface AddSubjectDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    student: Student;
}

export function AddStudentSubjectDialog({
    open,
    onOpenChange,
    student,
}: AddSubjectDialogProps) {
    const [available, setAvailable] = useState<AvailableSubject[]>([]);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(false);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (!open) {
            setSelectedId(null);
            setSearch("");
            return;
        }

        let cancelled = false;

        setLoading(true);
        setAvailable([]);
        setSelectedId(null);
        setSearch("");

        fetch(students.subjects.available.url({ student: student.id }), {
            headers: { Accept: "application/json" },
            credentials: "same-origin",
        })
            .then((res) => {
                if (!res.ok) throw new Error("Failed to load subjects");
                return res.json() as Promise<AvailableSubject[]>;
            })
            .then((data) => {
                if (!cancelled) setAvailable(data);
            })
            .catch((err) => {
                console.error(err);
                if (!cancelled) setAvailable([]);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [open, student.id]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return available;

        return available.filter(
            (s) =>
                s.label.toLowerCase().includes(q) ||
                (s.code ?? "").toLowerCase().includes(q),
        );
    }, [available, search]);

    const submit = useCallback(() => {
        if (!selectedId || processing) return;

        setProcessing(true);
        router.post(
            students.subjects.store.url({ student: student.id }),
            { subject_id: selectedId },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    onOpenChange(false);
                },
                onFinish: () => setProcessing(false),
            },
        );
    }, [selectedId, processing, student.id, onOpenChange]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        submit();
    };

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={(next) => {
                if (!processing) onOpenChange(next);
            }}
            title="Add Subject"
            description={
                <>
                    Select a subject to add to {student.name ?? "this student"}
                    's enrolment.
                </>
            }
            onSubmit={handleSubmit}
            processing={processing}
            disabled={loading || available.length === 0 || !selectedId}
            submitLabel="Add Subject"
            processingLabel="Adding..."
            maxWidthClass="sm:max-w-2xl"
        >
            <div className="space-y-3">
                {!loading && available.length > 0 && (
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search subjects by name or code…"
                            className="pl-8"
                            disabled={processing}
                        />
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading available subjects…
                    </div>
                ) : available.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-md border border-dashed px-3 py-6 text-sm text-muted-foreground">
                        <BookOpen className="h-4 w-4 shrink-0" />
                        No additional subjects are available for this class's
                        curriculum.
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-md border border-dashed px-3 py-6 text-sm text-muted-foreground">
                        No subjects match "{search}".
                    </div>
                ) : (
                    <div className="max-h-[320px] overflow-y-auto pr-1">
                        <div className="grid gap-2 sm:grid-cols-2">
                            {filtered.map((subject) => {
                                const selected = selectedId === subject.value;

                                return (
                                    <button
                                        key={subject.value}
                                        type="button"
                                        onClick={() =>
                                            setSelectedId(subject.value)
                                        }
                                        disabled={processing}
                                        className={cn(
                                            "group flex items-center gap-3 rounded-lg border p-3 text-left transition-all",
                                            selected
                                                ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                                                : "hover:border-primary/40 hover:bg-muted/40",
                                            processing &&
                                                "pointer-events-none opacity-60",
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors",
                                                selected
                                                    ? "bg-primary text-primary-foreground"
                                                    : "bg-primary/10 text-primary group-hover:bg-primary/15",
                                            )}
                                        >
                                            <BookOpen className="h-4 w-4" />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">
                                                {subject.label}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {subject.code || "No code"}
                                            </p>
                                        </div>

                                        {subject.type && (
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    "shrink-0 rounded-full capitalize",
                                                    subject.type === "core"
                                                        ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
                                                        : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300",
                                                )}
                                            >
                                                {subject.type}
                                            </Badge>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </ScrollableFormDialog>
    );
}
