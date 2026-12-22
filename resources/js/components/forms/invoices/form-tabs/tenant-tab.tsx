// resources/js/components/invoices/form-tabs/tenant-tab.tsx
import { Building2, Mail, MapPin, Phone, User } from "lucide-react";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/input-form-field";
import { FormSection } from "@/components/forms";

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
            >
                <Field label={reqLabel("Tenant")} error={error}>
                    <Select
                        value={tenantId}
                        onValueChange={(v) => setData("tenant_id", v)}
                    >
                        <SelectTrigger id="tenant_id" className="bg-white">
                            <SelectValue placeholder="Search and select tenant…" />
                        </SelectTrigger>
                        <SelectContent>
                            {tenants.length === 0 ? (
                                <div className="px-3 py-2 text-xs text-muted-foreground">
                                    No tenants available
                                </div>
                            ) : (
                                tenants.map((t) => (
                                    <SelectItem key={t.id} value={String(t.id)}>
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
                >
                    <div className="space-y-1.5 rounded-md border bg-muted/40 p-3 text-xs sm:col-span-2">
                        <div className="font-semibold text-foreground">
                            {selectedTenant.name}
                        </div>
                        {selectedTenant.email && (
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {selectedTenant.email}
                            </div>
                        )}
                        {selectedTenant.phone && (
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                {selectedTenant.phone}
                            </div>
                        )}
                        {selectedTenant.address && (
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                                <MapPin className="h-3 w-3" />
                                {selectedTenant.address}
                            </div>
                        )}
                    </div>
                </FormSection>
            )}
        </>
    );
}
