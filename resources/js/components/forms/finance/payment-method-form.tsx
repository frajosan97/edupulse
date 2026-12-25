// resources/js/components/finance/payment-method-form.tsx
import { useForm } from "@inertiajs/react";
import { useMemo } from "react";
import type { FormEvent } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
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
import { Switch } from "@/components/ui/switch";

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
        setData((prev) => ({
            ...prev,
            type: nextType,
            credentials: defaultCredentials(nextSchema),
        }));
    };

    const handleCredentialChange = (key: string, value: string) => {
        setData("credentials", { ...data.credentials, [key]: value });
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

    return (
        <form onSubmit={submit} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="type">
                        Method type <span className="text-destructive">*</span>
                    </Label>
                    <Select
                        value={data.type}
                        onValueChange={handleTypeChange}
                        disabled={processing}
                    >
                        <SelectTrigger id="type">
                            <SelectValue placeholder="Select type…" />
                        </SelectTrigger>
                        <SelectContent>
                            {types.map((t) => (
                                <SelectItem key={t.value} value={t.value}>
                                    {t.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errs.type && (
                        <p className="text-xs text-destructive">{errs.type}</p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="name">
                        Display name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id="name"
                        value={data.name}
                        onChange={(e) => setData("name", e.target.value)}
                        placeholder="e.g. M-Pesa Paybill 123456"
                        disabled={processing}
                        aria-invalid={Boolean(errs.name)}
                    />
                    {errs.name && (
                        <p className="text-xs text-destructive">{errs.name}</p>
                    )}
                </div>
            </div>

            {currentSchema && Object.keys(currentSchema.keys).length > 0 && (
                <div className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
                    <div>
                        <h3 className="text-sm font-semibold text-foreground">
                            {currentSchema.label} credentials
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            These are stored encrypted and never sent back to
                            the browser.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {Object.entries(currentSchema.keys).map(
                            ([key, meta]) => {
                                const errorKey = `credentials.${key}`;
                                const value = data.credentials[key] ?? "";
                                return (
                                    <div key={key} className="space-y-1.5">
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
                                                    handleCredentialChange(
                                                        key,
                                                        v,
                                                    )
                                                }
                                                disabled={processing}
                                            >
                                                <SelectTrigger
                                                    id={`cred-${key}`}
                                                >
                                                    <SelectValue placeholder="Select…" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {meta.options.map((o) => (
                                                        <SelectItem
                                                            key={o}
                                                            value={o}
                                                        >
                                                            {o}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        ) : (
                                            <Input
                                                id={`cred-${key}`}
                                                type={
                                                    meta.sensitive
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
                                                        ? "Leave blank to keep"
                                                        : undefined
                                                }
                                                disabled={processing}
                                                autoComplete="off"
                                                aria-invalid={Boolean(
                                                    errs[errorKey],
                                                )}
                                            />
                                        )}
                                        {errs[errorKey] && (
                                            <p className="text-xs text-destructive">
                                                {errs[errorKey]}
                                            </p>
                                        )}
                                    </div>
                                );
                            },
                        )}
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="sort_order">Sort order</Label>
                    <Input
                        id="sort_order"
                        type="number"
                        min={0}
                        max={999}
                        value={data.sort_order}
                        onChange={(e) =>
                            setData("sort_order", Number(e.target.value) || 0)
                        }
                        disabled={processing}
                    />
                    {errs.sort_order && (
                        <p className="text-xs text-destructive">
                            {errs.sort_order}
                        </p>
                    )}
                </div>

                <div className="flex items-end gap-6">
                    <div className="flex items-center gap-2">
                        <Switch
                            id="is_active"
                            checked={data.is_active}
                            onCheckedChange={(v) => setData("is_active", v)}
                            disabled={processing}
                        />
                        <Label htmlFor="is_active" className="cursor-pointer">
                            Active
                        </Label>
                    </div>
                    <div className="flex items-center gap-2">
                        <Switch
                            id="is_default"
                            checked={data.is_default}
                            onCheckedChange={(v) => setData("is_default", v)}
                            disabled={processing}
                        />
                        <Label htmlFor="is_default" className="cursor-pointer">
                            Default
                        </Label>
                    </div>
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="instructions">Instructions for payers</Label>
                <Textarea
                    id="instructions"
                    value={data.instructions}
                    onChange={(e) => setData("instructions", e.target.value)}
                    placeholder="Shown on the invoice and payment page…"
                    rows={3}
                    maxLength={2000}
                    disabled={processing}
                />
                {errs.instructions && (
                    <p className="text-xs text-destructive">
                        {errs.instructions}
                    </p>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                <Button type="button" variant="outline" size="sm" asChild>
                    <a href={cancelHref}>Cancel</a>
                </Button>
                <Button type="submit" size="sm" disabled={processing}>
                    {processing && (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    )}
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
}
