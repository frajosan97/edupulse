<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('subjects', function (Blueprint $table) {
            $table->foreignId('pathway_id')
                ->nullable()
                ->after('curriculum_id')
                ->constrained('pathways')
                ->nullOnDelete();

            $table->index('pathway_id');
            $table->index(['curriculum_id', 'pathway_id']);
        });

        Schema::table('student_class_enrolments', function (Blueprint $table) {
            $table->foreignId('pathway_id')
                ->nullable()
                ->after('class_stream_id')
                ->constrained('pathways')
                ->nullOnDelete();

            $table->index('pathway_id', 'student_class_pathway_index');
        });
    }

    public function down(): void
    {
        Schema::table('student_class_enrolments', function (Blueprint $table) {
            $table->dropIndex('student_class_pathway_index');
            $table->dropConstrainedForeignId('pathway_id');
        });

        Schema::table('subjects', function (Blueprint $table) {
            $table->dropIndex(['curriculum_id', 'pathway_id']);
            $table->dropIndex(['pathway_id']);
            $table->dropConstrainedForeignId('pathway_id');
        });
    }
};