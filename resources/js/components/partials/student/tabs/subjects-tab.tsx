import { BookOpen } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { Student } from "@/types/student";

export function SubjectsTab({ student }: { student: Student }) {
    const subjects = student.class_enrolment?.subjects ?? [];

    if (subjects.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                    <BookOpen className="h-7 w-7 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold">
                        No subjects enrolled
                    </p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Subjects chosen for this student's current class will
                        appear here.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
                {subjects.length} subject{subjects.length === 1 ? "" : "s"}{" "}
                enrolled
            </p>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {subjects.map((subject) => (
                    <div
                        key={subject.id}
                        className="flex items-center gap-3 rounded-lg border bg-card p-3"
                    >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <BookOpen className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                                {subject.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                                {subject.code || "No code"}
                            </p>
                        </div>

                        {subject.status && (
                            <Badge
                                variant="outline"
                                className="rounded-full capitalize"
                            >
                                {subject.status}
                            </Badge>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
