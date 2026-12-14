import {
    BookOpen,
    Building2,
    CalendarDays,
    CheckCircle2,
    CircleDot,
    Clock,
    Contact,
    GraduationCap,
    Hash,
    Layers,
    Mail,
    MapPin,
    Navigation,
    Phone,
    School,
    ShieldCheck,
    User as UserIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ProfileSection } from "@/components/ui/profile-section";
import { DetailRow } from "@/components/ui/detail-row";

import { cn, formatDate, initialsOf } from "@/lib/utils";

import type { Student, StudentGeo } from "@/types/student";
import useAppData from "@/hooks/use-app-data";

interface ProfileTabProps {
    student: Student;
}

function EmptyValue() {
    return <span className="italic text-muted-foreground">N/A</span>;
}

function GenderLabel({ gender }: { gender?: string | null }) {
    if (!gender) return <EmptyValue />;

    const labels: Record<string, string> = {
        male: "Male",
        female: "Female",
        other: "Other",
    };

    return labels[gender.toLowerCase()] ?? gender;
}

/**
 * Resolve the geo data, preferring the grouped `geo` object and falling
 * back to the flat fields returned by StudentResource.
 */
function resolveGeo(student: Student): StudentGeo {
    if (student.geo) {
        return student.geo;
    }

    return {
        county_id: student.county_id ?? null,
        county_name: student.county_name ?? null,
        constituency_id: student.constituency_id ?? null,
        constituency_name: student.constituency_name ?? null,
        ward_id: student.ward_id ?? null,
        ward_name: student.ward_name ?? null,
        location_id: student.location_id ?? null,
        location_name: student.location_name ?? null,
    };
}

