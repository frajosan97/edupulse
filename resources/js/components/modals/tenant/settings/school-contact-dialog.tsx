// resources/js/components/modals/Tenant/Settings/school-contact-dialog.tsx
import { useForm } from "@inertiajs/react";
import { FormEvent, useEffect } from "react";
import { Save } from "lucide-react";

import { Field } from "@/components/input-form-field";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import Section from "@/components/section";

import {
    store as storeSchoolContact,
    update as updateSchoolContact,
} from "@/routes/school-contacts";
import type {
    SchoolContact,
    SchoolContactFormData,
} from "@/types/school-contact";
import { CONTACT_TYPE_OPTIONS } from "@/types/school-contact";

const inputClass =
    "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    contact?: SchoolContact | null;
    nextOrder: number;
};

const emptyForm = (nextOrder: number): SchoolContactFormData => ({
    contact_type: "phone",
    label: "",
    value: "",
    is_primary: false,
    is_public: true,
    display_order: nextOrder,
    is_active: true,
});

export function SchoolContactDialog({
    open,
    onOpenChange,
    contact,
    nextOrder,
}: Props) {
    const isEdit = !!contact;

    const {
        data,
        setData,
        post,
        transform,
        processing,
        errors,
        reset,
        isDirty,
    } = useForm<SchoolContactFormData>(
        contact
            ? {
                  contact_type: contact.contact_type,
                  label: contact.label ?? "",
                  value: contact.value,
                  is_primary: contact.is_primary,
                  is_public: contact.is_public,
                  display_order: contact.display_order ?? 0,
                  is_active: contact.is_active,
              }
            : emptyForm(nextOrder),
    );

    useEffect(() => {
        if (!open) return;
        if (contact) {
            setData({
                contact_type: contact.contact_type,
                label: contact.label ?? "",
                value: contact.value,
                is_primary: contact.is_primary,
                is_public: contact.is_public,
                display_order: contact.display_order ?? 0,
                is_active: contact.is_active,
            });
        } else {
            reset();
            setData(emptyForm(nextOrder));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, contact?.id]);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        if (isEdit && contact) {
            transform((form) => ({ ...form, _method: "PUT" }));
            post(updateSchoolContact(contact.id).url, options);
        } else {
            post(storeSchoolContact().url, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
                <form
                    onSubmit={submit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    {/* Header — pinned */}
                    <DialogHeader className="shrink-0 border-b px-6 py-4">
                        <DialogTitle>
                            {isEdit ? "Edit Contact" : "Add Contact"}
                        </DialogTitle>
                        <DialogDescription>
                            {isEdit
                                ? "Update this contact's details."
                                : "Add a new way for people to reach your school."}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Body — the only scrollable region */}
                    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
                        <div className="space-y-6">
                            <Section
                                title="Contact Details"
                                description="What kind of contact and its value."
                                size="xs"
                            >
                                <Field label="Type" error={errors.contact_type}>
                                    <select
                                        className={inputClass}
                                        value={data.contact_type}
                                        onChange={(e) =>
                                            setData(
                                                "contact_type",
                                                e.target
                                                    .value as SchoolContactFormData["contact_type"],
                                            )
                                        }
                                    >
                                        {CONTACT_TYPE_OPTIONS.map((opt) => (
                                            <option
                                                key={opt.value}
                                                value={opt.value}
                                            >
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>

                                <Field label="Value" error={errors.value}>
                                    <input
                                        required
                                        className={inputClass}
                                        value={data.value}
                                        onChange={(e) =>
                                            setData("value", e.target.value)
                                        }
                                        placeholder="e.g. +254 700 000 000"
                                    />
                                </Field>

                                <Field
                                    label="Label"
                                    error={errors.label}
                                    className="md:col-span-2"
                                >
                                    <input
                                        className={inputClass}
                                        value={data.label}
                                        onChange={(e) =>
                                            setData("label", e.target.value)
                                        }
                                        placeholder="e.g. Admissions office"
                                    />
                                </Field>

                                <Field
                                    label="Display order"
                                    error={errors.display_order}
                                >
                                    <input
                                        type="number"
                                        min={0}
                                        className={inputClass}
                                        value={data.display_order}
                                        onChange={(e) =>
                                            setData(
                                                "display_order",
                                                Number(e.target.value),
                                            )
                                        }
                                    />
                                </Field>
                            </Section>

                            <Section
                                title="Visibility"
                                description="How this contact appears on the public site."
                                size="xs"
                            >
                                <Field label="Primary">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={data.is_primary}
                                            onChange={(e) =>
                                                setData(
                                                    "is_primary",
                                                    e.target.checked,
                                                )
                                            }
                                            className="size-4 rounded border-input"
                                        />
                                        <span className="text-sm">
                                            Primary contact for this type
                                        </span>
                                    </label>
                                </Field>

                                <Field label="Public">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={data.is_public}
                                            onChange={(e) =>
                                                setData(
                                                    "is_public",
                                                    e.target.checked,
                                                )
                                            }
                                            className="size-4 rounded border-input"
                                        />
                                        <span className="text-sm">
                                            Show on public website
                                        </span>
                                    </label>
                                </Field>

                                <Field label="Active" className="md:col-span-2">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={data.is_active}
                                            onChange={(e) =>
                                                setData(
                                                    "is_active",
                                                    e.target.checked,
                                                )
                                            }
                                            className="size-4 rounded border-input"
                                        />
                                        <span className="text-sm">
                                            Contact is active
                                        </span>
                                    </label>
                                </Field>
                            </Section>
                        </div>
                    </div>

                    {/* Footer — pinned */}
                    <DialogFooter className="shrink-0 border-t px-6 py-4 sm:justify-end">
                        <button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            disabled={processing}
                            className="inline-flex items-center rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={processing || (isEdit && !isDirty)}
                            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Save className="size-4" />
                            {processing
                                ? "Saving..."
                                : isEdit
                                  ? "Save changes"
                                  : "Create contact"}
                        </button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
