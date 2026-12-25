import { Head, Link } from "@inertiajs/react";
import { ClipboardList, Eye, Plus, Pencil } from "lucide-react";
import { useMemo } from "react";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { DataTableColumn, RouteAction } from "@/types/data-table";
import type { PaginatedData } from "@/types";
import type { StudentFeeAssignment } from "@/types/finance";

import {
    index as assignmentsIndex,
    create as assignmentsCreate,
    show as assignmentsShow,
    edit as assignmentsEdit,
} from "@/routes/student-fee-assignments";

interface Props {
    assignments: PaginatedData<StudentFeeAssignment>;
    filters?: { search?: string; status?: string; student_id?: string };
    options: { statuses: { value: string; label: string }[] };
    can: { create: boolean };
}

export default function StudentFeeAssignmentIndex({
    assignments,
    filters,
    can,
}: Props) {
    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                assignmentsIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
    );

    const columns: DataTableColumn<StudentFeeAssignment>[] = useMemo(
        () => [
            {
                key: "student",
                label: "Student",
                sortable: false,
                icon: ClipboardList,
                cell: (a) => (
                    <div>
                        <div className="font-medium">
                            {a.student?.full_name ?? "—"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {a.student?.admission_number}
                        </div>
                    </div>
                ),
            },
            {
                key: "fee_structure",
                label: "Structure",
                sortable: false,
                cell: (a) => (
                    <span className="text-sm">
                        {a.fee_structure?.name ?? "—"}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                cell: (a) => (
                    <Badge className="rounded-full bg-primary text-primary-foreground capitalize">
                        {a.status}
                    </Badge>
                ),
            },
            {
                key: "assigned_at",
                label: "Assigned",
                sortable: true,
                cell: (a) => (
                    <span className="text-xs text-muted-foreground">
                        {a.assigned_at ?? "—"}
                    </span>
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Student Fee Assignments" />
            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Fee Assignments"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <ClipboardList className="h-6 w-6" />
                        </div>
                    }
                    actions={
                        can.create && (
                            <Button asChild>
                                <Link href={assignmentsCreate().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    New assignment
                                </Link>
                            </Button>
                        )
                    }
                />

                <DataTable<StudentFeeAssignment, Record<string, unknown>>
                    paginator={assignments}
                    filters={(filters ?? {}) as never}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(a) => a.id}
                    searchPlaceholder="Search assignments…"
                    emptyIcon={ClipboardList}
                    emptyTitle="No assignments"
                    emptyDescription="Assign a fee structure to a student."
                    actions={(a) => (
                        <>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link href={assignmentsShow(a.id).url}>
                                    <Eye className="h-4 w-4" />
                                </Link>
                            </Button>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                            >
                                <Link href={assignmentsEdit(a.id).url}>
                                    <Pencil className="h-4 w-4" />
                                </Link>
                            </Button>
                        </>
                    )}
                />
            </div>
        </>
    );
}

StudentFeeAssignmentIndex.layout = {
    breadcrumbs: [
        { title: "Fee Assignments", href: "/student-fee-assignments" },
    ],
};
