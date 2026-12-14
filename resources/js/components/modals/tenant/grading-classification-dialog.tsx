import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import classifications from "@/routes/grading-classifications";
import type { GradingClassification } from "@/types/grading-classification";
import type { GradingSystemRef } from "@/types/grading-system";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    classification: GradingClassification | null;
    gradingSystems: GradingSystemRef[];
    lockedGradingSystemId?: number;

    onSuccess?: () => void;
}

interface FormData {
    grading_system_id: string;
    name: string;
    minimum_value: string;
    maximum_value: string;
    description: string;
    display_order: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    grading_system_id: "",
    name: "",
    minimum_value: "",
    maximum_value: "",
    description: "",
    display_order: "",
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toNum(value: number | null | undefined): string {
    if (value === null || value === undefined) return "";
    return value.toString();
}

function getInitialData(c: GradingClassification | null): FormData {
    if (!c) return { ...EMPTY_FORM };

    return {
        grading_system_id: c.grading_system_id
            ? String(c.grading_system_id)
            : "",
        name: c.name ?? "",
        minimum_value: toNum(c.minimum_value),
        maximum_value: toNum(c.maximum_value),
        description: c.description ?? "",
        display_order: c.display_order?.toString() ?? "",
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function GradingClassificationDialog({
    open,
    onOpenChange,
    classification,
    gradingSystems,
    lockedGradingSystemId,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = classification !== null;
    const isLocked = typeof lockedGradingSystemId === "number";

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();

        const initial = getInitialData(classification);

        if (isLocked && !initial.grading_system_id) {
            initial.grading_system_id = String(lockedGradingSystemId);
        }

        setData(initial);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, classification?.id, lockedGradingSystemId]);

    const updateField = useCallback(
        (field: keyof FormData, value: string) => {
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

        if (classification) {
            put(classifications.update.url(classification.id), options);
            return;
        }

        post(classifications.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={
                isEditing
                    ? "Edit Grading Classification"
                    : "Create Grading Classification"
            }
            description={
                isEditing
                    ? "Update the classification details below."
                    : "Add a new classification to a grading system."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={
                isEditing ? "Update Classification" : "Create Classification"
            }
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {!isLocked && (
                <div className="space-y-1.5">
                    <Label htmlFor="grading_system_id">
                        Grading System
                        <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <Select
                        value={data.grading_system_id}
                        onValueChange={(v) =>
                            updateField("grading_system_id", v)
                        }
                        disabled={processing}
                    >
                        <SelectTrigger
                            id="grading_system_id"
                            aria-invalid={Boolean(formErrors.grading_system_id)}
                        >
                            <SelectValue placeholder="Select a grading system" />
                        </SelectTrigger>
                        <SelectContent>
                            {gradingSystems.map((s) => (
                                <SelectItem key={s.id} value={String(s.id)}>
                                    {s.name} ({s.code})
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {formErrors.grading_system_id && (
                        <p className="text-xs text-destructive">
                            {formErrors.grading_system_id}
                        </p>
                    )}
                </div>
            )}

            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. First Class"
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
                    <Label htmlFor="minimum_value">
                        Minimum Value
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="minimum_value"
                        type="number"
                        step="any"
                        value={data.minimum_value}
                        onChange={(e) =>
                            updateField("minimum_value", e.target.value)
                        }
                        disabled={processing}
                        required
                        aria-invalid={Boolean(formErrors.minimum_value)}
                    />
                    {formErrors.minimum_value && (
                        <p className="text-xs text-destructive">
                            {formErrors.minimum_value}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="maximum_value">
                        Maximum Value
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="maximum_value"
                        type="number"
                        step="any"
                        value={data.maximum_value}
                        onChange={(e) =>
                            updateField("maximum_value", e.target.value)
                        }
                        min={data.minimum_value || undefined}
                        disabled={processing}
                        required
                        aria-invalid={Boolean(formErrors.maximum_value)}
                    />
                    {formErrors.maximum_value && (
                        <p className="text-xs text-destructive">
                            {formErrors.maximum_value}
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

            <div className="space-y-1.5">
                <Label htmlFor="display_order">Display Order</Label>
                <Input
                    id="display_order"
                    type="number"
                    min={0}
                    value={data.display_order}
                    onChange={(e) =>
                        updateField("display_order", e.target.value)
                    }
                    placeholder="Auto-assigned if blank"
                    disabled={processing}
                    aria-invalid={Boolean(formErrors.display_order)}
                />
                {formErrors.display_order && (
                    <p className="text-xs text-destructive">
                        {formErrors.display_order}
                    </p>
                )}
            </div>
        </ScrollableFormDialog>
    );
}
