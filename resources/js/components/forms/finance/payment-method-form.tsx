// resources/js/components/finance/payment-method-form.tsx
import { useForm } from "@inertiajs/react";
import {
    CreditCard,
    Eye,
    EyeOff,
    FileText,
    KeyRound,
    Loader2,
    Lock,
    Save,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { FormGrid, FormSection } from "@/components/forms/components";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export interface SchemaKey {
    label: string;
    required?: boolean;
    sensitive?: boolean;
    options?: string[];
    default?: string;
}

export interface SchemaType {
    value: string;
    label: string;
    keys: Record<string, SchemaKey>;
}

export interface PaymentMethodFormData {
    type: string;
    name: string;
    is_active: boolean;
    is_default: boolean;
    instructions: string;
    sort_order: number;
    credentials: Record<string, string>;
}

interface Props {
    types: SchemaType[];
    initial?: Partial<PaymentMethodFormData>;
    initialCredentials?: Record<string, string>;
    submitUrl: string;
    method: "post" | "put";
    submitLabel: string;
    cancelHref: string;
}

const SELECT_TRIGGER_CLASS =
    "h-9 w-full min-w-0 bg-background [&>span]:min-w-0 [&>span]:truncate";
const SELECT_CONTENT_CLASS =
    "max-h-72 max-w-[calc(100vw-2rem)] space-y-1 p-1.5";
const SELECT_ITEM_CLASS = "rounded-lg py-2 leading-snug";

function defaultCredentials(
    type: SchemaType | undefined,
): Record<string, string> {
    if (!type) return {};
    const out: Record<string, string> = {};
    for (const [key, meta] of Object.entries(type.keys)) {
        out[key] = meta.default ?? "";
    }
    return out;
}

function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <p className="text-[11px] font-medium text-destructive">{message}</p>
    );
}

