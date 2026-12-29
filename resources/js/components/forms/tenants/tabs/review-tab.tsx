// resources/js/components/tenants/form-tabs/review-tab.tsx
import {
    Building2,
    Globe,
    Layers,
    Mail,
    MapPin,
    Phone,
    UserRound,
} from "lucide-react";

import SectionHeading from "@/components/section-heading";
import { Badge } from "@/components/ui/badge";

import type { Module } from "@/types";
import type { TenantFormPayload } from "@/types/tenant";

interface Props {
    data: TenantFormPayload;
    modules?: Module[];
    institutionTypeLabels?: Record<string, string>;
    statusLabels?: Record<string, string>;
    countyName?: string;
    constituencyName?: string;
    wardName?: string;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium text-foreground sm:text-right">
                {value || <span className="text-muted-foreground">—</span>}
            </dd>
        </div>
    );
}

function Card({
    title,
    icon: Icon,
    children,
}: {
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    children: React.ReactNode;
}) {
    return (
        <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="mb-2 flex items-center gap-2">
                <Icon className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">{title}</h3>
            </div>
            <dl className="divide-y">{children}</dl>
        </div>
    );
}

export function ReviewTab({
    data,
    modules = [],
    institutionTypeLabels = {
        primary: "Primary",
        secondary: "Secondary",
        college: "College",
        university: "University",
    },
    statusLabels = {
        pending: "Pending",
        active: "Active",
        suspended: "Suspended",
        cancelled: "Cancelled",
    },
    countyName,
    constituencyName,
    wardName,
}: Props) {
    const moduleNameById = new Map(modules.map((m) => [Number(m.id), m.name]));

    const selectedModules = data.modules.filter(
        (selection) => selection.module_id,
    );

    return (
        <section className="space-y-4">
            <SectionHeading
                title="Review"
                description="Confirm the details below before saving."
            />

            <Card title="Organisation" icon={Building2}>
                <Row label="Name" value={data.name} />
                <Row
                    label="Institution type"
                    value={
                        data.institution_type
                            ? institutionTypeLabels[data.institution_type]
                            : null
                    }
                />
                <Row label="Status" value={statusLabels[data.status]} />
            </Card>

            <Card title="Contact" icon={UserRound}>
                <Row label="Contact name" value={data.contact_name} />
                <Row
                    label="Email"
                    value={
                        data.email ? (
                            <span className="inline-flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                                {data.email}
                            </span>
                        ) : null
                    }
                />
                <Row
                    label="Billing email"
                    value={
                        data.billing_email ? (
                            <span className="inline-flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                                {data.billing_email}
                            </span>
                        ) : null
                    }
                />
                <Row
                    label="Phone"
                    value={
                        data.phone ? (
                            <span className="inline-flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                {data.phone}
                            </span>
                        ) : null
                    }
                />
                <Row label="Address" value={data.address} />
            </Card>

            <Card title="Domains" icon={Globe}>
                {data.domains.length === 0 ? (
                    <p className="py-2 text-sm text-muted-foreground">
                        No domains configured.
                    </p>
                ) : (
                    <ul className="space-y-1.5 py-2">
                        {data.domains.map((domain, index) => (
                            <li
                                key={domain.id ?? `new-${index}`}
                                className="flex items-center justify-between gap-2 text-sm"
                            >
                                <span className="font-medium">
                                    {domain.domain}
                                </span>
                                {domain.is_primary && (
                                    <Badge variant="secondary">Primary</Badge>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </Card>

            <Card title="Location" icon={MapPin}>
                <Row label="County" value={countyName} />
                <Row label="Constituency" value={constituencyName} />
                <Row label="Ward" value={wardName} />
            </Card>

            <Card title="Modules" icon={Layers}>
                {selectedModules.length === 0 ? (
                    <p className="py-2 text-sm text-muted-foreground">
                        No modules selected.
                    </p>
                ) : (
                    <ul className="divide-y py-2">
                        {selectedModules.map((selection) => (
                            <li
                                key={selection.module_id}
                                className="flex items-start justify-between gap-4 py-1.5 text-sm"
                            >
                                <span className="font-medium">
                                    {moduleNameById.get(
                                        Number(selection.module_id),
                                    ) ?? `Module #${selection.module_id}`}
                                </span>
                                <span className="text-right text-xs text-muted-foreground">
                                    {selection.student_count} students ·{" "}
                                    {selection.billing_cycle}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
        </section>
    );
}
