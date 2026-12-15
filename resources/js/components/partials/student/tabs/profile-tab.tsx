import {
    BookOpen,
    Building2,
    CalendarDays,
    CheckCircle2,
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

import { cn, formatDate } from "@/lib/utils";

import type { Student, StudentGeo } from "@/types/student";

interface ProfileTabProps {
    student: Student;
}

function EmptyValue() {
    return <span className="italic text-muted-foreground">N/A</span>;
}

function resolveGeo(student: Student): StudentGeo {
    if (student.geo) return student.geo;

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
    const displayName = student.name?.trim() || "Unnamed student";
    const isActive = student.student_status === "active";
    const isAccountActive = student.status === "active";

    const classEnrolment = student.class_enrolment;
    const programmeEnrolment = student.programme_enrolment;

    const isSchoolLevel = student.is_school_level;
    const isTertiaryLevel = student.is_tertiary_level;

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
            </div>
        </div>
    );
}
