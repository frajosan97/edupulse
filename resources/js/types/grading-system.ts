/* -------------------------------------------------------------------------- */
/* Grading System                                                             */
/* -------------------------------------------------------------------------- */

import type { GradingScale } from "./grading-scale";
import type { GradingClassification } from "./grading-classification";

export type GradingSystemType = "844" | "cbc" | "gpa";

/**
 * Minimal shape used by <Select> pickers and locked-dialog props.
 * Never carries nested relations.
 */
export interface GradingSystemRef {
    id: number;
    name: string;
    code: string;
    type: GradingSystemType;
}

/**
 * Full list/index shape returned by GradingSystemResource.
 */
export interface GradingSystem {
    id: number;
    name: string;
    code: string;
    type: GradingSystemType;
    description: string | null;
    is_default: boolean;
    is_active: boolean;
    display_name: string;
    scales_count?: number;
    classifications_count?: number;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}

/**
 * Shape returned by GradingSystemController::show().
 * Extends GradingSystem with the loaded relations.
 */
export interface GradingSystemShow extends GradingSystem {
    scales: GradingScale[];
    classifications: GradingClassification[];
}

/**
 * Convenience union for props that accept either the list or show shape.
 */
export type GradingSystemLike = GradingSystem | GradingSystemShow;

/* -------------------------------------------------------------------------- */
/* Re-exports                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Re-export the child types here so show-page consumers can import
 * everything from a single module:
 *
 *   import type { GradingSystemShow, GradingScale, GradingClassification }
 *     from "@/types/grading-system";
 */
export type { GradingScale } from "./grading-scale";
export type { GradingClassification } from "./grading-classification";