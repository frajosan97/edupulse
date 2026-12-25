import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import subjects from "@/routes/subjects";
import type { Subject } from "@/types/subject";
import type { CurriculumRef } from "@/types/curriculum";
import type { Pathway } from "@/types/pathway";
import type { GradingSystemRef } from "@/types/class-model";

interface DepartmentOption {
    value: number;
    label: string;
}

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    subject: Subject | null;
    departments: DepartmentOption[];
    curricula: CurriculumRef[];
    pathways: Pathway[];
    gradingSystems: GradingSystemRef[];
    onSuccess?: () => void;
}

interface FormData {
    department_id: string;
    name: string;
    code: string;
    short_name: string;
    description: string;
    curriculum_id: string;
    pathway_id: string;
    grading_system_id: string;
    type: "core" | "elective";
    has_theory: boolean;
    has_practical: boolean;
    theory_hours: string;
    practical_hours: string;
    passing_score: string;
    max_score: string;
    theory_weightage: string;
    practical_weightage: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    department_id: "",
    name: "",
    code: "",
    short_name: "",
    description: "",
    curriculum_id: "",
    pathway_id: "",
    grading_system_id: "",
    type: "core",
    has_theory: true,
    has_practical: false,
    theory_hours: "",
    practical_hours: "",
    passing_score: "",
    max_score: "",
    theory_weightage: "100",
    practical_weightage: "0",
    is_active: true,
};

function toStr(v: number | null | undefined): string {
    return v === null || v === undefined ? "" : String(v);
}

function getInitialData(s: Subject | null): FormData {
    if (!s) return { ...EMPTY_FORM };
    return {
        department_id: s.department_id ? String(s.department_id) : "",
        name: s.name ?? "",
        code: s.code ?? "",
        short_name: s.short_name ?? "",
        description: s.description ?? "",
        curriculum_id: s.curriculum_id ? String(s.curriculum_id) : "",
        pathway_id: s.pathway_id ? String(s.pathway_id) : "",
        grading_system_id: s.grading_system_id
            ? String(s.grading_system_id)
            : "",
        type: s.type ?? "core",
        has_theory: Boolean(s.has_theory),
        has_practical: Boolean(s.has_practical),
        theory_hours: toStr(s.theory_hours),
        practical_hours: toStr(s.practical_hours),
        passing_score: toStr(s.passing_score),
        max_score: toStr(s.max_score),
        theory_weightage: toStr(s.theory_weightage),
        practical_weightage: toStr(s.practical_weightage),
        is_active: Boolean(s.is_active),
    };
}

