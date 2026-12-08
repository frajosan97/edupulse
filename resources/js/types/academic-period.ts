
// resources/js/types/academic-period.ts

export type AcademicPeriodType =
    | "term"
    | "semester"
    | "trimester"
    | "quarter";

export type AcademicPeriodStatus =
    | "active"
    | "completed"
    | "upcoming";

export interface AcademicPeriodAcademicYear {
    id: number;
    name: string;
    code: string;
}

export interface AcademicPeriod {
    id: number;

    academic_year_id: number;
    academic_year?: AcademicPeriodAcademicYear;

    name: string;
    code: string;

    period_type: AcademicPeriodType;
    sequence: number;

    start_date: string;
    end_date: string;

    is_current: boolean;
    is_ongoing: boolean;

    status: AcademicPeriodStatus;

    duration_in_days: number;
    display_name: string;

    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}
