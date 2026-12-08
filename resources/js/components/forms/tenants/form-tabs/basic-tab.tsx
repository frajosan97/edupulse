import { Building2, Mail, Phone, UserRound } from "lucide-react";

import { FormSelect, selectValue } from "@/components/ui/form-select";
import type { RSOption } from "@/components/ui/form-select";
import { Field } from "@/components/input-form-field";
import { Input } from "@/components/ui/input";
import SectionHeading from "@/components/section-heading";

import type { InstitutionType, TenantStatus } from "@/types/enums";
import type { TenantFormPayload } from "@/types/tenant";

interface Props {
    data: TenantFormPayload;
    errors: Record<string, string | undefined>;
    setData: {
        <K extends keyof TenantFormPayload>(
            key: K,
            value: TenantFormPayload[K],
        ): void;
        (updater: (data: TenantFormPayload) => TenantFormPayload): void;
    };
}

const INSTITUTION_OPTIONS: RSOption<InstitutionType>[] = [
    { value: "primary", label: "Primary" },
    { value: "secondary", label: "Secondary" },
    { value: "college", label: "College" },
    { value: "university", label: "University" },
];

const STATUS_OPTIONS: RSOption<TenantStatus>[] = [
    { value: "pending", label: "Pending" },
    { value: "active", label: "Active" },
    { value: "suspended", label: "Suspended" },
    { value: "cancelled", label: "Cancelled" },
];

export function BasicTab({ data, errors, setData }: Props) {
    return (
        <section className="space-y-6">
            <div className="rounded-xl border bg-card p-4 sm:p-5">
                <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                        <Field
                            label="School / Organisation name"
                            error={errors.name}
                        >
                            <Input
                                id="name"
                                value={data.name}
                                onChange={(event) =>
                                    setData("name", event.target.value)
                                }
                                placeholder="e.g. Nairobi Academy"
                                autoFocus
                                required
                            />
                        </Field>
                    </div>

                    <Field
                        label="Institution type"
                        error={errors.institution_type}
                    >
                        <FormSelect<RSOption<InstitutionType>>
                            usePortal
                            isSearchable={false}
                            options={INSTITUTION_OPTIONS}
                            value={
                                INSTITUTION_OPTIONS.find(
                                    (option) =>
                                        option.value === data.institution_type,
                                ) ?? null
                            }
                            onChange={(option) => {
                                const value = selectValue(option);

                                if (value != null) {
                                    setData("institution_type", value);
                                }
                            }}
                        />
                    </Field>

                    <Field label="Status" error={errors.status}>
                        <FormSelect<RSOption<TenantStatus>>
                            usePortal
                            isSearchable={false}
                            options={STATUS_OPTIONS}
                            value={
                                STATUS_OPTIONS.find(
                                    (option) => option.value === data.status,
                                ) ??
                                STATUS_OPTIONS[0] ??
                                null
                            }
                            onChange={(option) => {
                                const value = selectValue(option);

                                if (value != null) {
                                    setData("status", value);
                                }
                            }}
                        />
                    </Field>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-4 sm:p-5">
                <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
                    <Field label="Full name" error={errors.contact_name}>
                        <Input
                            id="contact_name"
                            value={data.contact_name}
                            onChange={(event) =>
                                setData("contact_name", event.target.value)
                            }
                            placeholder="Jane Doe"
                            autoComplete="name"
                        />
                    </Field>

                    <Field label="Email" error={errors.email}>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={(event) =>
                                    setData("email", event.target.value)
                                }
                                placeholder="jane@school.ac.ke"
                                autoComplete="email"
                                className="pl-9"
                                required
                            />
                        </div>
                    </Field>

                    <Field label="Billing email" error={errors.billing_email}>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="billing_email"
                                type="email"
                                value={data.billing_email}
                                onChange={(event) =>
                                    setData("billing_email", event.target.value)
                                }
                                placeholder="billing@school.ac.ke"
                                autoComplete="email"
                                className="pl-9"
                            />
                        </div>
                    </Field>

                    <Field
                        label="Phone"
                        hint="Used for SMS notifications and communication."
                        error={errors.phone}
                    >
                        <div className="relative">
                            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="phone"
                                value={data.phone}
                                onChange={(event) =>
                                    setData("phone", event.target.value)
                                }
                                placeholder="07XX XXX XXX"
                                autoComplete="tel"
                                className="pl-9"
                            />
                        </div>
                    </Field>

                    <div className="sm:col-span-2">
                        <Field
                            label="Address"
                            hint="Postal or physical address."
                            error={errors.address}
                        >
                            <Input
                                id="address"
                                value={data.address}
                                onChange={(event) =>
                                    setData("address", event.target.value)
                                }
                                placeholder="P.O. Box 1234, Nairobi"
                            />
                        </Field>
                    </div>
                </div>
            </div>
        </section>
    );
}
