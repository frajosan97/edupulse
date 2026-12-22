<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | 1. Grading Systems
        |--------------------------------------------------------------------------
        */

        Schema::create('grading_systems', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('code', 50)->unique();

            $table->enum('type', [
                '844',
                'cbc',
                'gpa',
            ])->default('844');

            $table->text('description')->nullable();

            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['is_active', 'is_default']);
            $table->index('type');
            $table->index(['type', 'is_default']);
        });

        /*
        |--------------------------------------------------------------------------
        | 2. Grading Scales
        |--------------------------------------------------------------------------
        */

        Schema::create('grading_scales', function (Blueprint $table) {
            $table->id();

            $table->foreignId('grading_system_id')
                ->constrained('grading_systems')
                ->cascadeOnDelete();

            $table->string('grade', 30);
            $table->string('grade_label', 120)->nullable();

            $table->decimal('minimum_score', 5, 2);
            $table->decimal('maximum_score', 5, 2);
            $table->decimal('points', 5, 2)->nullable();

            $table->text('description')->nullable();
            $table->text('remark')->nullable();
            $table->text('swahili_remark')->nullable();

            $table->unsignedInteger('display_order')->default(0);

            $table->timestamps();
            $table->softDeletes();

            $table->unique(['grading_system_id', 'grade']);
            $table->index(['grading_system_id', 'display_order']);

            $table->index(
                ['grading_system_id', 'minimum_score', 'maximum_score'],
                'grading_scales_score_lookup_index'
            );
        });

        /*
        |--------------------------------------------------------------------------
        | 3. Grading Classifications
        |--------------------------------------------------------------------------
        */

        Schema::create('grading_classifications', function (Blueprint $table) {
            $table->id();

            $table->foreignId('grading_system_id')
                ->constrained('grading_systems')
                ->cascadeOnDelete();

            $table->string('name', 100);
            $table->decimal('minimum_value', 7, 3);
            $table->decimal('maximum_value', 7, 3);
            $table->text('description')->nullable();
            $table->unsignedInteger('display_order')->default(0);

            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['grading_system_id', 'name'],
                'grading_class_unique'
            );

            $table->index(['grading_system_id', 'display_order']);
        });

        /*
        |--------------------------------------------------------------------------
        | 4. Exams
        |--------------------------------------------------------------------------
        */

        Schema::create('exams', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->nullOnDelete();

            $table->foreignId('grading_system_id')
                ->nullable()
                ->constrained('grading_systems')
                ->nullOnDelete();

            $table->string('name', 180);
            $table->string('code', 60);

            $table->string('exam_type', 50)->default('school');

            $table->decimal('weight_percentage', 5, 2)->nullable();
            $table->string('paper_number', 20)->nullable();

            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();
            $table->unsignedSmallInteger('duration_minutes')->nullable();

            $table->string('status', 30)->default('draft');

            $table->text('instructions')->nullable();

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('published_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('published_at')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['academic_year_id', 'code']);
            $table->index(['academic_year_id', 'status']);
            $table->index(['academic_period_id', 'status']);
            $table->index(['exam_type', 'status']);
            $table->index(['start_date', 'end_date']);
        });

        /*
        |--------------------------------------------------------------------------
        | 5. Exam Scopes
        |--------------------------------------------------------------------------
        */

        Schema::create('exam_scopes', function (Blueprint $table) {
            $table->id();

            $table->foreignId('exam_id')
                ->constrained('exams')
                ->cascadeOnDelete();

            $table->string('scope_type', 40);
            $table->unsignedBigInteger('scope_id');

            $table->timestamps();

            $table->unique(
                ['exam_id', 'scope_type', 'scope_id'],
                'exam_scope_unique'
            );

            $table->index(['scope_type', 'scope_id']);
        });

        /*
        |--------------------------------------------------------------------------
        | 6. Exam Marks
        |--------------------------------------------------------------------------
        |
        | One row per (exam, student). Holds the student's overall mark
        | for the exam: totals, percentage, grade, position, status.
        |
        */

        Schema::create('exam_marks', function (Blueprint $table) {
            $table->id();

            $table->foreignId('exam_id')
                ->constrained('exams')
                ->cascadeOnDelete();

            $table->foreignId('student_id')
                ->constrained('students')
                ->cascadeOnDelete();

            $table->decimal('total_score', 10, 2)->nullable();
            $table->decimal('maximum_score', 10, 2)->nullable();
            $table->decimal('percentage', 5, 2)->nullable();

            $table->foreignId('grading_scale_id')
                ->nullable()
                ->constrained('grading_scales')
                ->nullOnDelete();

            $table->string('grade', 20)->nullable();
            $table->string('grade_label', 120)->nullable();
            $table->decimal('grade_points', 5, 2)->nullable();

            $table->string('classification', 80)->nullable();

            $table->unsignedInteger('position')->nullable();
            $table->unsignedInteger('class_size')->nullable();

            $table->string('status', 30)->default('draft');

            $table->text('remarks')->nullable();

            $table->foreignId('entered_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('verified_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('entered_at')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamp('published_at')->nullable();

            $table->timestamps();

            $table->unique(['exam_id', 'student_id'], 'exam_student_unique');
            $table->index(['exam_id', 'status']);
            $table->index(['student_id', 'status']);
            $table->index(['status', 'published_at']);
        });

        /*
        |--------------------------------------------------------------------------
        | 7. Exam Mark Items
        |--------------------------------------------------------------------------
        |
        | One row per (exam_mark, markable). `markable` is either a subject
        | (primary/secondary) or a unit (college/university).
        |
        | `score` / `maximum_score` / `percentage` / `grade` on this row are
        | the STUDENT'S TOTAL for that markable:
        |   - if the item has components → sum of its active components
        |   - if the item has no components → its own score (single-paper)
        |
        | `component` column is legacy and unused — always ''. The unique
        | key (exam_mark_id, markable_type, markable_id, component) still
        | works because '' is constant, effectively enforcing ONE row per
        | (exam_mark, markable).
        |
        */

        Schema::create('exam_mark_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('exam_mark_id')
                ->constrained('exam_marks')
                ->cascadeOnDelete();

            $table->string('markable_type', 30);
            $table->unsignedBigInteger('markable_id');

            // Legacy — unused. Kept so the unique key below still works
            // without an ALTER TABLE. Always '' for new rows.
            $table->string('component', 64)->default('');

            $table->decimal('score', 8, 2)->nullable();
            $table->decimal('maximum_score', 8, 2)->nullable();
            $table->decimal('percentage', 5, 2)->nullable();

            $table->foreignId('grading_scale_id')
                ->nullable()
                ->constrained('grading_scales')
                ->nullOnDelete();

            $table->string('grade', 20)->nullable();
            $table->string('grade_label', 120)->nullable();
            $table->decimal('grade_points', 5, 2)->nullable();

            $table->string('status', 30)->default('pending');

            $table->text('remarks')->nullable();

            $table->timestamps();

            // One row per (exam_mark, markable) — component is always ''
            // so the tuple effectively enforces markable uniqueness.
            $table->unique(
                ['exam_mark_id', 'markable_type', 'markable_id', 'component'],
                'exam_mark_item_unique'
            );

            $table->index(
                ['markable_type', 'markable_id', 'component'],
                'emi_markable_component_idx'
            );
            $table->index(
                ['exam_mark_id', 'component'],
                'emi_mark_component_idx'
            );
            $table->index(['exam_mark_id', 'status']);
        });

        /*
        |--------------------------------------------------------------------------
        | 8. Exam Mark Item Components
        |--------------------------------------------------------------------------
        |
        | One row per (exam_mark_item, component). These ARE the per-paper
        | score rows — CAT 1, CAT 2, PP1, PP2, End Term, etc.
        |
        | Each row holds the student's score for that paper, its out-of,
        | the derived percentage + grade, and per-paper remarks.
        |
        | Summed up, these give the parent exam_mark_item's total_score /
        | maximum_score. When an item has NO component rows, its own
        | `score` is used directly (single-paper markable).
        |
        */

        Schema::create('exam_mark_item_components', function (Blueprint $table) {
            $table->id();

            $table->foreignId('exam_mark_item_id')
                ->constrained('exam_mark_items')
                ->cascadeOnDelete();

            // Component key — 'cat1', 'cat2', 'pp1', 'endterm', 'score', …
            $table->string('component', 64);

            // Display name — 'CAT 1', 'End Term', etc.
            $table->string('name', 120)->nullable();

            // Scoring.
            $table->decimal('score', 8, 2)->nullable();
            $table->decimal('maximum_score', 8, 2)->default(100);
            $table->decimal('percentage', 5, 2)->nullable();

            // Grade (derived from percentage via the grading system).
            $table->foreignId('grading_scale_id')
                ->nullable()
                ->constrained('grading_scales')
                ->nullOnDelete();

            $table->string('grade', 20)->nullable();
            $table->string('grade_label', 120)->nullable();
            $table->decimal('grade_points', 5, 2)->nullable();

            $table->string('status', 30)->default('pending');

            $table->text('remarks')->nullable();

            // Grid column order (lower = earlier).
            $table->unsignedInteger('display_order')->default(0);

            // Soft-disable without losing history.
            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->unique(
                ['exam_mark_item_id', 'component'],
                'exam_mark_item_component_unique'
            );

            $table->index(
                ['exam_mark_item_id', 'display_order'],
                'emic_item_order_idx'
            );

            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exam_mark_item_components');
        Schema::dropIfExists('exam_mark_items');
        Schema::dropIfExists('exam_marks');
        Schema::dropIfExists('exam_scopes');
        Schema::dropIfExists('exams');
        Schema::dropIfExists('grading_classifications');
        Schema::dropIfExists('grading_scales');
        Schema::dropIfExists('grading_systems');
    }
};