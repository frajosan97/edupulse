// resources/js/types/exam.ts
import type { DataTableFilters } from "@/types/data-table";

// ─── Term ───────────────────────────────────────────────────────

export interface ExamTerm {
    id: number;
    name: string;
    academic_year_id: number;
    academic_year?: { id: number; name: string } | null;
}

// ─── Exam class (row shape from ExamClassResource) ──────────────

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

// ─── Exam ───────────────────────────────────────────────────────

export type ExamStatus =
    | "draft"
    | "scheduled"
    | "in_progress"
    | "published"
    | "archived";

export type ExamStatusColor = "green" | "blue" | "gray" | "red" | "yellow";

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

// ─── Filters ────────────────────────────────────────────────────

/**
 * Filters accepted by `IndexExamClassRequest::filters()`.
 * Extends `DataTableFilters` so `search`, `sort`, `dir`, `per_page`
 * come from the base.
 */
export interface ExamClassFilters extends DataTableFilters {
    status: "" | "0" | "1";
    level: string;
    trashed: "" | "with" | "only";
}

// ─── Permissions ────────────────────────────────────────────────

/**
 * Permissions bag for a single exam.
 *
 * `restore` and `forceDelete` were removed when the restore / force-delete
 * flows were dropped from the UI. Soft-deleted rows are now invisible to
 * the frontend and cannot be restored from any screen.
 */
export interface ExamPermissions {
    update: boolean;
    delete: boolean;
}