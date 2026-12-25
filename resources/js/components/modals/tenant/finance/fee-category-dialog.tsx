// resources/js/components/modals/tenant/finance/fee-category-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import feeCategories from "@/routes/fee-categories";
import type { FeeCategory } from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    category: FeeCategory | null;
    onSuccess?: () => void;
}

interface FormData {
    name: string;
    code: string;
    description: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    name: "",
    code: "",
    description: "",
    is_active: true,
};

function getInitialData(category: FeeCategory | null): FormData {
    if (!category) return { ...EMPTY_FORM };
    return {
        name: category.name ?? "",
        code: category.code ?? "",
        description: category.description ?? "",
        is_active: category.is_active ?? true,
    };
}

export default function FeeCategoryDialog({
    open,
    onOpenChange,
    category,
    onSuccess,
}: Props) {
    const {
        data,
        setData,
        post,
        put,
        transform,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = category !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(category));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, category?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((prev) => ({ ...prev, [field]: value }));
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        transform((current): Record<string, unknown> => {
            const base = {
                name: current.name.trim(),
                description: current.description.trim() || null,
                is_active: current.is_active,
            };
            return category
                ? base
                : { ...base, code: current.code.trim() || null };
        });

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                transform((d) => d);
                onSuccess?.();
            },
        };

        if (category) {
            put(feeCategories.update.url(category.id), options);
            return;
        }
        post(feeCategories.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Fee Category" : "Create Fee Category"}
            description={
                isEditing
                    ? "Update the fee category details below."
                    : "Add a new fee category."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Category" : "Create Category"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Tuition, Boarding"
                    disabled={processing}
                    required
                    maxLength={255}
                    aria-invalid={Boolean(formErrors.name)}
                />
                {formErrors.name && (
                    <p className="text-xs text-destructive">
                        {formErrors.name}
                    </p>
                )}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="code">Code</Label>
                <Input
                    id="code"
                    value={data.code}
                    onChange={(e) => updateField("code", e.target.value)}
                    placeholder="Auto-generated if left blank"
                    disabled={processing || isEditing}
                    maxLength={100}
                    aria-invalid={Boolean(formErrors.code)}
                />
                {formErrors.code && (
                    <p className="text-xs text-destructive">
                        {formErrors.code}
                    </p>
                )}
                {isEditing && (
                    <p className="text-xs text-muted-foreground">
                        Code cannot be changed after creation.
                    </p>
                )}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Optional description"
                    disabled={processing}
                    rows={3}
                    maxLength={1000}
                    aria-invalid={Boolean(formErrors.description)}
                />
                {formErrors.description && (
                    <p className="text-xs text-destructive">
                        {formErrors.description}
                    </p>
                )}
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                    <Label htmlFor="is_active" className="cursor-pointer">
                        Active
                    </Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive categories cannot be used on new fee items.
                    </p>
                </div>
                <Switch
                    id="is_active"
                    checked={data.is_active}
                    onCheckedChange={(checked) =>
                        updateField("is_active", checked)
                    }
                    disabled={processing}
                />
            </div>
        </ScrollableFormDialog>
    );
}