export function PaymentMethodForm({
    types,
    initial,
    initialCredentials = {},
    submitUrl,
    method,
    submitLabel,
    cancelHref,
}: Props) {
    const initialType = initial?.type ?? types[0]?.value ?? "";
    const initialSchema = types.find((t) => t.value === initialType);

    const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>(
        {},
    );

    const { data, setData, post, put, processing, errors } =
        useForm<PaymentMethodFormData>({
            type: initialType,
            name: initial?.name ?? "",
            is_active: initial?.is_active ?? true,
            is_default: initial?.is_default ?? false,
            instructions: initial?.instructions ?? "",
            sort_order: initial?.sort_order ?? 0,
            credentials: {
                ...defaultCredentials(initialSchema),
                ...initialCredentials,
            },
        });

    const currentSchema = useMemo(
        () => types.find((t) => t.value === data.type),
        [types, data.type],
    );

    const handleTypeChange = (nextType: string) => {
        const nextSchema = types.find((t) => t.value === nextType);
        setRevealedKeys({});
        setData((prev) => ({
            ...prev,
            type: nextType,
            credentials: defaultCredentials(nextSchema),
        }));
    };

    const handleCredentialChange = (key: string, value: string) => {
        setData("credentials", { ...data.credentials, [key]: value });
    };

    const toggleReveal = (key: string) => {
        setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (method === "post") {
            post(submitUrl, { preserveScroll: true });
        } else {
            put(submitUrl, { preserveScroll: true });
        }
    };

    const errs = errors as Record<string, string | undefined>;
    const credentialEntries = currentSchema
        ? Object.entries(currentSchema.keys)
        : [];

    return (
        <form onSubmit={submit} noValidate className="w-full space-y-5">
            {/* 1. Method & Display Settings */}
            <FormSection
                title="Payment method details"
                description="Choose the provider type, payer-facing label, and availability."
                icon={CreditCard}
                columns={1}
            >
                <FormGrid sm={2} xl={3} className="gap-4 sm:gap-5">
                    <div className="min-w-0 space-y-1.5">
                        <Label htmlFor="type">
                            Method type{" "}
                            <span className="text-destructive">*</span>
                        </Label>
                        <Select
                            value={data.type}
                            onValueChange={handleTypeChange}
                            disabled={processing}
                        >
                            <SelectTrigger
                                id="type"
                                aria-invalid={Boolean(errs.type)}
                                className={cn(
                                    SELECT_TRIGGER_CLASS,
                                    errs.type && "border-destructive",
                                )}
                            >
                                <SelectValue placeholder="Select type…" />
                            </SelectTrigger>
                            <SelectContent
                                position="popper"
                                sideOffset={6}
                                className={SELECT_CONTENT_CLASS}
                            >
                                {types.map((t) => (
                                    <SelectItem
                                        key={t.value}
                                        value={t.value}
                                        className={SELECT_ITEM_CLASS}
                                    >
                                        {t.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError message={errs.type} />
                    </div>

                    <div className="min-w-0 space-y-1.5">
                        <Label htmlFor="name">
                            Display name{" "}
                            <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="name"
                            value={data.name}
                            onChange={(e) => setData("name", e.target.value)}
                            placeholder="e.g. M-Pesa Paybill 123456"
                            disabled={processing}
                            aria-invalid={Boolean(errs.name)}
                            className={cn(
                                "w-full",
                                errs.name && "border-destructive",
                            )}
                        />
                        <FieldError message={errs.name} />
                    </div>

                    <div className="min-w-0 space-y-1.5 sm:col-span-2 xl:col-span-1">
                        <Label htmlFor="sort_order">Sort order</Label>
                        <Input
                            id="sort_order"
                            type="number"
                            min={0}
                            max={999}
                            value={data.sort_order}
                            onChange={(e) =>
                                setData(
                                    "sort_order",
                                    Number(e.target.value) || 0,
                                )
                            }
                            disabled={processing}
                            aria-invalid={Boolean(errs.sort_order)}
                            className={cn(
                                "w-full tabular-nums",
                                errs.sort_order && "border-destructive",
                            )}
                        />
                        <FieldError message={errs.sort_order} />
                    </div>
                </FormGrid>

                {/* Status toggles */}
                <FormGrid sm={2} xl={2} className="gap-3 pt-1">
                    <label
                        htmlFor="is_active"
                        className={cn(
                            "flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/75 bg-muted/20 px-3.5 py-3 transition-colors hover:bg-muted/35",
                            data.is_active &&
                                "border-primary/25 bg-primary/[0.03]",
                        )}
                    >
                        <div className="min-w-0 space-y-0.5">
                            <span className="block text-sm font-medium text-foreground">
                                Active
                            </span>
                            <span className="block text-xs text-muted-foreground">
                                Show this method to payers on invoices &
                                checkout.
                            </span>
                        </div>
                        <Switch
                            id="is_active"
                            checked={data.is_active}
                            onCheckedChange={(v) => setData("is_active", v)}
                            disabled={processing}
                        />
                    </label>

                    <label
                        htmlFor="is_default"
                        className={cn(
                            "flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border/75 bg-muted/20 px-3.5 py-3 transition-colors hover:bg-muted/35",
                            data.is_default &&
                                "border-primary/25 bg-primary/[0.03]",
                        )}
                    >
                        <div className="min-w-0 space-y-0.5">
                            <span className="block text-sm font-medium text-foreground">
                                Default method
                            </span>
                            <span className="block text-xs text-muted-foreground">
                                Pre-select this option automatically for new
                                payments.
                            </span>
                        </div>
                        <Switch
                            id="is_default"
                            checked={data.is_default}
                            onCheckedChange={(v) => setData("is_default", v)}
                            disabled={processing}
                        />
                    </label>
                </FormGrid>
            </FormSection>

            {/* 2. Encrypted Credentials */}
            {currentSchema && credentialEntries.length > 0 && (
                <FormSection
                    title={`${currentSchema.label} credentials`}
                    description="Stored encrypted at rest and never sent back to the browser."
                    icon={KeyRound}
                    columns={1}
                    actions={
                        <Badge
                            variant="secondary"
                            className="h-6 gap-1 rounded-lg px-2 text-[11px] font-medium"
                        >
                            <Lock className="h-3 w-3" />
                            Encrypted
                        </Badge>
                    }
                >
                    <FormGrid sm={2} xl={2} className="gap-4 sm:gap-5">
                        {credentialEntries.map(([key, meta]) => {
                            const errorKey = `credentials.${key}`;
                            const value = data.credentials[key] ?? "";
                            const isRevealed = Boolean(revealedKeys[key]);
                            const hasError = Boolean(errs[errorKey]);

                            return (
                                <div key={key} className="min-w-0 space-y-1.5">
                                    <Label htmlFor={`cred-${key}`}>
                                        {meta.label}
                                        {meta.required && (
                                            <span className="ml-1 text-destructive">
                                                *
                                            </span>
                                        )}
                                    </Label>

                                    {meta.options ? (
                                        <Select
                                            value={value}
                                            onValueChange={(v) =>
                                                handleCredentialChange(key, v)
                                            }
                                            disabled={processing}
                                        >
                                            <SelectTrigger
                                                id={`cred-${key}`}
                                                aria-invalid={hasError}
                                                className={cn(
                                                    SELECT_TRIGGER_CLASS,
                                                    hasError &&
                                                        "border-destructive",
                                                )}
                                            >
                                                <SelectValue placeholder="Select…" />
                                            </SelectTrigger>
                                            <SelectContent
                                                position="popper"
                                                sideOffset={6}
                                                className={SELECT_CONTENT_CLASS}
                                            >
                                                {meta.options.map((o) => (
                                                    <SelectItem
                                                        key={o}
                                                        value={o}
                                                        className={
                                                            SELECT_ITEM_CLASS
                                                        }
                                                    >
                                                        {o}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    ) : (
                                        <div className="relative">
                                            <Input
                                                id={`cred-${key}`}
                                                type={
                                                    meta.sensitive &&
                                                    !isRevealed
                                                        ? "password"
                                                        : "text"
                                                }
                                                value={value}
                                                onChange={(e) =>
                                                    handleCredentialChange(
                                                        key,
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={
                                                    method === "put" &&
                                                    meta.sensitive
                                                        ? "Leave blank to keep existing"
                                                        : undefined
                                                }
                                                disabled={processing}
                                                autoComplete="off"
                                                aria-invalid={hasError}
                                                className={cn(
                                                    "w-full",
                                                    meta.sensitive && "pr-9",
                                                    hasError &&
                                                        "border-destructive",
                                                )}
                                            />
                                            {meta.sensitive && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleReveal(key)
                                                    }
                                                    disabled={processing}
                                                    aria-label={
                                                        isRevealed
                                                            ? `Hide ${meta.label}`
                                                            : `Show ${meta.label}`
                                                    }
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                                                >
                                                    {isRevealed ? (
                                                        <EyeOff className="h-3.5 w-3.5" />
                                                    ) : (
                                                        <Eye className="h-3.5 w-3.5" />
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    <FieldError message={errs[errorKey]} />
                                </div>
                            );
                        })}
                    </FormGrid>
                </FormSection>
            )}

            {/* 3. Payer Instructions */}
            <FormSection
                title="Instructions for payers"
                description="Optional guidance displayed alongside invoices and the payment portal."
                icon={FileText}
                columns={1}
            >
                <div className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="instructions">Payment notes</Label>
                        <span className="text-[11px] tabular-nums text-muted-foreground">
                            {data.instructions.length} / 2000
                        </span>
                    </div>
                    <Textarea
                        id="instructions"
                        value={data.instructions}
                        onChange={(e) =>
                            setData("instructions", e.target.value)
                        }
                        placeholder="e.g. Use your admission number as the account reference when paying via Paybill…"
                        rows={3}
                        maxLength={2000}
                        disabled={processing}
                        aria-invalid={Boolean(errs.instructions)}
                        className={cn(
                            "w-full",
                            errs.instructions && "border-destructive",
                        )}
                    />
                    <FieldError message={errs.instructions} />
                </div>
            </FormSection>

            {/* Footer Actions */}
            <div className="sticky bottom-3 z-20 flex flex-col-reverse gap-2 rounded-2xl border border-border/80 bg-background/90 px-4 py-3 shadow-[0_8px_24px_-6px_rgb(0_0_0_/_0.08)] backdrop-blur-md sm:bottom-4 sm:flex-row sm:items-center sm:justify-end sm:px-5">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    asChild
                    className="h-9 w-full rounded-xl px-4 sm:w-auto"
                >
                    <a href={cancelHref}>Cancel</a>
                </Button>
                <Button
                    type="submit"
                    size="sm"
                    disabled={processing}
                    className="h-9 w-full rounded-xl px-5 shadow-sm sm:w-auto sm:min-w-[150px]"
                >
                    {processing ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Save className="mr-2 h-4 w-4" />
                    )}
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
}
