// resources/js/components/invoices/form-tabs/tenant-tab.tsx
import { Building2, Mail, MapPin, Phone, User } from "lucide-react";

import {
    FormGrid,
    FormSection,
    ReviewRow,
} from "@/components/forms/components";
import { Field } from "@/components/input-form-field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import type { SetDataFn } from "@/types/invoice";
import type { Tenant } from "@/types/tenant";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    tenantId: string;
    selectedTenant: Tenant | null;
    tenants: Tenant[];
    setData: SetDataFn;
    error?: string;
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function reqLabel(text: string) {
    return (
        <>
            {text} <span className="text-destructive">*</span>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function TenantTab({
    tenantId,
    selectedTenant,
    tenants,
    setData,
    error,
}: Props) {
    return (
        <>
            <FormSection
                icon={User}
                title="Bill To"
                description="Pick the tenant this invoice is addressed to."
                columns={1}
            >
                <Field label={reqLabel("Tenant")} error={error}>
                    <Select
                        value={tenantId}
                        onValueChange={(v) => setData("tenant_id", v)}
                    >
                        <SelectTrigger
                            id="tenant_id"
                            aria-invalid={Boolean(error)}
                            className={cn(
                                "h-9 w-full min-w-0 bg-background [&>span]:min-w-0 [&>span]:truncate",
                                error && "border-destructive",
                            )}
                        >
                            <SelectValue placeholder="Search and select tenant…" />
                        </SelectTrigger>
                        <SelectContent
                            position="popper"
                            sideOffset={6}
                            className="max-h-72 max-w-[calc(100vw-2rem)] space-y-1 p-1.5"
                        >
                            {tenants.length === 0 ? (
                                <div className="px-3 py-2 text-xs text-muted-foreground">
                                    No tenants available
                                </div>
                            ) : (
                                tenants.map((t) => (
                                    <SelectItem
                                        key={t.id}
                                        value={String(t.id)}
                                        className="rounded-lg py-2 leading-snug"
                                    >
                                        {t.name}
                                        {t.email ? ` — ${t.email}` : ""}
                                    </SelectItem>
                                ))
                            )}
                        </SelectContent>
                    </Select>
                </Field>
            </FormSection>

            {selectedTenant && (
                <FormSection
                    icon={Building2}
                    title="Selected tenant"
                    description="Contact details on file for this tenant."
                    columns={1}
                >
                    <FormGrid sm={2} xl={2}>
                        <ReviewRow
                            label="Tenant name"
                            value={selectedTenant.name}
                            className="sm:col-span-2"
                        />

                        {selectedTenant.email && (
                            <ReviewRow
                                label="Email"
                                value={
                                    <span className="flex items-center gap-1.5">
                                        <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                        <span className="min-w-0 truncate">
                                            {selectedTenant.email}
                                        </span>
                                    </span>
                                }
                            />
                        )}

                        {selectedTenant.phone && (
                            <ReviewRow
                                label="Phone"
                                value={
                                    <span className="flex items-center gap-1.5">
                                        <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                        <span>{selectedTenant.phone}</span>
                                    </span>
                                }
                            />
                        )}

                        {selectedTenant.address && (
                            <ReviewRow
                                label="Address"
                                className="sm:col-span-2"
                                value={
                                    <span className="flex items-start gap-1.5">
                                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                        <span>{selectedTenant.address}</span>
                                    </span>
                                }
                            />
                        )}
                    </FormGrid>
                </FormSection>
            )}
        </>
    );
}
