<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('fee_structures', function (Blueprint $table) {
            $table->foreignId('programme_id')
                ->nullable()
                ->after('academic_period_id')
                ->constrained('programmes')
                ->restrictOnDelete();

            $table->index(['programme_id', 'status']);
        });

        Schema::table('fee_structure_items', function (Blueprint $table) {
            $table->foreignId('course_id')
                ->nullable()
                ->after('fee_category_id')
                ->constrained('courses')
                ->restrictOnDelete();

            $table->foreignId('unit_id')
                ->nullable()
                ->after('course_id')
                ->constrained('units')
                ->restrictOnDelete();

            $table->index(['course_id', 'unit_id']);
        });
    }

    public function down(): void
    {
        Schema::table('fee_structure_items', function (Blueprint $table) {
            $table->dropIndex(['course_id', 'unit_id']);
            $table->dropConstrainedForeignId('unit_id');
            $table->dropConstrainedForeignId('course_id');
        });

        Schema::table('fee_structures', function (Blueprint $table) {
            $table->dropIndex(['programme_id', 'status']);
            $table->dropConstrainedForeignId('programme_id');
        });
    }
};