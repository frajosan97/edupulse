// resources/js/components/modals/tenant/finance/finance-vendor-dialog.tsx
import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import vendors from "@/routes/vendors";
import type { FinanceVendor } from "@/types/finance";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    vendor: FinanceVendor | null;
    onSuccess?: () => void;
}

interface FormData {
    name: string;
    code: string;
    contact_person: string;
    email: string;
    phone: string;
    tax_number: string;
    address: string;
    is_active: boolean;
}

const EMPTY_FORM: FormData = {
    name: "",
    code: "",
    contact_person: "",
    email: "",
    phone: "",
    tax_number: "",
    address: "",
    is_active: true,
};

export default function FinanceVendorDialog({
    open,
    onOpenChange,
    vendor,
    onSuccess,
}: Props) {
    const isEdit = vendor !== null;
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        if (vendor) {
            setData({
                name: vendor.name ?? "",
                code: vendor.code ?? "",
                contact_person: vendor.contact_person ?? "",
                email: vendor.email ?? "",
                phone: vendor.phone ?? "",
                tax_number: vendor.tax_number ?? "",
                address: vendor.address ?? "",
                is_active: vendor.is_active ?? true,
            });
        } else {
            setData({ ...EMPTY_FORM });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, vendor?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData((prev) => ({ ...prev, [field]: value }));
            clearErrors(field as never);
        },
        [setData, clearErrors],
    );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        const opts = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                onSuccess?.();
            },
        };

        if (vendor) {
            put(vendors.update.url(vendor.id), opts);
        } else {
            post(vendors.store.url(), opts);
        }
    };

    const errs = errors as Record<string, string | undefined>;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEdit ? "Edit Supplier" : "New Supplier"}
            description={
                isEdit
                    ? "Update the supplier's details below."
                    : "Add a supplier you buy from."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEdit ? "Update Supplier" : "Create Supplier"}
            processingLabel="Saving…"
            maxWidthClass="sm:max-w-lg"
        >
            <div className="space-y-1.5">
                <Label htmlFor="name">
                    Name <span className="ml-1 text-destructive">*</span>
                </Label>
                <Input
                    id="name"
                    value={data.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Kenya Power, Office Supplies Ltd"
                    disabled={processing}
                    required
                    maxLength={255}
                    aria-invalid={Boolean(errs.name)}
                />
                {errs.name && (
                    <p className="text-xs text-destructive">{errs.name}</p>
                )}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="code">Code</Label>
                <Input
                    id="code"
                    value={data.code}
                    onChange={(e) => updateField("code", e.target.value)}
                    placeholder="Auto-generated if left blank"
                    disabled={processing || isEdit}
                    maxLength={100}
                    aria-invalid={Boolean(errs.code)}
                />
                {errs.code && (
                    <p className="text-xs text-destructive">{errs.code}</p>
                )}
                {isEdit && (
                    <p className="text-xs text-muted-foreground">
                        Code cannot be changed after creation.
                    </p>
                )}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="contact_person">Contact person</Label>
                <Input
                    id="contact_person"
                    value={data.contact_person}
                    onChange={(e) =>
                        updateField("contact_person", e.target.value)
                    }
                    placeholder="Optional contact name"
                    disabled={processing}
                    maxLength={255}
                />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        value={data.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        placeholder="supplier@example.com"
                        disabled={processing}
                        maxLength={255}
                        aria-invalid={Boolean(errs.email)}
                    />
                    {errs.email && (
                        <p className="text-xs text-destructive">{errs.email}</p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                        id="phone"
                        value={data.phone}
                        onChange={(e) => updateField("phone", e.target.value)}
                        placeholder="+254 700 000 000"
                        disabled={processing}
                        maxLength={50}
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="tax_number">Tax number (KRA PIN)</Label>
                <Input
                    id="tax_number"
                    value={data.tax_number}
                    onChange={(e) => updateField("tax_number", e.target.value)}
                    placeholder="e.g. P051234567X"
                    disabled={processing}
                    maxLength={100}
                />
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="address">Address</Label>
                <Textarea
                    id="address"
                    value={data.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    rows={3}
                    maxLength={1000}
                    placeholder="Optional physical or postal address"
                    disabled={processing}
                />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
                <div>
                    <Label htmlFor="is_active" className="cursor-pointer">
                        Active
                    </Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive suppliers cannot be selected on new expenses.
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
