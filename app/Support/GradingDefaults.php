<?php

declare(strict_types=1);

namespace App\Support;

use App\Enums\InstitutionType;
use App\Models\SchoolProfile;

class GradingDefaults
{
    /* =====================================================================
     | Scales (score → grade). Depends only on grading system type.
     |===================================================================== */

    public static function scales(string $type): array
    {
        return match ($type) {
            '844' => self::scales844(),
            'cbc' => self::scalesCbc(),
            'gpa' => self::scalesGpa(),
            default => [],
        };
    }

    /* =====================================================================
     | Classifications (aggregate → award). Depends on institution_type
     | AND grading type. Institution type wins for the naming vocabulary.
     |===================================================================== */

    public static function classifications(
        string $type,
        ?InstitutionType $institution = null,
    ): array {
        // Resolve institution from the tenant profile when not supplied.
        $institution ??= SchoolProfile::current()?->institution_type;

        return match (true) {
            // CBC always uses competency-band naming, regardless of institution
            $type === 'cbc' => self::classificationsCbc(),

            // 844 uses KCSE bands (secondary) or KCPE bands (primary)
            $type === '844' && $institution === InstitutionType::Primary
            => self::classifications844Primary(),
            $type === '844'
            => self::classifications844Secondary(),

            // GPA — naming depends on whether it's a college or university
            $type === 'gpa' && $institution === InstitutionType::University
            => self::classificationsGpaUniversity(),
            $type === 'gpa' && $institution === InstitutionType::College
            => self::classificationsGpaCollege(),
            $type === 'gpa' && $institution === InstitutionType::Secondary
            => self::classifications844Secondary(), // secondary GPA ≈ KCSE bands
            $type === 'gpa'
            => self::classificationsGpaCollege(),    // safe default

            default => [],
        };
    }

    /* =====================================================================
     | 844 / KCSE scales (letter grades A → E)
     |===================================================================== */

    private static function scales844(): array
    {
        return [
            ['grade' => 'A', 'grade_label' => 'Excellent', 'minimum_score' => 80, 'maximum_score' => 100, 'points' => 12, 'remark' => 'Excellent', 'swahili_remark' => 'Bora', 'display_order' => 1],
            ['grade' => 'A-', 'grade_label' => 'Very Good', 'minimum_score' => 75, 'maximum_score' => 79.99, 'points' => 11, 'remark' => 'Very Good', 'swahili_remark' => 'Vizuri Sana', 'display_order' => 2],
            ['grade' => 'B+', 'grade_label' => 'Good', 'minimum_score' => 70, 'maximum_score' => 74.99, 'points' => 10, 'remark' => 'Good', 'swahili_remark' => 'Vizuri', 'display_order' => 3],
            ['grade' => 'B', 'grade_label' => 'Good', 'minimum_score' => 65, 'maximum_score' => 69.99, 'points' => 9, 'remark' => 'Good', 'swahili_remark' => 'Vizuri', 'display_order' => 4],
            ['grade' => 'B-', 'grade_label' => 'Fair', 'minimum_score' => 60, 'maximum_score' => 64.99, 'points' => 8, 'remark' => 'Fair', 'swahili_remark' => 'Wastani', 'display_order' => 5],
            ['grade' => 'C+', 'grade_label' => 'Fair', 'minimum_score' => 55, 'maximum_score' => 59.99, 'points' => 7, 'remark' => 'Fair', 'swahili_remark' => 'Wastani', 'display_order' => 6],
            ['grade' => 'C', 'grade_label' => 'Average', 'minimum_score' => 50, 'maximum_score' => 54.99, 'points' => 6, 'remark' => 'Average', 'swahili_remark' => 'Wastani', 'display_order' => 7],
            ['grade' => 'C-', 'grade_label' => 'Average', 'minimum_score' => 45, 'maximum_score' => 49.99, 'points' => 5, 'remark' => 'Average', 'swahili_remark' => 'Wastani', 'display_order' => 8],
            ['grade' => 'D+', 'grade_label' => 'Below Avg', 'minimum_score' => 40, 'maximum_score' => 44.99, 'points' => 4, 'remark' => 'Below Avg', 'swahili_remark' => 'Hafifu', 'display_order' => 9],
            ['grade' => 'D', 'grade_label' => 'Below Avg', 'minimum_score' => 35, 'maximum_score' => 39.99, 'points' => 3, 'remark' => 'Below Avg', 'swahili_remark' => 'Hafifu', 'display_order' => 10],
            ['grade' => 'D-', 'grade_label' => 'Poor', 'minimum_score' => 30, 'maximum_score' => 34.99, 'points' => 2, 'remark' => 'Poor', 'swahili_remark' => 'Hafifu Sana', 'display_order' => 11],
            ['grade' => 'E', 'grade_label' => 'Very Poor', 'minimum_score' => 0, 'maximum_score' => 29.99, 'points' => 1, 'remark' => 'Very Poor', 'swahili_remark' => 'Mbaya', 'display_order' => 12],
        ];
    }

