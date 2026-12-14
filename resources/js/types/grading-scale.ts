import type { GradingSystemRef } from "./grading-system";

export interface GradingScale {
    id: number;
    grading_system_id: number;
    grade: string;
    grade_label: string | null;
    minimum_score: number;
    maximum_score: number;
    points: number | null;
    description: string | null;
    remark: string | null;
    swahili_remark: string | null;
    display_order: number;
    score_range_label: string;
    full_label: string;
    grading_system?: GradingSystemRef;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}