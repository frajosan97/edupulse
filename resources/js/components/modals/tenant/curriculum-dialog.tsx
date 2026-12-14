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

import curricula from "@/routes/curricula";
import type { Curriculum } from "@/types/curriculum";
import type { GradingSystemRef } from "@/types/class-model";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    curriculum: Curriculum | null;
    gradingSystems: GradingSystemRef[];
    onSuccess?: () => void;
}

interface FormData {
    grading_system_id: string;
    name: string;
    code: string;
    description: string;
    is_default: boolean;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    grading_system_id: "",
    name: "",
    code: "",
    description: "",
    is_default: false,
    is_active: true,
};

function getInitialData(c: Curriculum | null): FormData {
    if (!c) return { ...EMPTY_FORM };
    return {
        grading_system_id: c.grading_system_id
            ? String(c.grading_system_id)
            : "",
        name: c.name ?? "",
        code: c.code ?? "",
        description: c.description ?? "",
        is_default: Boolean(c.is_default),
        is_active: Boolean(c.is_active),
    };
}

export default function CurriculumDialog({
    open,
    onOpenChange,
    curriculum,
    gradingSystems,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = curriculum !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(curriculum));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, curriculum?.id]);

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

        if (curriculum) {
            put(curricula.update.url(curriculum.id), options);
            return;
        }
        post(curricula.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Curriculum" : "Create Curriculum"}
            description={
                isEditing
                    ? "Update the curriculum details below."
                    : "Add a new curriculum."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Curriculum" : "Create Curriculum"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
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

            <div className="space-y-1.5">
                <Label htmlFor="grading_system_id">Grading System</Label>
                <Select
                    value={data.grading_system_id}
                    onValueChange={(v) => updateField("grading_system_id", v)}
                    disabled={processing}
                >
                    <SelectTrigger id="grading_system_id">
                        <SelectValue placeholder="Optional — uses global default" />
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

            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    disabled={processing}
                    maxLength={500}
                    rows={3}
                />
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="is_default">Default</Label>
                    <p className="text-xs text-muted-foreground">
                        Only one default curriculum.
                    </p>
                </div>
                <Switch
                    id="is_default"
                    checked={data.is_default}
                    onCheckedChange={(v) => updateField("is_default", v)}
                    disabled={processing}
                />
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="is_active">Active</Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive curricula are hidden from selection.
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
