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

import gradingSystems from "@/routes/grading-systems";
import type { GradingSystem, GradingSystemType } from "@/types/grading-system";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    gradingSystem: GradingSystem | null;
    onSuccess?: () => void;
}

interface FormData {
    name: string;
    code: string;
    type: GradingSystemType;
    description: string;
    is_default: boolean;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    name: "",
    code: "",
    type: "844",
    description: "",
    is_default: false,
    is_active: true,
};

const TYPE_OPTIONS: { value: GradingSystemType; label: string }[] = [
    { value: "844", label: "8-4-4" },
    { value: "cbc", label: "CBC" },
    { value: "gpa", label: "GPA" },
];

function getInitialData(system: GradingSystem | null): FormData {
    if (!system) return { ...EMPTY_FORM };
    return {
        name: system.name ?? "",
        code: system.code ?? "",
        type: system.type ?? "844",
        description: system.description ?? "",
        is_default: Boolean(system.is_default),
        is_active: Boolean(system.is_active),
    };
}

export default function GradingSystemDialog({
    open,
    onOpenChange,
    gradingSystem,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = gradingSystem !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(gradingSystem));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, gradingSystem?.id]);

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

        if (gradingSystem) {
            put(gradingSystems.update.url(gradingSystem.id), options);
            return;
        }
        post(gradingSystems.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Grading System" : "Create Grading System"}
            description={
                isEditing
                    ? "Update the grading system details below."
                    : "Add a new grading system."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={
                isEditing ? "Update Grading System" : "Create Grading System"
            }
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Name<span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Kenya 8-4-4"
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="code">
                        Code<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="code"
                        value={data.code}
                        onChange={(e) => updateField("code", e.target.value)}
                        placeholder="e.g. K844"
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

                <div className="space-y-1.5">
                    <Label htmlFor="type">
                        Type<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.type}
                        onValueChange={(v) =>
                            updateField("type", v as GradingSystemType)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger
                            id="type"
                            aria-invalid={Boolean(formErrors.type)}
                        >
                            <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                            {TYPE_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                    {opt.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {formErrors.type && (
                        <p className="text-xs text-destructive">
                            {formErrors.type}
                        </p>
                    )}
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Optional details..."
                    disabled={processing}
                    maxLength={500}
                    rows={3}
                    aria-invalid={Boolean(formErrors.description)}
                />
                {formErrors.description && (
                    <p className="text-xs text-destructive">
                        {formErrors.description}
                    </p>
                )}
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="is_active">Active</Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive systems cannot be selected.
                    </p>
                </div>
                <Switch
                    id="is_active"
                    checked={data.is_active}
                    onCheckedChange={(v) => updateField("is_active", v)}
                    disabled={processing}
                />
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="is_default">Default</Label>
                    <p className="text-xs text-muted-foreground">
                        Only one default per type.
                    </p>
                </div>
                <Switch
                    id="is_default"
                    checked={data.is_default}
                    onCheckedChange={(v) => updateField("is_default", v)}
                    disabled={processing}
                />
            </div>
        </ScrollableFormDialog>
    );
}
