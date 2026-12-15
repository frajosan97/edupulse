import { BadgeCheck, Calendar, Mail, Phone, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { FormSection, ReviewRow } from "@/components/forms";

import {
    RELATIONSHIP_OPTIONS,
    guardianFullName,
    type TabSharedProps,
} from "../types";

export interface ReviewTabProps extends TabSharedProps {
    isEdit: boolean;
    countyLabel?: string | null;
    constituencyLabel?: string | null;
    wardLabel?: string | null;
    locationLabel?: string | null;
}

export function ReviewTab({
    data,
    options,
    isEdit,
    countyLabel,
    constituencyLabel,
    wardLabel,
    locationLabel,
}: ReviewTabProps) {
    const isSchool = options.is_school_level;
    const isTertiary = options.is_tertiary_level;

    /* ---------------------------------------------------------------------- */
    /* Option lookups                                                         */
    /* ---------------------------------------------------------------------- */

    const genderOption =
        options.genders.find((g) => g.value === data.gender) ?? null;
    const statusOption =
        options.statuses.find((s) => s.value === data.student_status) ?? null;
    const classOption =
        options.classes.find((c) => c.value === data.class_id) ?? null;
    const streamOption =
        options.streams.find((s) => s.value === data.class_stream_id) ?? null;
    const yearOption =
        options.academic_years.find((y) => y.value === data.academic_year_id) ??
        null;
    const curriculumOption =
        (options.curricula ?? []).find((c) => c.value === data.curriculum_id) ??
        null;

    const availablePathways = (options.pathways ?? []).filter(
        (p) =>
            p.curriculum_id === null || p.curriculum_id === data.curriculum_id,
    );

    const pathwayOption =
        availablePathways.find((p) => p.value === data.pathway_id) ?? null;

    const programmeOption =
        options.programmes.find((p) => p.value === data.programme_id) ?? null;
    const courseOption =
        options.courses.find((c) => c.value === data.course_id) ?? null;

    /* ---------------------------------------------------------------------- */
    /* Derived values                                                         */
    /* ---------------------------------------------------------------------- */

    const fullName = [data.first_name, data.middle_name, data.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();

    const primaryGuardian = data.guardians.find(
        (guardian) => guardian.is_primary_contact,
    );

    const showPathway = isSchool && curriculumOption?.requires_pathway === true;

    const resolvedCounty = data.county_label ?? countyLabel ?? "—";
    const resolvedConstituency =
        data.constituency_label ?? constituencyLabel ?? "—";
    const resolvedWard = data.ward_label ?? wardLabel ?? "—";
    const resolvedLocation = data.location_label ?? locationLabel ?? "—";

    return (
        <>
            {/* ── Student details ─────────────────────────────────────────── */}
            <FormSection
                icon={BadgeCheck}
                title="Student details"
                description="Confirm the student's information"
                contentClassName="sm:grid-cols-2 xl:grid-cols-3"
            >
                <ReviewRow label="Full name" value={fullName || "—"} />
                <ReviewRow
                    label="Admission no."
                    value={data.admission_number || "—"}
                />
                <ReviewRow
                    label="Admission date"
                    value={data.admission_date || "—"}
                />
                <ReviewRow label="Email" value={data.email || "—"} />
                <ReviewRow label="Phone" value={data.phone || "—"} />
                <ReviewRow
                    label="Gender"
                    value={genderOption?.label ?? "Not specified"}
                />
                <ReviewRow
                    label="Date of birth"
                    value={data.date_of_birth || "—"}
                />
                <ReviewRow
                    label="Nationality"
                    value={data.nationality || "—"}
                />
                <ReviewRow
                    label="Citizenship"
                    value={data.citizenship || "—"}
                />
                <ReviewRow
                    label="Residential address"
                    value={data.residential_address || "—"}
                />
                <ReviewRow
                    label="Student status"
                    value={
                        <Badge variant="outline" className="font-medium">
                            {statusOption?.label ?? data.student_status}
                        </Badge>
                    }
                />
            </FormSection>

            {/* ── Enrolment ───────────────────────────────────────────────── */}
            {(isSchool || isTertiary) && (
                <FormSection
                    icon={BadgeCheck}
                    title={isSchool ? "Class enrolment" : "Programme enrolment"}
                    description="Confirm enrolment details"
                    contentClassName="sm:grid-cols-2 xl:grid-cols-3"
                >
                    <ReviewRow
                        label="Academic year"
                        value={yearOption?.label ?? "—"}
                    />

                    {isSchool && (
                        <>
                            <ReviewRow
                                label="Class"
                                value={classOption?.label ?? "—"}
                            />
                            <ReviewRow
                                label="Stream"
                                value={streamOption?.label ?? "—"}
                            />
                            <ReviewRow
                                label="Curriculum"
                                value={curriculumOption?.label ?? "—"}
                            />

                            {showPathway && (
                                <ReviewRow
                                    label="Pathway"
                                    value={pathwayOption?.label ?? "—"}
                                />
                            )}
                        </>
                    )}

                    {isTertiary && (
                        <>
                            <ReviewRow
                                label="Programme"
                                value={programmeOption?.label ?? "—"}
                            />
                            <ReviewRow
                                label="Course"
                                value={courseOption?.label ?? "—"}
                            />
                        </>
                    )}
                </FormSection>
            )}

            {/* ── Location ────────────────────────────────────────────────── */}
            <FormSection
                icon={BadgeCheck}
                title="Location"
                description="Optional geography"
                contentClassName="sm:grid-cols-2 xl:grid-cols-3"
            >
                <ReviewRow label="County" value={resolvedCounty} />
                <ReviewRow label="Constituency" value={resolvedConstituency} />
                <ReviewRow label="Ward" value={resolvedWard} />
                <ReviewRow label="Location" value={resolvedLocation} />
            </FormSection>

            {/* ── Guardians ───────────────────────────────────────────────── */}
            <FormSection
                icon={Users}
                title="Parents & guardians"
                description="Review the student's family and contact information"
                contentClassName="sm:grid-cols-2 xl:grid-cols-3"
            >
                {data.guardians.length === 0 ? (
                    <div className="col-span-full rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        No parents or guardians have been added.
                    </div>
                ) : (
                    data.guardians.map((guardian, index) => (
                        <div
                            key={guardian.id ?? `review-${index}`}
                            className="space-y-3 rounded-lg border p-4"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="text-sm font-semibold">
                                        {guardianFullName(guardian) ||
                                            `Guardian ${index + 1}`}
                                    </p>
                                    <p className="text-xs capitalize text-muted-foreground">
                                        {RELATIONSHIP_OPTIONS.find(
                                            (option) =>
                                                option.value ===
                                                guardian.relationship,
                                        )?.label ??
                                            guardian.relationship ??
                                            "Relationship not specified"}
                                    </p>
                                </div>

                                {guardian.is_primary_contact && (
                                    <Badge variant="secondary">Primary</Badge>
                                )}
                            </div>

                            <div className="space-y-2 text-xs text-muted-foreground">
                                {guardian.phone && (
                                    <p className="flex items-center gap-2">
                                        <Phone className="h-3.5 w-3.5" />
                                        {guardian.phone}
                                    </p>
                                )}
                                {guardian.alternative_phone && (
                                    <p className="flex items-center gap-2">
                                        <Phone className="h-3.5 w-3.5" />
                                        {guardian.alternative_phone}
                                    </p>
                                )}
                                {guardian.email && (
                                    <p className="flex items-center gap-2 break-all">
                                        <Mail className="h-3.5 w-3.5" />
                                        {guardian.email}
                                    </p>
                                )}
                                {guardian.occupation && (
                                    <p className="text-xs text-muted-foreground">
                                        Occupation:{" "}
                                        <span className="text-foreground">
                                            {guardian.occupation}
                                        </span>
                                    </p>
                                )}
                                {guardian.residential_address && (
                                    <p className="text-xs text-muted-foreground">
                                        Address:{" "}
                                        <span className="text-foreground">
                                            {guardian.residential_address}
                                        </span>
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {guardian.is_emergency_contact && (
                                    <Badge variant="outline">
                                        Emergency contact
                                    </Badge>
                                )}
                                {guardian.can_collect && (
                                    <Badge variant="outline">Can collect</Badge>
                                )}
                            </div>
                        </div>
                    ))
                )}

                {primaryGuardian && (
                    <div className="col-span-full rounded-lg border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground">
                        Primary contact:{" "}
                        <span className="font-medium text-foreground">
                            {guardianFullName(primaryGuardian)}
                        </span>
                    </div>
                )}
            </FormSection>

            {/* ── Final confirmation ──────────────────────────────────────── */}
            <FormSection
                icon={Calendar}
                title="Final confirmation"
                description="Before saving the student record"
            >
                <div className="col-span-full rounded-lg border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground">
                    <p className="flex items-start gap-1.5">
                        <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                            {isEdit
                                ? "Updates take effect immediately. Changing the class or programme starts a new enrolment record on the backend."
                                : "A temporary password will be generated and emailed to the student."}
                        </span>
                    </p>
                </div>
            </FormSection>
        </>
    );
}