export function ProfileTab({ student }: ProfileTabProps) {
    const { institutionType } = useAppData();

    const displayName = student.name?.trim() || "Unnamed student";

    const isActive = student.student_status === "active";

    const isAccountActive = student.status === "active";

    const classEnrolment = student.class_enrolment;
    const programmeEnrolment = student.programme_enrolment;

    const isSchoolLevel =
        institutionType === "primary" || institutionType === "secondary";

    const isTertiaryLevel =
        institutionType === "college" || institutionType === "university";

    const geo = resolveGeo(student);

    const hasGeo = Boolean(
        geo.county_id || geo.constituency_id || geo.ward_id || geo.location_id,
    );

    return (
        <div className="grid gap-5 md:grid-cols-2">
            {/* Left column */}
            <div className="space-y-5">
                <ProfileSection title="Personal Information">
                    <DetailRow icon={UserIcon} label="Full Name">
                        <span className="font-medium">{displayName}</span>
                    </DetailRow>

                    <DetailRow icon={Mail} label="Email">
                        {student.email ? (
                            <a
                                href={`mailto:${student.email}`}
                                className="break-all text-blue-600 hover:underline dark:text-blue-400"
                            >
                                {student.email}
                            </a>
                        ) : (
                            <EmptyValue />
                        )}
                    </DetailRow>

                    <DetailRow icon={Phone} label="Phone">
                        {student.phone ? (
                            <a
                                href={`tel:${student.phone}`}
                                className="text-emerald-600 hover:underline dark:text-emerald-400"
                            >
                                {student.phone}
                            </a>
                        ) : (
                            <EmptyValue />
                        )}
                    </DetailRow>

                    <DetailRow icon={CircleDot} label="Gender">
                        <GenderLabel gender={student.gender} />
                    </DetailRow>

                    <DetailRow icon={Contact} label="Initials">
                        {initialsOf(displayName)}
                    </DetailRow>

                    <DetailRow icon={CalendarDays} label="Date of Birth">
                        {formatDate(student.date_of_birth)}
                    </DetailRow>

                    <DetailRow icon={MapPin} label="Residential Address">
                        {student.residential_address || <EmptyValue />}
                    </DetailRow>
                </ProfileSection>

                <ProfileSection title="Admission Information">
                    <DetailRow icon={Hash} label="Admission Number">
                        <span className="font-medium">
                            {student.admission_number || <EmptyValue />}
                        </span>
                    </DetailRow>

                    <DetailRow icon={CalendarDays} label="Admission Date">
                        {formatDate(student.admission_date)}
                    </DetailRow>

                    <DetailRow icon={CheckCircle2} label="Student Status">
                        <Badge
                            className={cn(
                                "rounded-full border-none px-2 py-0.5 text-xs font-semibold capitalize",
                                isActive
                                    ? "bg-emerald-600 text-white hover:bg-emerald-600/90"
                                    : "bg-amber-500 text-white hover:bg-amber-500/90",
                            )}
                        >
                            {student.student_status || "Unknown"}
                        </Badge>
                    </DetailRow>

                    <DetailRow icon={ShieldCheck} label="Account Status">
                        <Badge
                            className={cn(
                                "rounded-full border-none px-2 py-0.5 text-xs font-semibold capitalize",
                                isAccountActive
                                    ? "bg-emerald-600 text-white hover:bg-emerald-600/90"
                                    : "bg-amber-500 text-white hover:bg-amber-500/90",
                            )}
                        >
                            {student.status || "Unknown"}
                        </Badge>
                    </DetailRow>
                </ProfileSection>
            </div>

            {/* Right column */}
            <div className="space-y-5">
                {/* School-level placement */}
                {isSchoolLevel && classEnrolment && (
                    <ProfileSection title="Academic Placement">
                        <DetailRow icon={School} label="Class">
                            {classEnrolment.class_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={Layers} label="Stream">
                            {classEnrolment.stream_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={CalendarDays} label="Academic Year">
                            {classEnrolment.academic_year_code || (
                                <EmptyValue />
                            )}
                        </DetailRow>

                        <DetailRow icon={CheckCircle2} label="Enrolment Status">
                            {classEnrolment.status || <EmptyValue />}
                        </DetailRow>
                    </ProfileSection>
                )}

                {/* Tertiary-level placement */}
                {isTertiaryLevel && programmeEnrolment && (
                    <ProfileSection title="Programme Placement">
                        <DetailRow icon={GraduationCap} label="Programme">
                            {programmeEnrolment.programme_name || (
                                <EmptyValue />
                            )}
                        </DetailRow>

                        <DetailRow icon={BookOpen} label="Course">
                            {programmeEnrolment.course_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={CalendarDays} label="Academic Year">
                            {programmeEnrolment.academic_year_code || (
                                <EmptyValue />
                            )}
                        </DetailRow>

                        <DetailRow icon={CheckCircle2} label="Enrolment Status">
                            {programmeEnrolment.status || <EmptyValue />}
                        </DetailRow>
                    </ProfileSection>
                )}

                {/* Geo location */}
                {hasGeo && (
                    <ProfileSection title="Location">
                        <DetailRow icon={MapPin} label="County">
                            {geo.county_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={Building2} label="Constituency">
                            {geo.constituency_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={Navigation} label="Ward">
                            {geo.ward_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={MapPin} label="Location">
                            {geo.location_name || <EmptyValue />}
                        </DetailRow>
                    </ProfileSection>
                )}

                <ProfileSection title="Personal & Identification Details">
                    <DetailRow icon={MapPin} label="Nationality">
                        {student.nationality || <EmptyValue />}
                    </DetailRow>

                    <DetailRow icon={Contact} label="Citizenship">
                        {student.citizenship || <EmptyValue />}
                    </DetailRow>
                </ProfileSection>

                <ProfileSection title="Additional Information">
                    <DetailRow icon={CalendarDays} label="Created">
                        {formatDate(student.created_at)}
                    </DetailRow>

                    <DetailRow icon={Clock} label="Last Updated">
                        {formatDate(student.updated_at)}
                    </DetailRow>
                </ProfileSection>
            </div>
        </div>
    );
}
