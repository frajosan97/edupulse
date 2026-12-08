// resources/js/types/exam.ts
import type { StatusColor } from "./common";
import type { ExamStatus } from "./enums";

export type ExamStatusColor = StatusColor;
import type { DataTableFilters } from "@/types/data-table";

export interface ExamTerm {
    id: number;
    name: string;
    academic_year_id: number;
    academic_year?: { id: number; name: string } | null;
}

export interface ExamClass {
    id: number;
    exam_id: number;
    class_id: number;
    class_stream_id: number | null;
    level: "class" | "stream";
    is_active: boolean;
    assigned_date?: string | null;
    end_date?: string | null;
    notes?: string | null;
    deleted_at?: string | null;
    class?: { id: number; name: string } | null;
    stream?: { id: number; name: string } | null;
    assigned_by?: { id: number; name: string } | null;
}

export interface Exam {
    id: number;
    term_id: number;
    term: ExamTerm | null;
    name: string;
    code: string;
    description: string | null;
    start_date: string | null;
    end_date: string | null;
    is_published: boolean;
    is_active: boolean;
    status: ExamStatus;
    status_label: string;
    status_color: ExamStatusColor;
    exam_classes_count?: number;
    results_count?: number;
    class_ids?: number[];
    classes?: ExamClass[];
    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

export interface ExamClassFilters extends DataTableFilters {
    status: "" | "0" | "1";
    level: string;
    trashed: "" | "with" | "only";
}

export interface ExamPermissions {
    update: boolean;
    delete: boolean;
}