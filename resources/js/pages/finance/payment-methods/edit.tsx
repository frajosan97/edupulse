// resources/js/Pages/tenant/finance/payment-methods/edit.tsx
import { Head, Link } from "@inertiajs/react";
import { ArrowLeft, CreditCard } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { PaymentMethodForm } from "@/components/forms/finance/payment-method-form";
import {
    index as paymentMethodsIndex,
    update as paymentMethodsUpdate,
} from "@/routes/payment-methods";
import type { PaymentMethod } from "@/types/finance";

interface Props {
    method: PaymentMethod;
    options: {
        types: Array<{
            value: string;
            label: string;
            keys: Record<
                string,
                {
                    label: string;
                    required?: boolean;
                    sensitive?: boolean;
                    options?: string[];
                    default?: string;
                }
            >;
        }>;
    };
    credentials?: Record<string, string>;
}

export default function PaymentMethodEdit({
    method,
    options,
    credentials = {},
}: Props) {
    return (
        <>
            <Head title={`Edit ${method.name}`} />
            <div className="mx-auto w-full max-w-3xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={`Edit ${method.name}`}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <CreditCard className="h-5 w-5" />
                        </div>
                    }
                    actions={
                        <Button variant="outline" size="sm" asChild>
                            <Link href={paymentMethodsIndex().url}>
                                <ArrowLeft className="mr-1.5 h-4 w-4" />
                                Back
                            </Link>
                        </Button>
                    }
                />
                <div className="rounded-xl border border-border bg-card p-5">
                    <PaymentMethodForm
                        types={options.types}
                        initial={{
                            type: method.type,
                            name: method.name,
                            is_active: method.is_active,
                            is_default: method.is_default,
                            instructions: method.instructions ?? "",
                            sort_order: method.sort_order,
                        }}
                        initialCredentials={credentials}
                        submitUrl={paymentMethodsUpdate.url(method.id)}
                        method="put"
                        submitLabel="Save changes"
                        cancelHref={paymentMethodsIndex().url}
                    />
                </div>
            </div>
        </>
    );
}

PaymentMethodEdit.layout = {
    breadcrumbs: [
        { title: "Payment Methods", href: "/payment-methods" },
        { title: "Edit", href: "#" },
    ],
};
