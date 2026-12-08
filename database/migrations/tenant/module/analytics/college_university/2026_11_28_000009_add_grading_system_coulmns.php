<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('programmes', function (Blueprint $table) {
            if (!Schema::hasColumn('programmes', 'grading_system_id')) {
                $table->foreignId('grading_system_id')
                    ->nullable()
                    ->after('department_id')
                    ->constrained('grading_systems')
                    ->restrictOnDelete();

                $table->index('grading_system_id');
            }
        });

        Schema::table('assessment_results', function (Blueprint $table) {
            if (!Schema::hasColumn('assessment_results', 'grading_system_id')) {
                $table->foreignId('grading_system_id')
                    ->nullable()
                    ->after('assessment_id')
                    ->constrained('grading_systems')
                    ->restrictOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('assessment_results', function (Blueprint $table) {
            if (Schema::hasColumn('assessment_results', 'grading_system_id')) {
                $table->dropForeign(['grading_system_id']);
                $table->dropColumn('grading_system_id');
            }
        });

        Schema::table('programmes', function (Blueprint $table) {
            if (Schema::hasColumn('programmes', 'grading_system_id')) {
                $table->dropForeign(['grading_system_id']);
                $table->dropColumn('grading_system_id');
            }
        });
    }
};