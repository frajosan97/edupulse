import type { SchoolImage } from "@/types/school-image";

export interface ProgrammeDepartmentRef {
    id: number;
    name: string;
    code: string;
}

export interface Programme {
    id: number;
    department_id: number | null;
    grading_system_id: number | null;
    name: string;
    code: string;
    award_type: string;
    duration_value: number | null;
    duration_unit: string | null;
    duration_label: string | null;
    total_credit_hours: number | null;
    description: string | null;
    is_active: boolean;
    display_name: string;

    department?: ProgrammeDepartmentRef;

    /**
     * Primary image URL resolved by HasSchoolImages (banner → fallback).
     * Null when the programme has no attached image.
     */
    image_url: string | null;

    /**
     * Only present when the controller eager-loads `images`.
     * Use for gallery/admin views; cards should rely on `image_url`.
     */
    images?: SchoolImage[];

    courses_count?: number;
    units_count?: number;
    enrolments_count?: number;
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

/** Shape returned by the show endpoint — only what the edit dialog needs. */
export interface ProgrammePivots {
    course_ids: number[];
    unit_ids: number[];
}