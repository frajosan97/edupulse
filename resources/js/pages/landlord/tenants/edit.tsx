import { TenantForm } from "@/components/forms/tenants/tenant-form";
import type { Tenant, TenantCatalogue } from "@/types/tenant";

interface Props extends TenantCatalogue {
    tenant: Tenant;
}

export default function TenantEdit({ tenant, ...catalogue }: Props) {
    return <TenantForm mode="edit" tenant={tenant} {...catalogue} />;
}

TenantEdit.layout = (props: Props) => ({
    breadcrumbs: [
        { title: "Tenants", href: "/tenants" },
        {
            title: props.tenant.name,
            href: `/tenants/${props.tenant.id}`,
        },
        {
            title: "Edit",
            href: `/tenants/${props.tenant.id}/edit`,
        },
    ],
});
