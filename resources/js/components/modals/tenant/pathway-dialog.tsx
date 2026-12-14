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

import pathways from "@/routes/pathways";
import type { Pathway } from "@/types/pathway";
import type { CurriculumRef } from "@/types/curriculum";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    pathway: Pathway | null;
    curricula: CurriculumRef[];
    onSuccess?: () => void;
}

interface FormData {
    curriculum_id: string;
    name: string;
    code: string;
    description: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    curriculum_id: "",
    name: "",
    code: "",
    description: "",
    is_active: true,
};

function getInitialData(p: Pathway | null): FormData {
    if (!p) return { ...EMPTY_FORM };
    return {
        curriculum_id: p.curriculum_id ? String(p.curriculum_id) : "",
        name: p.name ?? "",
        code: p.code ?? "",
        description: p.description ?? "",
        is_active: Boolean(p.is_active),
    };
}

export default function PathwayDialog({
    open,
    onOpenChange,
    pathway,
    curricula,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = pathway !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(pathway));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, pathway?.id]);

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

        if (pathway) {
            put(pathways.update.url(pathway.id), options);
            return;
        }
        post(pathways.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Pathway" : "Create Pathway"}
            description={
                isEditing
                    ? "Update the pathway details below."
                    : "Add a new pathway to a curriculum."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Pathway" : "Create Pathway"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            <div className="space-y-1.5">
                <Label htmlFor="curriculum_id">
                    Curriculum<span className="ml-1 text-destructive">*</span>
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
                    <Label htmlFor="is_active">Active</Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive pathways are hidden from selection.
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
