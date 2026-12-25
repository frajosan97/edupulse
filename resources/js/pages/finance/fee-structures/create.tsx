// resources/js/Pages/tenant/finance/fee-structures/create.tsx
import { Head } from "@inertiajs/react";
import { Layers } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import type { FeeStructureFormOptions } from "@/types/finance";
import FeeStructureForm from "@/components/forms/finance/fee-structure-form";

interface Props {
    options: FeeStructureFormOptions;
}

export default function FeeStructureCreate({ options }: Props) {
    return (
        <>
            <Head title="Create Fee Structure" />
            <div className="w-full space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Create Fee Structure"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Layers className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Define a new fee structure and its items.
                        </p>
                    }
                />
                <FeeStructureForm structure={null} options={options} />
            </div>
        </>
    );
}

FeeStructureCreate.layout = {
    breadcrumbs: [
        { title: "Fee Structures", href: "/fee-structures" },
        { title: "Create", href: "#" },
    ],
};
