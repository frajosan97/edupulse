import { TenantForm } from "@/components/forms/tenants/tenant-form";
import type { TenantCatalogue } from "@/types/tenant";

interface Props extends TenantCatalogue {}

export default function TenantCreate(props: Props) {
    return <TenantForm mode="create" {...props} />;
}

TenantCreate.layout = {
    breadcrumbs: [
        { title: "Tenants", href: "/tenants" },
        { title: "Create", href: "/tenants/create" },
    ],
};
