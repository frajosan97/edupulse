import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import classes from "@/routes/classes";
import type {
    ClassModel,
    CurriculumRef,
    GradingSystemRef,
} from "@/types/class-model";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    classModel: ClassModel | null;
    curricula: CurriculumRef[];
    gradingSystems: GradingSystemRef[];
    onSuccess?: () => void;
}

interface FormData {
    curriculum_id: string;
    grading_system_id: string;
    name: string;
    code: string;
    level_order: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    curriculum_id: "",
    grading_system_id: "",
    name: "",
    code: "",
    level_order: "0",
    is_active: true,
};

function getInitialData(c: ClassModel | null): FormData {
    if (!c) return { ...EMPTY_FORM };
    return {
        curriculum_id: c.curriculum_id ? String(c.curriculum_id) : "",
        grading_system_id: c.grading_system_id
            ? String(c.grading_system_id)
            : "",
        name: c.name ?? "",
        code: c.code ?? "",
        level_order: c.level_order?.toString() ?? "0",
        is_active: Boolean(c.is_active),
    };
}

export default function ClassModelDialog({
    open,
    onOpenChange,
    classModel,
    curricula,
    gradingSystems,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = classModel !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(classModel));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, classModel?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData(field, value);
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

        if (classModel) {
            put(classes.update.url(classModel.id), options);
            return;
        }
        post(classes.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Class" : "Create Class"}
            description={
                isEditing
                    ? "Update the class details below."
                    : "Add a new class to a curriculum."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Class" : "Create Class"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                        <SelectTrigger
                            id="curriculum_id"
                            aria-invalid={Boolean(formErrors.curriculum_id)}
                        >
                            <SelectValue placeholder="Select a curriculum" />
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

            <div className="space-y-1.5">
                <Label htmlFor="level_order">
                    Level Order<span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="level_order"
                    type="number"
                    min={0}
                    value={data.level_order}
                    onChange={(e) => updateField("level_order", e.target.value)}
                    disabled={processing}
                    required
                    aria-invalid={Boolean(formErrors.level_order)}
                />
                {formErrors.level_order && (
                    <p className="text-xs text-destructive">
                        {formErrors.level_order}
                    </p>
                )}
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="is_active">Active</Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive classes are hidden from selection.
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
