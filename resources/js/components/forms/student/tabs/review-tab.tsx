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
    /** Geography label lookups resolved by the parent form. */
    countyLabel?: string | null;
    constituencyLabel?: string | null;
    wardLabel?: string | null;
    locationLabel?: string | null;
}

function reqLabel(text: string) {
    return (
        <>
            {text} <span className="text-destructive">*</span>
        </>
    );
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
    const programmeOption =
        options.programmes.find((p) => p.value === data.programme_id) ?? null;
    const courseOption =
        options.courses.find((c) => c.value === data.course_id) ?? null;

    const fullName = [data.first_name, data.middle_name, data.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();

    const primaryGuardian = data.guardians.find(
        (guardian) => guardian.is_primary_contact,
    );

    return (
        <>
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
                <ReviewRow label="Email" value={data.email || "—"} />
                <ReviewRow label="Phone" value={data.phone || "—"} />
                <ReviewRow
                    label="Gender"
                    value={genderOption?.label ?? "Not specified"}
                />
                <ReviewRow
                    label="Student status"
                    value={
                        <Badge variant="outline" className="font-medium">
                            {statusOption?.label ?? data.student_status}
                        </Badge>
                    }
                />

                <ReviewRow label="County" value={countyLabel ?? "—"} />
                <ReviewRow
                    label="Constituency"
                    value={constituencyLabel ?? "—"}
                />
                <ReviewRow label="Ward" value={wardLabel ?? "—"} />
                <ReviewRow label="Location" value={locationLabel ?? "—"} />

                {isSchool && (
                    <>
                        <ReviewRow
                            label="Academic year"
                            value={yearOption?.label ?? "—"}
                        />
                        <ReviewRow
                            label="Class"
                            value={classOption?.label ?? "—"}
                        />
                        <ReviewRow
                            label="Stream"
                            value={streamOption?.label ?? "—"}
                        />
                    </>
                )}

                {isTertiary && (
                    <>
                        <ReviewRow
                            label="Academic year"
                            value={yearOption?.label ?? "—"}
                        />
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
                                {guardian.email && (
                                    <p className="flex items-center gap-2 break-all">
                                        <Mail className="h-3.5 w-3.5" />
                                        {guardian.email}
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
