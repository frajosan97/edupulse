<?php

declare(strict_types=1);

namespace Database\Seeders\Tenant;

use App\Models\Curriculum;
use App\Models\Pathway;
use App\Models\Subject;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class SubjectSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['subjects', 'curricula', 'pathways'] as $table) {
            if (!Schema::hasTable($table)) {
                $this->command?->warn("Skipping SubjectSeeder: table `{$table}` does not exist.");
                return;
            }
        }

        $curriculumIdByCode = Curriculum::query()->pluck('id', 'code')->all();

        if (empty($curriculumIdByCode)) {
            $this->command?->warn('Skipping SubjectSeeder: no curricula found. Run CurriculumSeeder first.');
            return;
        }

        // Legacy id maps — kept so existing data fixtures line up.
        $curriculumMap = [
            1 => '844',
            2 => 'CBC',
        ];

        $pathwayMap = [
            1 => 'STEM',
            2 => 'ARTS',
            3 => 'SOCIAL',
        ];

        // Pathway lookup keyed by (curriculum_id, code) so we only bind
        // a pathway to its own curriculum.
        $pathwayIdByKey = Pathway::query()
            ->get(['id', 'code', 'curriculum_id'])
            ->keyBy(fn($p) => $p->curriculum_id . ':' . $p->code)
            ->all();

        $resolveCurriculum = function (?int $legacyId) use ($curriculumMap, $curriculumIdByCode): ?int {
            if (!$legacyId) {
                return null; // null = applies to ALL curricula
            }

            $code = $curriculumMap[$legacyId] ?? null;

            return $code ? ($curriculumIdByCode[$code] ?? null) : null;
        };

        $resolvePathway = function (?int $legacyId, ?int $curriculumId) use ($pathwayMap, $pathwayIdByKey): ?int {
            if (!$legacyId) {
                return null; // null = applies to ALL pathways (or no pathway)
            }

            $code = $pathwayMap[$legacyId] ?? null;

            if (!$code) {
                return null;
            }

            // If curriculum is null (global subject), look up the pathway
            // under whichever curriculum actually owns that pathway code.
            if ($curriculumId !== null) {
                return $pathwayIdByKey[$curriculumId . ':' . $code]->id ?? null;
            }

            foreach ($pathwayIdByKey as $key => $pathway) {
                if (str_ends_with($key, ':' . $code)) {
                    return $pathway->id;
                }
            }

            return null;
        };

        // [name, code, short_name, legacy_curriculum_id, legacy_pathway_id, type, is_active]
        //
        //   legacy_curriculum_id = null  → curriculum_id = null (applies to ALL curricula)
        //   legacy_pathway_id    = null  → pathway_id    = null (applies to ALL pathways)
        $rows = [
            ['Mathematics', '121', 'Math', 1, null, 'core', true],
            ['English', '101', 'Eng', null, null, 'core', true],
            ['Kiswahili/KSL', '102', 'Kisw', null, null, 'core', true],
            ['Biology', '231', 'Bio', null, 1, 'elective', true],
            ['Physics', '232', 'Phy', null, 1, 'elective', true],
            ['Chemistry', '233', 'Chem', null, 1, 'elective', true],
            ['History and Government', '311', 'Hist', 1, null, 'elective', true],
            ['Geography', '312', 'Geo', null, null, 'elective', true],
            ['Christian Religious Education', '313', 'CRE', null, 3, 'elective', true],
            ['Agriculture', '443', 'Agri', null, 1, 'elective', true],
            ['Business Studies', '565', 'BS', null, 3, 'elective', true],
            ['Computer Studies', '451', 'Comp', 1, null, 'elective', true],
            ['History and Citizenship', '311-2', 'HC', 2, null, 'elective', true],
            ['Community Service Learning', '105', 'CSL', 2, null, 'core', true],
            ['Core Mathematics', '121-2', 'CM', 2, null, 'elective', true],
            ['Essential Mathematics', '121-3', 'EM', 2, null, 'elective', true],
            ['Literature in English', '101-2', 'LE', 2, 3, 'elective', true],
            ['Fasihi ya Kiswahili', '102-2', 'FK', 2, 3, 'elective', true],
            ['General Science', '237', 'GS', 2, 1, 'elective', false],
            ['Computer Science', '551', 'CS', 2, 1, 'elective', false],
            ['Home Science', '441', 'HS', 2, 1, 'elective', false],
            ['Aviation', '450', 'Av', 2, 1, 'elective', false],
            ['Building Construction', '446', 'BC', 2, 1, 'elective', false],
            ['Sports and Recreation', '106', 'SR', 2, 2, 'elective', true],
            ['Music and Dance', '511', 'MD', 2, 2, 'elective', true],
            ['Theatre and Film', '107', 'TF', 2, 2, 'elective', true],
            ['Fine Arts', '442', 'FA', 2, 2, 'elective', true],
            ['Indigenous Languages', '108', 'IL', 2, 3, 'elective', false],
            ['Sign Language', '504', 'SL', 2, 3, 'elective', false],
            ['Arabic', '503', 'AR', 2, 3, 'elective', false],
            ['German', '502', 'GER', 2, 3, 'elective', false],
        ];

        $defaults = [
            'has_theory' => true,
            'has_practical' => false,
            'theory_hours' => 0,
            'practical_hours' => 0,
            'passing_score' => 40,
            'max_score' => 100,
            'theory_weightage' => 100,
            'practical_weightage' => 0,
        ];

        $skipped = [];

        DB::transaction(function () use ($rows, $defaults, $resolveCurriculum, $resolvePathway, &$skipped): void {
            foreach ($rows as [$name, $code, $short, $legacyCurriculum, $legacyPathway, $type, $active]) {
                $curriculumId = $resolveCurriculum($legacyCurriculum);
                $pathwayId = $resolvePathway($legacyPathway, $curriculumId);

                $attributes = [
                    'name' => $name,
                    'short_name' => $short,
                    'curriculum_id' => $curriculumId,
                    'pathway_id' => $pathwayId,
                    'type' => $type,
                    'is_active' => $active,
                ];

                $subject = Subject::withTrashed()->updateOrCreate(
                    ['code' => $code],
                    array_merge($defaults, $attributes)
                );

                if ($subject->trashed()) {
                    $subject->restore();
                }
            }
        });

        if (!empty($skipped)) {
            $this->command?->warn(
                'SubjectSeeder skipped ' . count($skipped) . " row(s):\n  - " . implode("\n  - ", $skipped)
            );
        }
    }
}