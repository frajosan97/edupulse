<?php

declare(strict_types=1);

namespace Database\Seeders\Tenant;

use App\Models\Curriculum;
use App\Models\Pathway;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class PathwaySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        if (!Schema::hasTable('pathways')) {
            $this->command?->warn('Skipping PathwaySeeder: table `pathways` does not exist.');
            return;
        }

        if (!Schema::hasTable('curricula')) {
            $this->command?->warn('Skipping PathwaySeeder: table `curricula` does not exist.');
            return;
        }

        $curriculum = Curriculum::where('code', 'CBC')->first();

        if (!$curriculum) {
            $this->command?->warn('Skipping PathwaySeeder: CBC curriculum not found. Run CurriculumSeeder first.');
            return;
        }

        $pathways = [
            [
                'name' => 'Science, Technology, Engineering and Mathematics',
                'code' => 'STEM',
                'description' => 'STEM pathway focuses on science, technology, engineering and mathematics',
                'is_active' => true,
            ],
            [
                'name' => 'Arts and Sports Science',
                'code' => 'ARTS',
                'description' => 'Arts and Sports Science pathway focuses on creative arts and sports',
                'is_active' => true,
            ],
            [
                'name' => 'Social Sciences',
                'code' => 'SOCIAL',
                'description' => 'Social Sciences pathway focuses on humanities and social studies',
                'is_active' => true,
            ],
        ];

        foreach ($pathways as $pathway) {
            Pathway::firstOrCreate(
                [
                    'curriculum_id' => $curriculum->id,
                    'code' => $pathway['code'],
                ],
                $pathway,
            );
        }
    }
}