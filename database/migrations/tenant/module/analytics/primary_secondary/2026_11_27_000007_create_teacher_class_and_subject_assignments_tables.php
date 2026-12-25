<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Departments
        |--------------------------------------------------------------------------
        */

        Schema::create('departments', function (Blueprint $table) {
            $table->id();

            $table->string('name', 180);
            $table->string('code', 60)->unique();

            $table->text('description')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();

            $table->foreignId('head_of_department_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index('head_of_department_id');
        });

        /*
        |--------------------------------------------------------------------------
        | Subjects
        |--------------------------------------------------------------------------
        */

        Schema::create('subjects', function (Blueprint $table) {
            $table->id();

            // School-level (primary/secondary) departments own subjects.
            $table->foreignId('department_id')
                ->nullable()
                ->constrained('departments')
                ->nullOnDelete();

            $table->string('name');
            $table->string('code')->unique();
            $table->string('short_name')->nullable();
            $table->text('description')->nullable();
            $table->foreignId('curriculum_id')->nullable()->constrained('curricula')->onDelete('set null');
            $table->foreignId('grading_system_id')->nullable()->constrained('grading_systems')->onDelete('set null');
            $table->enum('type', [
                'core',
                'elective',
                'optional',
                'extracurricular'
            ])->default('core');
            $table->boolean('has_theory')->default(true);
            $table->boolean('has_practical')->default(false);
            $table->integer('theory_hours')->nullable();
            $table->integer('practical_hours')->nullable();
            $table->decimal('passing_score', 5, 2)->nullable();
            $table->decimal('max_score', 5, 2)->default(100);
            $table->decimal('theory_weightage', 5, 2)->nullable();
            $table->decimal('practical_weightage', 5, 2)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index('department_id');
            $table->index('name');
            $table->index('curriculum_id');
            $table->index('type');
            $table->index(['is_active', 'type']);
            $table->index(['curriculum_id', 'type']);
        });

        /*
        |--------------------------------------------------------------------------
        | Teacher Class Assignments
        |--------------------------------------------------------------------------
        */

        Schema::create('teacher_class_assignments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('teacher_id')
                ->constrained('teachers')
                ->restrictOnDelete();

            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->foreignId('class_id')
                ->constrained('classes')
                ->restrictOnDelete();

            $table->foreignId('class_stream_id')
                ->nullable()
                ->constrained('class_streams')
                ->restrictOnDelete();

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->index(
                ['academic_year_id', 'academic_period_id', 'class_id'],
                'teacher_class_assignments_period_class_index'
            );

            $table->index(
                ['teacher_id', 'academic_year_id', 'academic_period_id'],
                'teacher_class_assignments_teacher_index'
            );
        });

        /*
        |--------------------------------------------------------------------------
        | Teacher Subject Assignments
        |--------------------------------------------------------------------------
        */

        Schema::create('teacher_subject_assignments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('teacher_id')
                ->constrained('teachers')
                ->restrictOnDelete();

            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->foreignId('class_id')
                ->constrained('classes')
                ->restrictOnDelete();

            $table->foreignId('class_stream_id')
                ->nullable()
                ->constrained('class_streams')
                ->restrictOnDelete();

            $table->foreignId('subject_id')
                ->constrained('subjects')
                ->restrictOnDelete();

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->index(
                ['teacher_id', 'academic_year_id', 'academic_period_id'],
                'teacher_subject_assignments_teacher_index'
            );

            $table->index(
                ['academic_year_id', 'academic_period_id', 'class_id'],
                'teacher_subject_assignments_period_class_index'
            );

            $table->index(
                ['subject_id', 'academic_year_id', 'academic_period_id'],
                'teacher_subject_assignments_subject_index'
            );
        });

        /*
        |--------------------------------------------------------------------------
        | Student Subjects
        |--------------------------------------------------------------------------
        */

        Schema::create('student_subjects', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_class_enrolment_id')
                ->constrained('student_class_enrolments')
                ->cascadeOnDelete();

            $table->foreignId('subject_id')
                ->constrained('subjects')
                ->restrictOnDelete();

            // active, dropped, completed
            $table->string('status', 30)->default('active');

            $table->date('selected_at')->nullable();

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->unique(
                ['student_class_enrolment_id', 'subject_id'],
                'student_subject_enrolment_unique'
            );

            $table->index(
                ['subject_id', 'status'],
                'student_subject_status_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_subjects');
        Schema::dropIfExists('teacher_subject_assignments');
        Schema::dropIfExists('teacher_class_assignments');
        Schema::dropIfExists('subjects');
        Schema::dropIfExists('departments');
    }
};