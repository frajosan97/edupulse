import { BookOpen, Plus, X } from "lucide-react";
import { useCallback, useState } from "react";
import { router } from "@inertiajs/react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import students from "@/routes/students";
import type { Student } from "@/types/student";
import { AddStudentSubjectDialog } from "@/components/modals/tenant/add-student-subject-dialog";

export function SubjectsTab({ student }: { student: Student }) {
    const subjects = student.class_enrolment?.subjects ?? [];

    const [addOpen, setAddOpen] = useState(false);

    const isSchoolLevel = student.is_school_level;

    const dropSubject = useCallback(
        (studentSubjectId: number) => {
            router.delete(
                students.subjects.destroy.url({
                    student: student.id,
                    studentSubject: studentSubjectId,
                }),
                {
                    preserveScroll: true,
                    preserveState: true,
                },
            );
        },
        [student.id],
    );

    if (!isSchoolLevel) {
        return null;
    }

    if (!student.class_enrolment) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                    <BookOpen className="h-7 w-7 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold">No class enrolment</p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Enrol the student in a class before managing subjects.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    {subjects.length} subject
                    {subjects.length === 1 ? "" : "s"} enrolled
                </p>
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

            {subjects.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                    <div className="rounded-full bg-muted p-4">
                        <BookOpen className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <div className="space-y-1">
                        <p className="text-sm font-semibold">
                            No subjects enrolled
                        </p>
                        <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                            Subjects chosen for this student's current class
                            will appear here.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {subjects.map((subject) => (
                        <div
                            key={subject.id}
                            className="group flex items-center gap-3 rounded-lg border bg-card p-3"
                        >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <BookOpen className="h-4 w-4" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">
                                    {subject.subject_name ??
                                        subject.subject_display_name ??
                                        "Unknown subject"}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {subject.subject_code || "No code"}
                                </p>
                            </div>

                            <div className="flex items-center gap-1.5">
                                {subject.status && (
                                    <Badge
                                        variant="outline"
                                        className="rounded-full capitalize"
                                    >
                                        {subject.status}
                                    </Badge>
                                )}

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
                                    onClick={() => dropSubject(subject.id)}
                                    aria-label={`Drop ${
                                        subject.subject_name ??
                                        subject.subject_display_name ??
                                        "subject"
                                    }`}
                                >
                                    <X className="h-3.5 w-3.5 text-destructive" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <AddStudentSubjectDialog
                open={addOpen}
                onOpenChange={setAddOpen}
                student={student}
            />
        </div>
    );
}
