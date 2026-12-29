// resources/js/pages/school-contact/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Contact,
    Info,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Plus,
    Star,
    Tag,
    Trash2,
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

import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";
import type {
    ContactType,
    SchoolContact,
    SchoolContactFilters,
    SchoolContactIndexProps,
} from "@/types/school-contact";
import { CONTACT_TYPE_OPTIONS } from "@/types/school-contact";

import {
    index as schoolContactIndex,
    destroy as destroySchoolContact,
} from "@/routes/school-contacts";
import { SchoolContactDialog } from "@/components/modals/tenant/settings/school-contact-dialog";

type SchoolContactTableFilters = SchoolContactFilters & DataTableFilters;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const typeLabel = (type: ContactType) =>
    CONTACT_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;

const typeIcon = (type: ContactType) => {
    switch (type) {
        case "email":
            return Mail;
        case "phone":
            return Phone;
        default:
            return Contact;
    }
};

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function SchoolContactIndex({
    contacts,
    filters,
    nextOrder,
}: SchoolContactIndexProps) {
    const { flash } = usePage<{
        flash?: {
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<SchoolContact | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<SchoolContact | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);

    /* ---------------------------------------------------------------------- */
    /* Flash messages                                                         */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    /* ---------------------------------------------------------------------- */
    /* Create / Edit                                                          */
    /* ---------------------------------------------------------------------- */

    const openCreate = () => {
        setEditing(null);
        setDialogOpen(true);
    };

    const openEdit = (contact: SchoolContact) => {
        setEditing(contact);
        setDialogOpen(true);
    };

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) {
            return;
        }

        router.delete(destroySchoolContact(deleteTarget.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteTarget(null);
            },
            onError: () => {
                toast.error("Failed to delete contact.");
            },
            onFinish: () => {
                setDeleting(false);
            },
            onStart: () => {
                setDeleting(true);
            },
        });
    }, [deleteTarget, deleting]);

    /* ---------------------------------------------------------------------- */
    /* DataTable route & filters                                              */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                schoolContactIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
    );

    const resolvedFilters = useMemo<SchoolContactTableFilters>(
        () => ({
            ...(filters ?? {}),
            sort: "",
            dir: "asc",
        }),
        [filters],
    );

    /* ---------------------------------------------------------------------- */
    /* Columns                                                                */
    /* ---------------------------------------------------------------------- */

    const columns = useMemo<DataTableColumn<SchoolContact>[]>(
        () => [
            {
                key: "contact_type",
                label: "Type",
                sortable: false,
                icon: Contact,
                headerClassName: "w-[18%]",
                cell: (contact) => {
                    const Icon = typeIcon(contact.contact_type);

                    return (
                        <div className="flex items-center gap-2">
                            <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="font-medium">
                                {typeLabel(contact.contact_type)}
                            </span>
                            {contact.is_primary && (
                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            )}
                        </div>
                    );
                },
            },
            {
                key: "value",
                label: "Value",
                sortable: false,
                icon: Info,
                headerClassName: "w-[30%]",
                cell: (contact) => (
                    <span className="text-muted-foreground">
                        {contact.value}
                    </span>
                ),
            },
            {
                key: "label",
                label: "Label",
                sortable: false,
                icon: Tag,
                headerClassName: "hidden w-[22%] md:table-cell",
                className: "hidden md:table-cell",
                cell: (contact) => (
                    <span className="text-muted-foreground">
                        {contact.label ?? "—"}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: false,
                icon: Star,
                headerClassName: "w-[18%]",
                cell: (contact) => (
                    <div className="flex flex-wrap gap-1">
                        {contact.is_active ? (
                            <Badge className="border-none bg-[#16a34a] text-white hover:bg-[#16a34a]/90">
                                Active
                            </Badge>
                        ) : (
                            <Badge variant="secondary" className="border-none">
                                Inactive
                            </Badge>
                        )}

                        {contact.is_public && (
                            <Badge className="border-none bg-blue-600 text-white hover:bg-blue-600/90">
                                Public
                            </Badge>
                        )}
                    </div>
                ),
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="School Contacts" />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="School Contacts"
                    description="Phone numbers, emails, social media and other ways to reach your school."
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add contact
                        </Button>
                    }
                />

                <DataTable<SchoolContact, SchoolContactTableFilters>
                    paginator={contacts}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    defaultSort=""
                    defaultDir="asc"
                    rowKey={(contact) => contact.id}
                    searchPlaceholder="Search contacts…"
                    emptyIcon={Contact}
                    emptyTitle="No contacts yet"
                    emptyDescription="Add your first contact to get started."
                    emptyAction={
                        !resolvedFilters.search ? (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                Add contact
                            </Button>
                        ) : undefined
                    }
                    actions={(contact) => (
                        <>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openEdit(contact)}
                                aria-label={`Edit ${contact.value}`}
                            >
                                <Pencil className="h-4 w-4" />
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteTarget(contact)}
                                disabled={deleting}
                                aria-label={`Delete ${contact.value}`}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    )}
                />

                <SchoolContactDialog
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                    contact={editing}
                    nextOrder={nextOrder}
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
                            <AlertDialogTitle>Delete contact?</AlertDialogTitle>

                            <AlertDialogDescription>
                                This will permanently remove{" "}
                                <strong>
                                    {deleteTarget
                                        ? typeLabel(deleteTarget.contact_type)
                                        : ""}
                                    {deleteTarget ? " — " : ""}
                                    {deleteTarget?.value}
                                </strong>
                                . This action cannot be undone.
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

SchoolContactIndex.layout = {
    breadcrumbs: [
        {
            title: "School Contacts",
            href: schoolContactIndex().url,
        },
    ],
};
