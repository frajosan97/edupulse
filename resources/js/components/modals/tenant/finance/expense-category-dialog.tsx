// resources/js/components/modals/tenant/finance/expense-category-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import expenseCategories from "@/routes/expense-categories";
import type { ExpenseCategory, Option } from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    category: ExpenseCategory | null;
    chartAccounts: Option[];
    onSuccess?: () => void;
}

interface FormData {
    name: string;
    code: string;
    chart_account_id: string;
    description: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    name: "",
    code: "",
    chart_account_id: "",
    description: "",
    is_active: true,
};

function getInitialData(category: ExpenseCategory | null): FormData {
    if (!category) return { ...EMPTY_FORM };

    return {
        name: category.name ?? "",
        code: category.code ?? "",
        chart_account_id: category.chart_account_id
            ? String(category.chart_account_id)
            : "",
        description: category.description ?? "",
        is_active: category.is_active ?? true,
    };
}

export default function ExpenseCategoryDialog({
    open,
    onOpenChange,
    category,
    chartAccounts,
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

        // Build the payload per-mode:
        // - create: includes `code` (null if blank → service auto-generates)
        // - update: omits `code` entirely (service ignores it)
        transform((current): Record<string, unknown> => {
            const base = {
                name: current.name.trim(),
                chart_account_id: current.chart_account_id,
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
                // Reset transform so the next open/create doesn't inherit the
                // update-mode payload shape.
                transform((d) => d);
                onSuccess?.();
            },
        };

        if (category) {
            put(expenseCategories.update.url(category.id), options);
            return;
        }

        post(expenseCategories.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={
                isEditing ? "Edit Expense Category" : "Create Expense Category"
            }
            description={
                isEditing
                    ? "Update the expense category details below."
                    : "Add a new expense category mapped to a chart of accounts entry."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Category" : "Create Category"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {/* Name */}
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Name
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Utilities, Salaries"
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

            {/* Code */}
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

            {/* Chart account */}
            <div className="space-y-1.5">
                <Label>
                    Chart of Accounts
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Select
                    value={data.chart_account_id}
                    onValueChange={(v) => updateField("chart_account_id", v)}
                    disabled={processing}
                >
                    <SelectTrigger
                        aria-invalid={Boolean(formErrors.chart_account_id)}
                    >
                        <SelectValue placeholder="Select expense account" />
                    </SelectTrigger>
                    <SelectContent>
                        {chartAccounts.map((account) => (
                            <SelectItem
                                key={account.value}
                                value={String(account.value)}
                            >
                                {account.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {formErrors.chart_account_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.chart_account_id}
                    </p>
                )}
                <p className="text-xs text-muted-foreground">
                    Approved expenses in this category post to this account.
                </p>
            </div>

            {/* Description */}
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

            {/* Is active */}
            <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                    <Label htmlFor="is_active" className="cursor-pointer">
                        Active
                    </Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive categories cannot be used on new expenses.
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
