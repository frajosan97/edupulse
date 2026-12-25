// resources/js/components/modals/tenant/finance/financial-account-dialog.tsx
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

import financialAccounts from "@/routes/financial-accounts";
import type {
    FinancialAccount,
    FinancialAccountFormOptions,
    StringOption,
} from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    account: FinancialAccount | null;
    options: FinancialAccountFormOptions;
    onSuccess?: () => void;
}

interface FormData {
    chart_account_id: string;
    name: string;
    account_type: string;
    provider: string;
    account_number: string;
    branch: string;
    currency: string;
    is_default: boolean;
    is_active: boolean;
    description: string;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    chart_account_id: "",
    name: "",
    account_type: "",
    provider: "",
    account_number: "",
    branch: "",
    currency: "",
    is_default: false,
    is_active: true,
    description: "",
};

function getInitialData(
    account: FinancialAccount | null,
    defaultCurrency: string,
    defaultAccountType: string,
): FormData {
    if (!account) {
        return {
            ...EMPTY_FORM,
            currency: defaultCurrency,
            account_type: defaultAccountType,
        };
    }

    return {
        chart_account_id: account.chart_account_id
            ? String(account.chart_account_id)
            : "",
        name: account.name ?? "",
        account_type: account.account_type ?? defaultAccountType,
        provider: account.provider ?? "",
        account_number: account.account_number ?? "",
        branch: account.branch ?? "",
        currency: account.currency ?? defaultCurrency,
        is_default: account.is_default ?? false,
        is_active: account.is_active ?? true,
        description: account.description ?? "",
    };
}

export default function FinancialAccountDialog({
    open,
    onOpenChange,
    account,
    options,
    onSuccess,
}: Props) {
    const chartAccounts = options.chart_accounts ?? [];
    const currencies: StringOption[] = options.currencies ?? [];
    const accountTypes: StringOption[] = options.account_types ?? [];

    // Defaults come from the backend-provided lists — never hardcoded.
    const defaultCurrency = currencies[0]?.value ?? "";
    const defaultAccountType = accountTypes[0]?.value ?? "";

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
        setData(getInitialData(account, defaultCurrency, defaultAccountType));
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
                chart_account_id: current.chart_account_id,
                name: current.name.trim(),
                account_type: current.account_type,
                provider: current.provider.trim() || null,
                account_number: current.account_number.trim() || null,
                branch: current.branch.trim() || null,
                currency: current.currency,
                is_active: current.is_active,
                description: current.description.trim() || null,
            };

            // `is_default` only sent on create; update never touches it
            // (use the dedicated setDefault action).
            return account ? base : { ...base, is_default: current.is_default };
        });

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                transform((d) => d);
                onSuccess?.();
            },
        };

        if (account) {
            put(financialAccounts.update.url(account.id), opts);
            return;
        }

        post(financialAccounts.store.url(), opts);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={
                isEditing
                    ? "Edit Financial Account"
                    : "Create Financial Account"
            }
            description={
                isEditing
                    ? "Update the financial account details below."
                    : "Add a new cash, bank or mobile money account."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Account" : "Create Account"}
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
                    placeholder="e.g. Main Bank Account"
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

            {/* Chart account */}
            <div className="space-y-1.5">
                <Label>
                    Chart of Accounts
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Select
                    value={data.chart_account_id}
                    onValueChange={(v) => updateField("chart_account_id", v)}
                    disabled={processing || chartAccounts.length === 0}
                >
                    <SelectTrigger
                        aria-invalid={Boolean(formErrors.chart_account_id)}
                    >
                        <SelectValue placeholder="Select chart account" />
                    </SelectTrigger>
                    <SelectContent>
                        {chartAccounts.map((a) => (
                            <SelectItem key={a.value} value={String(a.value)}>
                                {a.label}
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
                    Transactions on this financial account post to this ledger
                    account.
                </p>
            </div>

            {/* Account type — driven by backend account_types */}
            <div className="space-y-1.5">
                <Label>
                    Type
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Select
                    value={data.account_type}
                    onValueChange={(v) => updateField("account_type", v)}
                    disabled={processing || accountTypes.length === 0}
                >
                    <SelectTrigger
                        aria-invalid={Boolean(formErrors.account_type)}
                    >
                        <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                        {accountTypes.map((t) => (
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

            {/* Provider */}
            <div className="space-y-1.5">
                <Label htmlFor="provider">Provider</Label>
                <Input
                    id="provider"
                    value={data.provider}
                    onChange={(e) => updateField("provider", e.target.value)}
                    placeholder="e.g. Equity Bank, M-Pesa"
                    disabled={processing}
                    maxLength={255}
                    aria-invalid={Boolean(formErrors.provider)}
                />
                {formErrors.provider && (
                    <p className="text-xs text-destructive">
                        {formErrors.provider}
                    </p>
                )}
            </div>

            {/* Account number */}
            <div className="space-y-1.5">
                <Label htmlFor="account_number">Account Number</Label>
                <Input
                    id="account_number"
                    value={data.account_number}
                    onChange={(e) =>
                        updateField("account_number", e.target.value)
                    }
                    placeholder="Bank or mobile money number"
                    disabled={processing}
                    maxLength={100}
                    aria-invalid={Boolean(formErrors.account_number)}
                />
                {formErrors.account_number && (
                    <p className="text-xs text-destructive">
                        {formErrors.account_number}
                    </p>
                )}
            </div>

            {/* Branch */}
            <div className="space-y-1.5">
                <Label htmlFor="branch">Branch</Label>
                <Input
                    id="branch"
                    value={data.branch}
                    onChange={(e) => updateField("branch", e.target.value)}
                    placeholder="Optional branch name"
                    disabled={processing}
                    maxLength={255}
                    aria-invalid={Boolean(formErrors.branch)}
                />
                {formErrors.branch && (
                    <p className="text-xs text-destructive">
                        {formErrors.branch}
                    </p>
                )}
            </div>

            {/* Currency — driven by backend currencies */}
            <div className="space-y-1.5">
                <Label>
                    Currency
                    <span className="ml-1 text-destructive">*</span>
                </Label>
                <Select
                    value={data.currency}
                    onValueChange={(v) => updateField("currency", v)}
                    disabled={processing || currencies.length === 0}
                >
                    <SelectTrigger aria-invalid={Boolean(formErrors.currency)}>
                        <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                        {currencies.map((c) => (
                            <SelectItem key={c.value} value={c.value}>
                                {c.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                {formErrors.currency && (
                    <p className="text-xs text-destructive">
                        {formErrors.currency}
                    </p>
                )}
                {currencies.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                        No currencies are configured on this system.
                    </p>
                )}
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

            {/* Is default (create only) */}
            {!isEditing && (
                <div className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                        <Label htmlFor="is_default" className="cursor-pointer">
                            Default account
                        </Label>
                        <p className="text-xs text-muted-foreground">
                            Make this the default account for new transactions.
                        </p>
                    </div>
                    <Switch
                        id="is_default"
                        checked={data.is_default}
                        onCheckedChange={(checked) =>
                            updateField("is_default", checked)
                        }
                        disabled={processing}
                    />
                </div>
            )}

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
