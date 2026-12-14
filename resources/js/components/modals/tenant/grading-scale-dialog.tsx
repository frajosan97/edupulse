import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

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

import gradingScales from "@/routes/grading-scales";
import type { GradingScale } from "@/types/grading-scale";
import type { GradingSystemRef } from "@/types/grading-system";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    scale: GradingScale | null;
    gradingSystems: GradingSystemRef[];
    lockedGradingSystemId?: number;

    onSuccess?: () => void;
}

interface FormData {
    grading_system_id: string;
    grade: string;
    grade_label: string;
    minimum_score: string;
    maximum_score: string;
    points: string;
    description: string;
    remark: string;
    swahili_remark: string;
    display_order: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const EMPTY_FORM: FormData = {
    grading_system_id: "",
    grade: "",
    grade_label: "",
    minimum_score: "",
    maximum_score: "",
    points: "",
    description: "",
    remark: "",
    swahili_remark: "",
    display_order: "",
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function toNum(value: number | null | undefined): string {
    if (value === null || value === undefined) return "";
    return value.toString();
}

function getInitialData(scale: GradingScale | null): FormData {
    if (!scale) return { ...EMPTY_FORM };

    return {
        grading_system_id: scale.grading_system_id
            ? String(scale.grading_system_id)
            : "",
        grade: scale.grade ?? "",
        grade_label: scale.grade_label ?? "",
        minimum_score: toNum(scale.minimum_score),
        maximum_score: toNum(scale.maximum_score),
        points: toNum(scale.points),
        description: scale.description ?? "",
        remark: scale.remark ?? "",
        swahili_remark: scale.swahili_remark ?? "",
        display_order: scale.display_order?.toString() ?? "",
    };
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function GradingScaleDialog({
    open,
    onOpenChange,
    scale,
    gradingSystems,
    lockedGradingSystemId,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = scale !== null;
    const isLocked = typeof lockedGradingSystemId === "number";

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }

        clearErrors();

        const initial = getInitialData(scale);

        if (isLocked && !initial.grading_system_id) {
            initial.grading_system_id = String(lockedGradingSystemId);
        }

        setData(initial);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, scale?.id, lockedGradingSystemId]);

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

        if (scale) {
            put(gradingScales.update.url(scale.id), options);
            return;
        }

        post(gradingScales.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Grading Scale" : "Create Grading Scale"}
            description={
                isEditing
                    ? "Update the grading scale details below."
                    : "Add a new grading scale to a grading system."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Scale" : "Create Scale"}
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="grade">
                        Grade
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="grade"
                        value={data.grade}
                        onChange={(e) => updateField("grade", e.target.value)}
                        placeholder="e.g. A"
                        disabled={processing}
                        required
                        maxLength={20}
                        aria-invalid={Boolean(formErrors.grade)}
                    />
                    {formErrors.grade && (
                        <p className="text-xs text-destructive">
                            {formErrors.grade}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="grade_label">Grade Label</Label>
                    <Input
                        id="grade_label"
                        value={data.grade_label}
                        onChange={(e) =>
                            updateField("grade_label", e.target.value)
                        }
                        placeholder="e.g. Excellent"
                        disabled={processing}
                        maxLength={120}
                        aria-invalid={Boolean(formErrors.grade_label)}
                    />
                    {formErrors.grade_label && (
                        <p className="text-xs text-destructive">
                            {formErrors.grade_label}
                        </p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="minimum_score">
                        Minimum Score
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="minimum_score"
                        type="number"
                        step="any"
                        value={data.minimum_score}
                        onChange={(e) =>
                            updateField("minimum_score", e.target.value)
                        }
                        disabled={processing}
                        required
                        aria-invalid={Boolean(formErrors.minimum_score)}
                    />
                    {formErrors.minimum_score && (
                        <p className="text-xs text-destructive">
                            {formErrors.minimum_score}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="maximum_score">
                        Maximum Score
                        <span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="maximum_score"
                        type="number"
                        step="any"
                        value={data.maximum_score}
                        onChange={(e) =>
                            updateField("maximum_score", e.target.value)
                        }
                        min={data.minimum_score || undefined}
                        disabled={processing}
                        required
                        aria-invalid={Boolean(formErrors.maximum_score)}
                    />
                    {formErrors.maximum_score && (
                        <p className="text-xs text-destructive">
                            {formErrors.maximum_score}
                        </p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="points">Points</Label>
                    <Input
                        id="points"
                        type="number"
                        step="any"
                        value={data.points}
                        onChange={(e) => updateField("points", e.target.value)}
                        disabled={processing}
                        aria-invalid={Boolean(formErrors.points)}
                    />
                    {formErrors.points && (
                        <p className="text-xs text-destructive">
                            {formErrors.points}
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
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="remark">Remark</Label>
                <Input
                    id="remark"
                    value={data.remark}
                    onChange={(e) => updateField("remark", e.target.value)}
                    disabled={processing}
                    maxLength={255}
                    aria-invalid={Boolean(formErrors.remark)}
                />
                {formErrors.remark && (
                    <p className="text-xs text-destructive">
                        {formErrors.remark}
                    </p>
                )}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="swahili_remark">Swahili Remark</Label>
                <Input
                    id="swahili_remark"
                    value={data.swahili_remark}
                    onChange={(e) =>
                        updateField("swahili_remark", e.target.value)
                    }
                    disabled={processing}
                    maxLength={255}
                    aria-invalid={Boolean(formErrors.swahili_remark)}
                />
                {formErrors.swahili_remark && (
                    <p className="text-xs text-destructive">
                        {formErrors.swahili_remark}
                    </p>
                )}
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
                    aria-invalid={Boolean(formErrors.description)}
                />
                {formErrors.description && (
                    <p className="text-xs text-destructive">
                        {formErrors.description}
                    </p>
                )}
            </div>
        </ScrollableFormDialog>
    );
}
