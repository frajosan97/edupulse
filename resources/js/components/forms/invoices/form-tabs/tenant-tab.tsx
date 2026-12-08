// resources/js/components/invoices/form-tabs/tenant-tab.tsx
import { Mail, MapPin, Phone } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/input-form-field";

import type { SetDataFn } from "@/types/invoice";
import type { Tenant } from "@/types/tenant";

interface Props {
    tenantId: string;
    selectedTenant: Tenant | null;
    tenants: Tenant[];
    setData: SetDataFn;
    error?: string;
}

export function TenantTab({
    tenantId,
    selectedTenant,
    tenants,
    setData,
    error,
}: Props) {
    return (
        <div className="space-y-4">
            <Field label="Tenant" error={error}>
                <Select
                    value={tenantId}
                    onValueChange={(v) => setData("tenant_id", v)}
                >
                    <SelectTrigger className="bg-white">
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

            {selectedTenant && (
                <div className="space-y-1.5 rounded-md border bg-muted/40 p-3 text-xs">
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
            )}
        </div>
    );
}