    /* =====================================================================
     | CBC scales (8 achievement levels)
     |===================================================================== */

    private static function scalesCbc(): array
    {
        return [
            ['grade' => 'EE1', 'grade_label' => 'Exceptional', 'minimum_score' => 90, 'maximum_score' => 100, 'points' => 8, 'remark' => 'Achievement Level 8 — Exceptional', 'swahili_remark' => 'Kiwango cha 8 — Bora Zaidi', 'display_order' => 1],
            ['grade' => 'EE2', 'grade_label' => 'Very Good', 'minimum_score' => 75, 'maximum_score' => 89, 'points' => 7, 'remark' => 'Achievement Level 7 — Very Good', 'swahili_remark' => 'Kiwango cha 7 — Vizuri Sana', 'display_order' => 2],
            ['grade' => 'ME1', 'grade_label' => 'Good', 'minimum_score' => 58, 'maximum_score' => 74, 'points' => 6, 'remark' => 'Achievement Level 6 — Good', 'swahili_remark' => 'Kiwango cha 6 — Vizuri', 'display_order' => 3],
            ['grade' => 'ME2', 'grade_label' => 'Fair', 'minimum_score' => 41, 'maximum_score' => 57, 'points' => 5, 'remark' => 'Achievement Level 5 — Fair', 'swahili_remark' => 'Kiwango cha 5 — Wastani', 'display_order' => 4],
            ['grade' => 'AE1', 'grade_label' => 'Needs Improvement', 'minimum_score' => 31, 'maximum_score' => 40, 'points' => 4, 'remark' => 'Achievement Level 4 — Needs Improvement', 'swahili_remark' => 'Kiwango cha 4 — Anahitaji Kuboresha', 'display_order' => 5],
            ['grade' => 'AE2', 'grade_label' => 'Below Average', 'minimum_score' => 21, 'maximum_score' => 30, 'points' => 3, 'remark' => 'Achievement Level 3 — Below Average', 'swahili_remark' => 'Kiwango cha 3 — Chini ya Wastani', 'display_order' => 6],
            ['grade' => 'BE1', 'grade_label' => 'Well Below Average', 'minimum_score' => 11, 'maximum_score' => 20, 'points' => 2, 'remark' => 'Achievement Level 2 — Well Below Average', 'swahili_remark' => 'Kiwango cha 2 — Chini Sana', 'display_order' => 7],
            ['grade' => 'BE2', 'grade_label' => 'Minimal', 'minimum_score' => 0, 'maximum_score' => 10, 'points' => 1, 'remark' => 'Achievement Level 1 — Minimal', 'swahili_remark' => 'Kiwango cha 1 — Kiasi Kidogo', 'display_order' => 8],
        ];
    }

    /* =====================================================================
     | GPA scales (score → letter grade on 4.0 scale)
     |===================================================================== */

    private static function scalesGpa(): array
    {
        return [
            ['grade' => 'A', 'grade_label' => 'Excellent', 'minimum_score' => 90, 'maximum_score' => 100, 'points' => 4.0, 'remark' => 'Excellent', 'display_order' => 1],
            ['grade' => 'A-', 'grade_label' => 'Very Good', 'minimum_score' => 85, 'maximum_score' => 89.99, 'points' => 3.7, 'remark' => 'Very Good', 'display_order' => 2],
            ['grade' => 'B+', 'grade_label' => 'Good', 'minimum_score' => 80, 'maximum_score' => 84.99, 'points' => 3.3, 'remark' => 'Good', 'display_order' => 3],
            ['grade' => 'B', 'grade_label' => 'Good', 'minimum_score' => 75, 'maximum_score' => 79.99, 'points' => 3.0, 'remark' => 'Good', 'display_order' => 4],
            ['grade' => 'B-', 'grade_label' => 'Fair', 'minimum_score' => 70, 'maximum_score' => 74.99, 'points' => 2.7, 'remark' => 'Fair', 'display_order' => 5],
            ['grade' => 'C+', 'grade_label' => 'Fair', 'minimum_score' => 65, 'maximum_score' => 69.99, 'points' => 2.3, 'remark' => 'Fair', 'display_order' => 6],
            ['grade' => 'C', 'grade_label' => 'Average', 'minimum_score' => 60, 'maximum_score' => 64.99, 'points' => 2.0, 'remark' => 'Average', 'display_order' => 7],
            ['grade' => 'C-', 'grade_label' => 'Average', 'minimum_score' => 55, 'maximum_score' => 59.99, 'points' => 1.7, 'remark' => 'Average', 'display_order' => 8],
            ['grade' => 'D+', 'grade_label' => 'Below Avg', 'minimum_score' => 50, 'maximum_score' => 54.99, 'points' => 1.3, 'remark' => 'Below Avg', 'display_order' => 9],
            ['grade' => 'D', 'grade_label' => 'Below Avg', 'minimum_score' => 45, 'maximum_score' => 49.99, 'points' => 1.0, 'remark' => 'Below Avg', 'display_order' => 10],
            ['grade' => 'F', 'grade_label' => 'Fail', 'minimum_score' => 0, 'maximum_score' => 44.99, 'points' => 0.0, 'remark' => 'Fail', 'display_order' => 11],
        ];
    }

