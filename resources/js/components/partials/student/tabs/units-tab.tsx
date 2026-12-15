import { Layers } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import type { Student } from "@/types/student";

export function UnitsTab({ student }: { student: Student }) {
    const units = student.programme_enrolment?.units ?? [];

    if (units.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                    <Layers className="h-7 w-7 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold">No units registered</p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Units registered for the current academic period will
                        appear here.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
                {units.length} unit{units.length === 1 ? "" : "s"} registered
            </p>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {units.map((unit) => (
                    <div
                        key={unit.id}
                        className="flex items-center gap-3 rounded-lg border bg-card p-3"
                    >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Layers className="h-4 w-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                                {unit.code ? `${unit.code} — ` : ""}
                                {unit.name}
                            </p>
                            {unit.credits != null && (
                                <p className="text-xs text-muted-foreground">
                                    {unit.credits} credit
                                    {unit.credits === 1 ? "" : "s"}
                                </p>
                            )}
                        </div>

                        {unit.status && (
                            <Badge
                                variant="outline"
                                className="rounded-full capitalize"
                            >
                                {unit.status}
                            </Badge>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
