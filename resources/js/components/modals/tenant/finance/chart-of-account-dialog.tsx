// resources/js/components/modals/tenant/finance/chart-of-account-dialog.tsx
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

import chartOfAccounts from "@/routes/chart-of-accounts";
import type { AccountType, ChartOfAccount, Option } from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    account: ChartOfAccount | null;
    parentAccounts?: Option[];
    onSuccess?: () => void;
}

interface FormData {
    parent_id: string;
    account_code: string;
    name: string;
    account_type: AccountType;
    description: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const ACCOUNT_TYPES: Array<{ value: AccountType; label: string }> = [
    { value: "asset", label: "Asset" },
    { value: "liability", label: "Liability" },
    { value: "equity", label: "Equity" },
    { value: "income", label: "Income" },
    { value: "expense", label: "Expense" },
];

const EMPTY_FORM: FormData = {
    parent_id: "",
    account_code: "",
    name: "",
    account_type: "asset",
    description: "",
    is_active: true,
};

function getInitialData(account: ChartOfAccount | null): FormData {
    if (!account) return { ...EMPTY_FORM };

    return {
        parent_id: account.parent_id ? String(account.parent_id) : "",
        account_code: account.account_code ?? "",
        name: account.name ?? "",
        account_type: account.account_type,
        description: account.description ?? "",
        is_active: account.is_active ?? true,
    };
}

export default function ChartOfAccountDialog({
    open,
    onOpenChange,
    account,
    parentAccounts = [],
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

    const isEditing = account !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(account));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, account?.id]);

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
                parent_id: current.parent_id ? Number(current.parent_id) : null,
                name: current.name.trim(),
                account_type: current.account_type,
                description: current.description.trim() || null,
                is_active: current.is_active,
            };

            // `account_code` is set at creation and immutable afterwards.
            return account
                ? base
                : { ...base, account_code: current.account_code.trim() };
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

        if (account) {
            put(chartOfAccounts.update.url(account.id), options);
            return;
        }

        post(chartOfAccounts.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    // Filter the current account out of the parent list when editing so an
    // account can't select itself as its own parent.
    const availableParents = parentAccounts.filter(
        (p) => !(isEditing && account && p.value === account.id),
    );

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Account" : "Create Account"}
            description={
                isEditing
                    ? "Update the account details below."
                    : "Add a new account to your chart of accounts."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Account" : "Create Account"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            {/* Account code */}
            <div className="space-y-1.5">
                <Label htmlFor="account_code">
                    Account Code
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="account_code"
                    value={data.account_code}
                    onChange={(e) =>
                        updateField("account_code", e.target.value)
                    }
                    placeholder="e.g. 1000, 4100"
                    disabled={processing || isEditing}
                    required
                    maxLength={50}
                    aria-invalid={Boolean(formErrors.account_code)}
                />
                {formErrors.account_code && (
                    <p className="text-xs text-destructive">
                        {formErrors.account_code}
                    </p>
                )}
                {isEditing && (
                    <p className="text-xs text-muted-foreground">
                        Account code cannot be changed after creation.
                    </p>
                )}
            </div>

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
                    placeholder="e.g. Cash, Accounts Payable"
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

            {/* Account type */}
            <div className="space-y-1.5">
                <Label>
                    Account Type
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Select
                    value={data.account_type}
                    onValueChange={(v) =>
                        updateField("account_type", v as AccountType)
                    }
                    disabled={processing}
                >
                    <SelectTrigger
                        aria-invalid={Boolean(formErrors.account_type)}
                    >
                        <SelectValue placeholder="Select account type" />
                    </SelectTrigger>
                    <SelectContent>
                        {ACCOUNT_TYPES.map((t) => (
                            <SelectItem key={t.value} value={t.value}>
                                {t.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {formErrors.account_type && (
                    <p className="text-xs text-destructive">
                        {formErrors.account_type}
                    </p>
                )}
            </div>

            {/* Parent account */}
            <div className="space-y-1.5">
                <Label>Parent Account</Label>
                <Select
                    value={data.parent_id || "__none__"}
                    onValueChange={(v) =>
                        updateField("parent_id", v === "__none__" ? "" : v)
                    }
                    disabled={processing}
                >
                    <SelectTrigger aria-invalid={Boolean(formErrors.parent_id)}>
                        <SelectValue placeholder="No parent (top-level)" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="__none__">
                            No parent (top-level)
                        </SelectItem>
                        {availableParents.map((p) => (
                            <SelectItem key={p.value} value={String(p.value)}>
                                {p.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {formErrors.parent_id && (
                    <p className="text-xs text-destructive">
                        {formErrors.parent_id}
                    </p>
                )}
                <p className="text-xs text-muted-foreground">
                    Optional. Parent accounts are used for grouping in
                    statements.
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
                        Inactive accounts cannot be used on new transactions.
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
