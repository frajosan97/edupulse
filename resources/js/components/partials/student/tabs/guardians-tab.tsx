import {
    Briefcase,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Star,
    UserRound,
    Users,
} from "lucide-react";
import { Link } from "@inertiajs/react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProfileSection } from "@/components/ui/profile-section";
import { DetailRow } from "@/components/ui/detail-row";

import { edit as studentsEdit } from "@/routes/students";

import type { Student, StudentGuardian } from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function EmptyValue() {
    return <span className="italic text-muted-foreground">N/A</span>;
}

function humanise(value: string | null | undefined): string | null {
    if (!value) return null;
    return value
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function guardianName(g: StudentGuardian): string {
    return (
        g.full_name?.trim() ||
        `${g.first_name ?? ""} ${g.last_name ?? ""}`.trim() ||
        "Unnamed guardian"
    );
}

/* -------------------------------------------------------------------------- */
/* Guardian card                                                              */
/* -------------------------------------------------------------------------- */

function GuardianCard({ guardian }: { guardian: StudentGuardian }) {
    const name = guardianName(guardian);
    const relationship = humanise(guardian.relationship);
    const isPrimary = guardian.is_primary_contact;

    return (
        <div
            className={
                isPrimary
                    ? "rounded-xl border border-amber-300 bg-amber-50/40 p-4 ring-1 ring-amber-200 dark:border-amber-500/40 dark:bg-amber-500/5 dark:ring-amber-500/30"
                    : "rounded-xl border bg-card p-4"
            }
        >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <div
                        className={
                            isPrimary
                                ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                        }
                    >
                        <UserRound className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                            {relationship ?? "Guardian"}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-1">
                    {isPrimary && (
                        <Badge
                            title="Primary contact"
                            className="rounded-full border-none bg-amber-500 px-2 py-0.5 text-[10px] text-white"
                        >
                            <Star className="mr-1 h-3 w-3" />
                            Primary
                        </Badge>
                    )}

                    {guardian.is_emergency_contact && (
                        <Badge
                            title="Emergency contact"
                            className="rounded-full border-none bg-rose-500 px-2 py-0.5 text-[10px] text-white"
                        >
                            Emergency
                        </Badge>
                    )}

                    {guardian.can_collect && (
                        <Badge
                            title="Authorised to collect the student"
                            className="rounded-full border-none bg-emerald-600 px-2 py-0.5 text-[10px] text-white"
                        >
                            Can collect
                        </Badge>
                    )}
                </div>
            </div>

            {/* Details */}
            <div className="mt-4 space-y-0.5">
                <DetailRow icon={Phone} label="Phone">
                    {guardian.phone ? (
                        <a
                            href={`tel:${guardian.phone}`}
                            className="text-emerald-600 hover:underline dark:text-emerald-400"
                            aria-label={`Call ${name} at ${guardian.phone}`}
                        >
                            {guardian.phone}
                        </a>
                    ) : (
                        <EmptyValue />
                    )}
                </DetailRow>

                <DetailRow icon={Phone} label="Alternative phone">
                    {guardian.alternative_phone ? (
                        <a
                            href={`tel:${guardian.alternative_phone}`}
                            className="text-emerald-600 hover:underline dark:text-emerald-400"
                            aria-label={`Call ${name} at ${guardian.alternative_phone}`}
                        >
                            {guardian.alternative_phone}
                        </a>
                    ) : (
                        <EmptyValue />
                    )}
                </DetailRow>

                <DetailRow icon={Mail} label="Email">
                    {guardian.email ? (
                        <a
                            href={`mailto:${guardian.email}`}
                            className="break-all text-blue-600 hover:underline dark:text-blue-400"
                            aria-label={`Email ${name} at ${guardian.email}`}
                        >
                            {guardian.email}
                        </a>
                    ) : (
                        <EmptyValue />
                    )}
                </DetailRow>

                <DetailRow icon={Briefcase} label="Occupation">
                    {guardian.occupation?.trim() || <EmptyValue />}
                </DetailRow>

                <DetailRow icon={MapPin} label="Residential address">
                    {guardian.residential_address?.trim() || <EmptyValue />}
                </DetailRow>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Summary bar                                                                */
/* -------------------------------------------------------------------------- */

function SummaryBar({ guardians }: { guardians: StudentGuardian[] }) {
    const total = guardians.length;
    const emergency = guardians.filter((g) => g.is_emergency_contact).length;
    const primary = guardians.find((g) => g.is_primary_contact) ?? null;

    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                <span className="font-medium text-foreground">
                    {total}
                </span>{" "}
                guardian{total === 1 ? "" : "s"}
            </span>

            {emergency > 0 && (
                <span className="inline-flex items-center gap-1.5">
                    <span className="font-medium text-rose-600 dark:text-rose-400">
                        {emergency}
                    </span>{" "}
                    emergency contact{emergency === 1 ? "" : "s"}
                </span>
            )}

            {primary && (
                <span className="inline-flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    Primary:{" "}
                    <span className="font-medium text-foreground">
                        {guardianName(primary)}
                    </span>
                </span>
            )}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Main tab                                                                   */
/* -------------------------------------------------------------------------- */

export function GuardiansTab({ student }: { student: Student }) {
    const guardians = student.guardians ?? [];

    if (guardians.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                    <Users className="h-7 w-7 text-muted-foreground" />
                </div>

                <div className="space-y-1">
                    <p className="text-sm font-semibold">
                        No parents or guardians attached
                    </p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Add a parent or guardian to keep emergency contacts,
                        collection permissions and family information on the
                        student's record.
                    </p>
                </div>

                <Button asChild size="sm" variant="outline">
                    <Link href={studentsEdit(student.id).url}>
                        <Pencil className="mr-2 h-3.5 w-3.5" />
                        Add guardians
                    </Link>
                </Button>
            </div>
        );
    }

    /* Sort: primary first, then emergency contacts, then alphabetical by name */
    const sorted = [...guardians].sort((a, b) => {
        if (a.is_primary_contact !== b.is_primary_contact) {
            return a.is_primary_contact ? -1 : 1;
        }
        if (a.is_emergency_contact !== b.is_emergency_contact) {
            return a.is_emergency_contact ? -1 : 1;
        }
        return guardianName(a).localeCompare(guardianName(b));
    });

    return (
        <div className="space-y-4">
            <SummaryBar guardians={sorted} />

            <ProfileSection title="Parents & Guardians">
                <div className="col-span-full grid gap-4 md:grid-cols-2 py-3">
                    {sorted.map((g) => (
                        <GuardianCard key={g.id} guardian={g} />
                    ))}
                </div>
            </ProfileSection>
        </div>
    );
}
