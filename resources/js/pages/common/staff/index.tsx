import { Head, Link, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    BadgeCheck,
    Briefcase,
    Download,
    Eye,
    FileSpreadsheet,
    FileText,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Plus,
    ShieldCheck,
    Trash2,
    UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";
import type { PaginatedData } from "@/types";
import { cn } from "@/lib/utils";
import {
    index as staffIndex,
    create as staffCreate,
    show as staffShow,
    edit as staffEdit,
    destroy as staffDestroy,
    exportPdf as staffExportPdf,
} from "@/routes/staff";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type StaffRole = "admin" | "sales" | "teacher" | "finance";
type StaffStatus = "pending" | "active" | "inactive" | "suspended";

interface StaffRoleRef {
    name: StaffRole;
    label: string;
}

interface StaffMember {
    id: number;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    full_name: string;
    initials: string;
    email: string;
    phone: string | null;
    gender: "male" | "female" | "other" | null;
    gender_label: string;
    avatar_url: string | null;
    signature_url: string | null;
    status: StaffStatus;
    status_label: string;
    can_login: boolean;
    roles?: StaffRoleRef[];
    primary_role: StaffRole | null;
    primary_role_label: string | null;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

interface StaffFiltersFull extends DataTableFilters {
    status: "" | StaffStatus;
    role: "" | StaffRole;
    per_page: number;
}

interface FilterOption<T extends string> {
    value: T;
    label: string;
}

interface Props {
    users: PaginatedData<StaffMember>;
    filters?: Partial<StaffFiltersFull>;
    options: {
        roles: FilterOption<StaffRole>[];
        statuses: FilterOption<StaffStatus>[];
    };
    can: {
        create: boolean;
        update: boolean;
        delete: boolean;
        restore: boolean;
        forceDelete: boolean;
        export?: boolean;
    };
}

const DEFAULT_FILTERS: StaffFiltersFull = {
    search: "",
    status: "",
    role: "",
    sort: "created_at",
    dir: "desc",
    per_page: 15,
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function compactParams(
    obj: Record<string, unknown>,
): Record<string, string | number | boolean> {
    const out: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(obj)) {
        if (v === undefined || v === null || v === "") continue;
        out[k] = v as string | number | boolean;
    }
    return out;
}

/* -------------------------------------------------------------------------- */
/* Avatar                                                                     */
/* -------------------------------------------------------------------------- */

function StaffAvatar({
    name,
    initials,
    src,
}: {
    name: string;
    initials?: string;
    src?: string | null;
}) {
    const fallback =
        initials?.trim().slice(0, 2).toUpperCase() ||
        name.trim().charAt(0).toUpperCase() ||
        "?";

    if (src) {
        return (
            <img
                src={src}
                alt={name}
                className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-border"
            />
        );
    }

    return (
        <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-foreground"
            aria-hidden="true"
        >
            {fallback}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Status                                                                     */
/* -------------------------------------------------------------------------- */

const STATUS_CONFIG: Record<
    StaffStatus,
    { label: string; className: string; dot: string }
> = {
    pending: {
        label: "Pending",
        className: "bg-slate-500 text-white hover:bg-slate-500/90",
        dot: "bg-white",
    },
    active: {
        label: "Active",
        className: "bg-[#16a34a] text-white hover:bg-[#16a34a]/90",
        dot: "bg-white",
    },
    inactive: {
        label: "Inactive",
        className: "bg-[#64748b] text-white hover:bg-[#64748b]/90",
        dot: "bg-white",
    },
    suspended: {
        label: "Suspended",
        className: "bg-[#eab308] text-white hover:bg-[#eab308]/90",
        dot: "bg-white",
    },
};

function StaffStatusBadge({ status }: { status: StaffStatus }) {
    const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;

    return (
        <Badge
            className={cn(
                "gap-1.5 rounded-full border-none px-2.5 py-0.5 font-medium",
                config.className,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 rounded-full", config.dot)}
                aria-hidden="true"
            />
            {config.label}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Roles                                                                      */
/* -------------------------------------------------------------------------- */

const ROLE_CONFIG: Record<
    StaffRole,
    { label: string; className: string; icon: typeof UserRound }
> = {
    admin: {
        label: "Admin",
        className: "bg-violet-100 text-violet-800 hover:bg-violet-100",
        icon: ShieldCheck,
    },
    sales: {
        label: "Sales",
        className: "bg-sky-100 text-sky-800 hover:bg-sky-100",
        icon: Briefcase,
    },
    teacher: {
        label: "Teacher",
        className: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
        icon: UserRound,
    },
    finance: {
        label: "Finance",
        className: "bg-amber-100 text-amber-800 hover:bg-amber-100",
        icon: BadgeCheck,
    },
};

function RoleCell({ roles }: { roles?: StaffRoleRef[] }) {
    const list = roles ?? [];

    if (list.length === 0) {
        return <span className="text-xs text-muted-foreground">No role</span>;
    }

    return (
        <div className="flex flex-wrap items-center gap-1">
            {list.map((role) => {
                const config = ROLE_CONFIG[role.name];
                const Icon = config?.icon ?? UserRound;

                return (
                    <Badge
                        key={role.name}
                        variant="secondary"
                        className={cn(
                            "gap-1 border-none font-medium",
                            config?.className,
                        )}
                    >
                        <Icon className="h-3 w-3" />
                        {config?.label ?? role.label}
                    </Badge>
                );
            })}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function StaffIndex({ users, filters, options, can }: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: { type?: "success" | "error"; message?: string } | null;
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo<StaffFiltersFull>(() => {
        const direction =
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir;

        return {
            search: filters?.search ?? DEFAULT_FILTERS.search,
            status: filters?.status ?? DEFAULT_FILTERS.status,
            role: filters?.role ?? DEFAULT_FILTERS.role,
            sort: filters?.sort ?? DEFAULT_FILTERS.sort,
            dir: direction,
            per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
        };
    }, [filters]);

    const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [exporting, setExporting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Flash messages                                                         */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const t = flash?.toast;

        if (t?.message) {
            if (t.type === "error") {
                toast.error(t.message);
            } else {
                toast.success(t.message);
            }
            return;
        }

        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.toast, flash?.success, flash?.error]);

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;

        router.delete(staffDestroy(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete staff member."),
            onFinish: () => setDeleting(false),
            onStart: () => setDeleting(true),
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* Filters                                                                */
    /* ---------------------------------------------------------------------- */

    const setFilter = useCallback(
        (patch: Partial<Pick<StaffFiltersFull, "status" | "role">>) => {
            const params: Record<string, string | number | boolean> = {
                per_page: resolvedFilters.per_page,
            };

            if (resolvedFilters.search) params.search = resolvedFilters.search;
            if (resolvedFilters.sort) params.sort = resolvedFilters.sort;
            if (resolvedFilters.dir) params.dir = resolvedFilters.dir;

            const status =
                patch.status !== undefined
                    ? patch.status
                    : resolvedFilters.status;
            const role =
                patch.role !== undefined ? patch.role : resolvedFilters.role;

            if (status) params.status = status;
            if (role) params.role = role;

            router.get(
                staffIndex({ query: params }).url,
                {},
                {
                    preserveScroll: true,
                    preserveState: true,
                    replace: true,
                },
            );
        },
        [resolvedFilters],
    );

    const toolbarFilters = useMemo(
        () => [
            <Select
                key="status"
                value={resolvedFilters.status || "all"}
                onValueChange={(value) =>
                    setFilter({
                        status: value === "all" ? "" : (value as StaffStatus),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by status"
                    className="h-9 w-[150px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Status" />
                </SelectTrigger>

                <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {(options.statuses ?? []).map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                            {s.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,

            <Select
                key="role"
                value={resolvedFilters.role || "all"}
                onValueChange={(value) =>
                    setFilter({
                        role: value === "all" ? "" : (value as StaffRole),
                    })
                }
            >
                <SelectTrigger
                    aria-label="Filter by role"
                    className="h-9 w-[160px] border-border bg-background text-sm"
                >
                    <SelectValue placeholder="Role" />
                </SelectTrigger>

                <SelectContent>
                    <SelectItem value="all">All roles</SelectItem>
                    {(options.roles ?? []).map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                            {r.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>,
        ],
        [
            resolvedFilters.status,
            resolvedFilters.role,
            options.statuses,
            options.roles,
            setFilter,
        ],
    );

    /* ---------------------------------------------------------------------- */
    /* Export                                                                 */
    /* ---------------------------------------------------------------------- */

    const exportQuery = useMemo(() => {
        return compactParams({
            search: resolvedFilters.search,
            status: resolvedFilters.status,
            role: resolvedFilters.role,
            sort: resolvedFilters.sort,
            dir: resolvedFilters.dir,
        });
    }, [resolvedFilters]);

    const handleExport = useCallback(
        (format: "pdf" | "excel") => {
            if (exporting) return;

            setExporting(true);

            const url =
                format === "pdf"
                    ? staffExportPdf({ query: exportQuery }).url
                    : `/staff/export-excel${
                          Object.keys(exportQuery).length
                              ? `?${new URLSearchParams(
                                    Object.entries(exportQuery).map(
                                        ([k, v]) => [k, String(v)],
                                    ),
                                ).toString()}`
                              : ""
                      }`;

            const a = document.createElement("a");
            a.href = url;
            a.rel = "noopener";
            document.body.appendChild(a);
            a.click();
            a.remove();

            window.setTimeout(() => setExporting(false), 1500);
        },
        [exportQuery, exporting],
    );

    /* ---------------------------------------------------------------------- */
    /* DataTable route                                                        */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                staffIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns = useMemo<DataTableColumn<StaffMember>[]>(
        () => [
            {
                key: "name",
                label: "Staff member",
                sortable: true,
                icon: UserRound,
                headerClassName: "w-[32%]",
                cell: (user) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <StaffAvatar
                            name={user.full_name}
                            initials={user.initials}
                            src={user.avatar_url}
                        />

                        <div className="min-w-0">
                            <div className="truncate font-medium text-foreground">
                                {user.full_name}
                            </div>

                            {user.email && (
                                <div className="flex max-w-xs items-center gap-1 truncate text-xs text-muted-foreground">
                                    <Mail className="h-3 w-3 shrink-0" />
                                    <span className="truncate">
                                        {user.email}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                ),
            },

            {
                key: "roles",
                label: "Roles",
                sortable: false,
                icon: ShieldCheck,
                headerClassName: "hidden w-[16%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (user) => <RoleCell roles={user.roles} />,
            },

            {
                key: "phone",
                label: "Contact",
                sortable: false,
                icon: Phone,
                headerClassName: "hidden w-[16%] xl:table-cell",
                className: "hidden xl:table-cell",
                cell: (user) =>
                    user.phone ? (
                        <div className="flex max-w-xs items-center gap-1 truncate text-xs text-muted-foreground">
                            <Phone className="h-3 w-3 shrink-0" />
                            <span className="truncate">{user.phone}</span>
                        </div>
                    ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                    ),
            },

            {
                key: "status",
                label: "Status",
                sortable: true,
                icon: BadgeCheck,
                headerClassName: "w-[14%]",
                cell: (user) => <StaffStatusBadge status={user.status} />,
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters =
        !!resolvedFilters.search ||
        !!resolvedFilters.status ||
        !!resolvedFilters.role;

    const canExport = can.export !== false;

    return (
        <>
            <Head title="Staff" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Staff"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <UserRound className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Admins, sales, teachers, and finance staff — the
                            people who run the institution.
                        </p>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            {canExport && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={exporting}
                                        >
                                            {exporting ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Exporting…
                                                </>
                                            ) : (
                                                <>
                                                    <Download className="mr-2 h-4 w-4" />
                                                    Export
                                                </>
                                            )}
                                        </Button>
                                    </DropdownMenuTrigger>

                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            onSelect={() => handleExport("pdf")}
                                        >
                                            <FileText className="mr-2 h-4 w-4" />
                                            Download PDF
                                        </DropdownMenuItem>

                                        <DropdownMenuItem
                                            onSelect={() =>
                                                handleExport("excel")
                                            }
                                        >
                                            <FileSpreadsheet className="mr-2 h-4 w-4" />
                                            Download Excel
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}

                            {can.create ? (
                                <Button asChild>
                                    <Link href={staffCreate().url}>
                                        <Plus className="mr-2 h-4 w-4" />
                                        Add staff member
                                    </Link>
                                </Button>
                            ) : null}
                        </div>
                    }
                />

                <DataTable<StaffMember, StaffFiltersFull>
                    paginator={users}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort={DEFAULT_FILTERS.sort}
                    defaultDir={DEFAULT_FILTERS.dir}
                    rowKey={(user) => user.id}
                    searchPlaceholder="Search by name, email, phone…"
                    emptyIcon={UserRound}
                    emptyTitle="No staff found"
                    emptyDescription={
                        hasActiveFilters
                            ? "Try adjusting your filters."
                            : "Get started by adding your first staff member."
                    }
                    emptyAction={
                        !hasActiveFilters && can.create ? (
                            <Button asChild size="sm">
                                <Link href={staffCreate().url}>
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add staff member
                                </Link>
                            </Button>
                        ) : undefined
                    }
                    toolbar={toolbarFilters}
                    actions={(user) => (
                        <>
                            {can.update && (
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={staffShow(user.id).url}
                                        aria-label={`View ${user.full_name}`}
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>
                            )}

                            {can.update && (
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link
                                        href={staffEdit(user.id).url}
                                        aria-label={`Edit ${user.full_name}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Link>
                                </Button>
                            )}

                            {can.delete && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setDeleteTarget(user)}
                                    disabled={deleting}
                                    aria-label={`Delete ${user.full_name}`}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </>
                    )}
                />

                <AlertDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => {
                        if (!open && !deleting) {
                            setDeleteTarget(null);
                        }
                    }}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Delete staff member?
                            </AlertDialogTitle>

                            <AlertDialogDescription>
                                This will soft-delete{" "}
                                <strong>{deleteTarget?.full_name}</strong>.
                                Their account can be restored later, but they
                                will be signed out and unable to log in until
                                then.
                            </AlertDialogDescription>
                        </AlertDialogHeader>

                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={deleting}>
                                Cancel
                            </AlertDialogCancel>

                            <AlertDialogAction
                                onClick={(event) => {
                                    event.preventDefault();
                                    confirmDelete();
                                }}
                                disabled={deleting}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                                {deleting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Deleting…
                                    </>
                                ) : (
                                    "Delete"
                                )}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </>
    );
}

StaffIndex.layout = {
    breadcrumbs: [
        {
            title: "Staff",
            href: "/staff",
        },
    ],
};
