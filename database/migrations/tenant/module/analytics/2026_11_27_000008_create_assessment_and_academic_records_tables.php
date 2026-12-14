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
                'gpa'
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
            $table->string('description')->nullable();
            $table->unsignedInteger('display_order')->default(0);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['grading_system_id', 'display_order']);
        });


        /*
        |--------------------------------------------------------------------------
        | 4. Assessment Periods
        |--------------------------------------------------------------------------
        */

        Schema::create('assessment_periods', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->string('name', 180);
            $table->string('code', 60);

            $table->string('period_type', 50)->default('school');
            // national, county, school, mock, supplementary, special, continuous

            $table->date('start_date');
            $table->date('end_date');

            $table->string('status', 30)->default('draft');
            // draft, scheduled, ongoing, completed, published, cancelled

            $table->text('description')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['academic_year_id', 'code'],
                'period_year_code_unique'
            );

            $table->index(['academic_year_id', 'status']);
            $table->index(['academic_period_id', 'status']);
            $table->index(['start_date', 'end_date']);
        });


        /*
        |--------------------------------------------------------------------------
        | 5. Assessments
        |--------------------------------------------------------------------------
        */

        Schema::create('assessments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('assessment_period_id')
                ->constrained('assessment_periods')
                ->restrictOnDelete();

            $table->string('name', 180);
            $table->string('code', 60);

            $table->string('assessment_type', 50);
            // national_exam, school_based_assessment, continuous_assessment,
            // cat, assignment, practical, project, oral, coursework,
            // supplementary, special

            $table->decimal('weight_percentage', 5, 2)->nullable();

            $table->string('paper_number', 20)->nullable();

            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();

            $table->unsignedSmallInteger('duration_minutes')->nullable();

            $table->string('status', 30)->default('draft');
            // draft, scheduled, ongoing, completed, marked, moderated, published

            $table->text('instructions')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['assessment_period_id', 'code'],
                'assessment_period_code_unique'
            );

            $table->index(['assessment_period_id', 'assessment_type']);
            $table->index(['assessment_type', 'status']);
        });

        /*
        |--------------------------------------------------------------------------
        | 6. Assessment Results
        |--------------------------------------------------------------------------
        | One row per student per assessment. subject_id is nullable and
        | should be swapped for course_unit_id if this institution is a
        | university. It is the sole remaining result target.
        */

        Schema::create('assessment_results', function (Blueprint $table) {
            $table->id();

            $table->foreignId('assessment_id')
                ->constrained('assessments')
                ->restrictOnDelete();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            // Raw marks
            $table->decimal('score', 8, 2)->nullable();
            $table->decimal('maximum_score', 8, 2)->nullable();
            $table->decimal('percentage', 5, 2)->nullable();

            // Grading (populated from grading_scales)
            $table->foreignId('grading_scale_id')
                ->nullable()
                ->constrained('grading_scales')
                ->nullOnDelete();

            $table->string('grade', 20)->nullable();
            $table->string('grade_label', 120)->nullable();
            $table->decimal('grade_points', 5, 2)->nullable();

            $table->string('status', 30)->default('pending');
            // pending, marked, absent, exempt, withheld, irregularity,
            // cancelled, published

            $table->text('remarks')->nullable();

            $table->foreignId('entered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('moderated_by')->nullable()->constrained('users')->nullOnDelete();

            $table->timestamp('marked_at')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->timestamp('moderated_at')->nullable();
            $table->timestamp('published_at')->nullable();

            $table->timestamps();

            $table->unique(
                ['assessment_id', 'student_id'],
                'assessment_student_unique'
            );

            $table->index(['assessment_id', 'status']);
            $table->index(['student_id', 'status']);
            $table->index(['status', 'published_at']);
            $table->index('grading_scale_id');
        });

        /*
        |--------------------------------------------------------------------------
        | 7. Academic Records
        |--------------------------------------------------------------------------
        */

        Schema::create('academic_records', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            $table->foreignId('academic_year_id')
                ->nullable()
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('assessment_period_id')
                ->nullable()
                ->constrained('assessment_periods')
                ->nullOnDelete();

            $table->string('record_type', 40);
            // transition_report, result_slip, report_card, transcript,
            // national_result, provisional_result, supplementary_result

            $table->string('document_number', 100)->unique();
            $table->unsignedSmallInteger('version')->default(1);

            $table->decimal('total_marks', 10, 2)->nullable();
            $table->decimal('average_marks', 8, 2)->nullable();
            $table->string('overall_grade', 20)->nullable();
            $table->decimal('gpa', 5, 2)->nullable();
            $table->string('classification', 80)->nullable();
            $table->unsignedSmallInteger('position')->nullable();
            $table->unsignedSmallInteger('class_size')->nullable();

            $table->json('record_data')->nullable();

            $table->string('status', 30)->default('draft');
            // draft, generated, published, revised, void

            $table->timestamp('generated_at')->nullable();
            $table->timestamp('published_at')->nullable();

            $table->foreignId('published_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('voided_at')->nullable();
            $table->text('void_reason')->nullable();

            $table->timestamps();

            $table->index(['student_id', 'record_type']);
            $table->index(['academic_year_id', 'record_type']);
            $table->index(['assessment_period_id', 'record_type']);
            $table->index(['status', 'published_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('academic_records');
        Schema::dropIfExists('assessment_results');
        Schema::dropIfExists('assessments');
        Schema::dropIfExists('assessment_periods');
        Schema::dropIfExists('grading_classifications');
        Schema::dropIfExists('grading_scales');
        Schema::dropIfExists('grading_systems');
    }
};