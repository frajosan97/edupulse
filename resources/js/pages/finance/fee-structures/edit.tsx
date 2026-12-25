// resources/js/Pages/tenant/finance/fee-structures/edit.tsx
import { Head } from "@inertiajs/react";
import { Layers } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import type { FeeStructure, FeeStructureFormOptions } from "@/types/finance";
import FeeStructureForm from "@/components/forms/finance/fee-structure-form";

interface Props {
    structure: FeeStructure;
    options: FeeStructureFormOptions;
}

export default function FeeStructureEdit({ structure, options }: Props) {
    return (
        <>
            <Head title={`Edit ${structure.name}`} />
            <div className="w-full space-y-5 p-4 md:p-6">
                <PageHeader
                    title={`Edit ${structure.name}`}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Layers className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Update the details and items for this fee structure.
                        </p>
                    }
                />
                <FeeStructureForm structure={structure} options={options} />
            </div>
        </>
    );
}

FeeStructureEdit.layout = {
    breadcrumbs: [
        { title: "Fee Structures", href: "/fee-structures" },
        { title: "Edit", href: "#" },
    ],
};
