// resources/js/pages/landlord/invoices/edit.tsx
import { Head } from "@inertiajs/react";

import { InvoiceForm } from "@/components/forms/invoices/invoice-form";
import { index as invoicesIndex } from "@/routes/invoices";
import type { Invoice, Module, Tenant } from "@/types";

interface Props {
    invoice: Invoice;
    tenants?: Tenant[];
    modules?: Module[];
}

export default function InvoiceEdit({
    invoice,
    tenants = [],
    modules = [],
}: Props) {
    return (
        <>
            <Head title={`Edit ${invoice.invoice_number}`} />
            <InvoiceForm
                mode="edit"
                invoice={invoice}
                tenants={tenants}
                modules={modules}
            />
        </>
    );
}

InvoiceEdit.layout = (props: Props) => ({
    breadcrumbs: [
        { title: "Invoices", href: invoicesIndex().url },
        {
            title: props.invoice?.invoice_number ?? "Edit invoice",
            href: "#",
        },
    ],
});
