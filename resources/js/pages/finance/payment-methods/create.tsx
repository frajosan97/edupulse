// resources/js/Pages/tenant/finance/payment-methods/create.tsx
import { Head, Link } from "@inertiajs/react";
import { ArrowLeft, CreditCard } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { PaymentMethodForm } from "@/components/forms/finance/payment-method-form";
import {
    index as paymentMethodsIndex,
    store as paymentMethodsStore,
} from "@/routes/payment-methods";

interface Props {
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
                }
            >;
        }>;
    };
}

export default function PaymentMethodCreate({ options }: Props) {
    return (
        <>
            <Head title="Add Payment Method" />
            <div className="mx-auto w-full max-w-3xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Add Payment Method"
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
                        submitUrl={paymentMethodsStore.url()}
                        method="post"
                        submitLabel="Create method"
                        cancelHref={paymentMethodsIndex().url}
                    />
                </div>
            </div>
        </>
    );
}

PaymentMethodCreate.layout = {
    breadcrumbs: [
        { title: "Payment Methods", href: "/payment-methods" },
        { title: "Add", href: "#" },
    ],
};
