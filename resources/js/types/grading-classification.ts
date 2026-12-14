import type { GradingSystemRef } from "./grading-system";

export interface GradingClassification {
    id: number;
    grading_system_id: number;
    name: string;
    minimum_value: number;
    maximum_value: number;
    description: string | null;
    display_order: number;
    value_range_label: string;
    full_label: string;
    is_open_ended: boolean;
    grading_system?: GradingSystemRef;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}