    /* =====================================================================
     | Classifications
     |===================================================================== */

    /**
     * KCPE primary — 4 bands, no distinction/award vocabulary.
     */
    private static function classifications844Primary(): array
    {
        return [
            ['name' => 'Exceeding Expectation', 'minimum_value' => 80, 'maximum_value' => 100, 'display_order' => 1],
            ['name' => 'Meeting Expectation', 'minimum_value' => 65, 'maximum_value' => 79.99, 'display_order' => 2],
            ['name' => 'Approaching Expectation', 'minimum_value' => 50, 'maximum_value' => 64.99, 'display_order' => 3],
            ['name' => 'Below Expectation', 'minimum_value' => 0, 'maximum_value' => 49.99, 'display_order' => 4],
        ];
    }

    /**
     * KCSE secondary — Distinction / Merit / Credit / Pass / Fail.
     */
    private static function classifications844Secondary(): array
    {
        return [
            ['name' => 'Distinction', 'minimum_value' => 80, 'maximum_value' => 100, 'display_order' => 1, 'description' => 'Overall mean grade A'],
            ['name' => 'Merit', 'minimum_value' => 65, 'maximum_value' => 79.99, 'display_order' => 2, 'description' => 'Overall mean grade B+ to A-'],
            ['name' => 'Credit', 'minimum_value' => 50, 'maximum_value' => 64.99, 'display_order' => 3, 'description' => 'Overall mean grade C to B'],
            ['name' => 'Pass', 'minimum_value' => 40, 'maximum_value' => 49.99, 'display_order' => 4, 'description' => 'Overall mean grade C- to D+'],
            ['name' => 'Fail', 'minimum_value' => 0, 'maximum_value' => 39.99, 'display_order' => 5, 'description' => 'Overall mean grade D and below'],
        ];
    }

    /**
     * CBC — 4 conventional performance bands.
     */
    private static function classificationsCbc(): array
    {
        return [
            ['name' => 'Exceeding Expectation', 'minimum_value' => 75, 'maximum_value' => 100, 'display_order' => 1, 'description' => 'EE1–EE2 · Achievement Levels 7–8'],
            ['name' => 'Meeting Expectation', 'minimum_value' => 41, 'maximum_value' => 74.99, 'display_order' => 2, 'description' => 'ME1–ME2 · Achievement Levels 5–6'],
            ['name' => 'Approaching Expectation', 'minimum_value' => 21, 'maximum_value' => 40.99, 'display_order' => 3, 'description' => 'AE1–AE2 · Achievement Levels 3–4'],
            ['name' => 'Below Expectation', 'minimum_value' => 0, 'maximum_value' => 20.99, 'display_order' => 4, 'description' => 'BE1–BE2 · Achievement Levels 1–2'],
        ];
    }

    /**
     * College diploma/certificate — KNEC style, no honours.
     */
    private static function classificationsGpaCollege(): array
    {
        return [
            ['name' => 'Distinction', 'minimum_value' => 3.60, 'maximum_value' => 4.00, 'display_order' => 1, 'description' => 'GPA 3.60 – 4.00'],
            ['name' => 'Credit', 'minimum_value' => 3.00, 'maximum_value' => 3.59, 'display_order' => 2, 'description' => 'GPA 3.00 – 3.59'],
            ['name' => 'Pass', 'minimum_value' => 2.00, 'maximum_value' => 2.99, 'display_order' => 3, 'description' => 'GPA 2.00 – 2.99'],
            ['name' => 'Fail', 'minimum_value' => 0.00, 'maximum_value' => 1.99, 'display_order' => 4, 'description' => 'GPA 0.00 – 1.99'],
        ];
    }

    /**
     * University degree — honours vocabulary applies here.
     */
    private static function classificationsGpaUniversity(): array
    {
        return [
            ['name' => 'First Class Honours', 'minimum_value' => 3.60, 'maximum_value' => 4.00, 'display_order' => 1],
            ['name' => 'Second Class Honours (Upper)', 'minimum_value' => 3.00, 'maximum_value' => 3.59, 'display_order' => 2],
            ['name' => 'Second Class Honours (Lower)', 'minimum_value' => 2.00, 'maximum_value' => 2.99, 'display_order' => 3],
            ['name' => 'Pass', 'minimum_value' => 1.50, 'maximum_value' => 1.99, 'display_order' => 4],
            ['name' => 'Fail', 'minimum_value' => 0.00, 'maximum_value' => 1.49, 'display_order' => 5],
        ];
    }
}