export default function SubjectDialog({
    open,
    onOpenChange,
    subject,
    departments,
    curricula,
    pathways,
    gradingSystems,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = subject !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(subject));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, subject?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((current) => ({ ...current, [field]: value }));
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                onSuccess?.();
            },
        };

        if (subject) {
            put(subjects.update.url(subject.id), options);
            return;
        }
        post(subjects.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Subject" : "Create Subject"}
            description={
                isEditing
                    ? "Update the subject details below."
                    : "Add a new subject to a curriculum."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Subject" : "Create Subject"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-2xl"
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="name">
                        Name<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="name"
                        value={data.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        disabled={processing}
                        required
                        maxLength={120}
                        aria-invalid={Boolean(formErrors.name)}
                    />
                    {formErrors.name && (
                        <p className="text-xs text-destructive">
                            {formErrors.name}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="code">
                        Code<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="code"
                        value={data.code}
                        onChange={(e) => updateField("code", e.target.value)}
                        disabled={processing}
                        required
                        maxLength={50}
                        aria-invalid={Boolean(formErrors.code)}
                    />
                    {formErrors.code && (
                        <p className="text-xs text-destructive">
                            {formErrors.code}
                        </p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                    <Label htmlFor="short_name">Short Name</Label>
                    <Input
                        id="short_name"
                        value={data.short_name}
                        onChange={(e) =>
                            updateField("short_name", e.target.value)
                        }
                        disabled={processing}
                        maxLength={20}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="curriculum_id">
                        Curriculum
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.curriculum_id}
                        onValueChange={(v) => updateField("curriculum_id", v)}
                        disabled={processing}
                    >
                        <SelectTrigger id="curriculum_id">
                            <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                            {curricula.map((c) => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                    {c.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {formErrors.curriculum_id && (
                        <p className="text-xs text-destructive">
                            {formErrors.curriculum_id}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="type">
                        Type<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.type}
                        onValueChange={(v) =>
                            updateField("type", v as "core" | "elective")
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="type">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="core">Core</SelectItem>
                            <SelectItem value="elective">Elective</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Department (school-level) */}
            <div className="space-y-1.5">
                <Label htmlFor="department_id">Department</Label>
                <Select
                    value={data.department_id}
                    onValueChange={(v) => updateField("department_id", v)}
                    disabled={processing}
                >
                    <SelectTrigger id="department_id">
                        <SelectValue placeholder="Optional" />
                    </SelectTrigger>
                    <SelectContent>
                        {departments.map((d) => (
                            <SelectItem key={d.value} value={String(d.value)}>
                                {d.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {formErrors.department_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.department_id}
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="pathway_id">Pathway</Label>
                    <Select
                        value={data.pathway_id}
                        onValueChange={(v) => updateField("pathway_id", v)}
                        disabled={processing}
                    >
                        <SelectTrigger id="pathway_id">
                            <SelectValue placeholder="Optional" />
                        </SelectTrigger>
                        <SelectContent>
                            {pathways.map((p) => (
                                <SelectItem key={p.id} value={String(p.id)}>
                                    {p.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="grading_system_id">Grading System</Label>
                    <Select
                        value={data.grading_system_id}
                        onValueChange={(v) =>
                            updateField("grading_system_id", v)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger id="grading_system_id">
                            <SelectValue placeholder="Optional" />
                        </SelectTrigger>
                        <SelectContent>
                            {gradingSystems.map((g) => (
                                <SelectItem key={g.id} value={String(g.id)}>
                                    {g.name} ({g.code})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    disabled={processing}
                    maxLength={500}
                    rows={2}
                />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-md border p-3">
                    <Label htmlFor="has_theory">Has Theory</Label>
                    <Switch
                        id="has_theory"
                        checked={data.has_theory}
                        onCheckedChange={(v) => updateField("has_theory", v)}
                        disabled={processing}
                    />
                </div>
                <div className="flex items-center justify-between rounded-md border p-3">
                    <Label htmlFor="has_practical">Has Practical</Label>
                    <Switch
                        id="has_practical"
                        checked={data.has_practical}
                        onCheckedChange={(v) => updateField("has_practical", v)}
                        disabled={processing}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="space-y-1.5">
                    <Label htmlFor="theory_hours">Theory Hours</Label>
                    <Input
                        id="theory_hours"
                        type="number"
                        min={0}
                        value={data.theory_hours}
                        onChange={(e) =>
                            updateField("theory_hours", e.target.value)
                        }
                        disabled={processing}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="practical_hours">Practical Hours</Label>
                    <Input
                        id="practical_hours"
                        type="number"
                        min={0}
                        value={data.practical_hours}
                        onChange={(e) =>
                            updateField("practical_hours", e.target.value)
                        }
                        disabled={processing}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="passing_score">Passing Score</Label>
                    <Input
                        id="passing_score"
                        type="number"
                        step="any"
                        value={data.passing_score}
                        onChange={(e) =>
                            updateField("passing_score", e.target.value)
                        }
                        disabled={processing}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="max_score">Max Score</Label>
                    <Input
                        id="max_score"
                        type="number"
                        step="any"
                        value={data.max_score}
                        onChange={(e) =>
                            updateField("max_score", e.target.value)
                        }
                        disabled={processing}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="theory_weightage">
                        Theory Weightage (%)
                    </Label>
                    <Input
                        id="theory_weightage"
                        type="number"
                        step="any"
                        min={0}
                        max={100}
                        value={data.theory_weightage}
                        onChange={(e) =>
                            updateField("theory_weightage", e.target.value)
                        }
                        disabled={processing}
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="practical_weightage">
                        Practical Weightage (%)
                    </Label>
                    <Input
                        id="practical_weightage"
                        type="number"
                        step="any"
                        min={0}
                        max={100}
                        value={data.practical_weightage}
                        onChange={(e) =>
                            updateField("practical_weightage", e.target.value)
                        }
                        disabled={processing}
                    />
                </div>
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="is_active">Active</Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive subjects are hidden from selection.
                    </p>
                </div>
                <Switch
                    id="is_active"
                    checked={data.is_active}
                    onCheckedChange={(v) => updateField("is_active", v)}
                    disabled={processing}
                />
            </div>
        </ScrollableFormDialog>
    );
}
