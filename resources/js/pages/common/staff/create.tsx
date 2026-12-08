import { Head, Link } from "@inertiajs/react";
import { UserPlus, X } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StaffForm } from "@/components/forms/staff/staff-form";
import { Button } from "@/components/ui/button";

import { index as staffIndex, store as staffStore } from "@/routes/staff";

import type { RoleOption } from "@/types/staff";

interface Props {
    roles_options: RoleOption[];
}

export default function StaffCreate({ roles_options }: Props) {
    return (
        <>
            <Head title="Add staff member" />

            <div className="w-full space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Add staff member"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <UserPlus className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Create an account for an admin, sales, teacher, or
                            finance staff member. A temporary password will be
                            generated and emailed to them.
                        </p>
                    }
                    actions={
                        <Button variant="secondary" asChild>
                            <Link href={staffIndex().url}>
                                <X className="mr-2 h-4 w-4" />
                                Cancel
                            </Link>
                        </Button>
                    }
                />

                <StaffForm
                    mode="create"
                    roleOptions={roles_options}
                    submitUrl={staffStore().url}
                    cancelUrl={staffIndex().url}
                    method="post"
                />
            </div>
        </>
    );
}

StaffCreate.layout = {
    breadcrumbs: [
        { title: "Staff", href: "/staff" },
        { title: "Add", href: "/staff/create" },
    ],
};
