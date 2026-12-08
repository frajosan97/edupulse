
// resources/js/types/academic-year.ts

export type AcademicYearStatus = "active" | "completed" | "upcoming";

export interface AcademicYear {
    id: number;
    name: string;
    code: string;

    start_date: string;
    end_date: string;

    is_current: boolean;
    is_ongoing: boolean;
    status: AcademicYearStatus;
    description: string | null;

    duration_in_days: number;
    display_name: string;

    periods_count?: number;

    created_at: string;
    updated_at: string;
    deleted_at: string | null;
}
