<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Units
        |--------------------------------------------------------------------------
        | Units can belong directly to a programme or to a course.
        */

        Schema::create('units', function (Blueprint $table) {
            $table->id();

            $table->foreignId('programme_id')
                ->constrained('programmes')
                ->restrictOnDelete();

            $table->foreignId('course_id')
                ->nullable()
                ->constrained('courses')
                ->restrictOnDelete();

            $table->foreignId('grading_system_id')
                ->nullable()
                ->constrained('grading_systems')
                ->restrictOnDelete();

            $table->string('name', 180);
            $table->string('code', 60);

            $table->unsignedSmallInteger('credit_hours')->nullable();
            $table->unsignedSmallInteger('contact_hours')->nullable();

            $table->text('description')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['programme_id', 'code'],
                'unit_programme_code_unique'
            );

            $table->index(['course_id', 'is_active']);
        });

        /*
        |--------------------------------------------------------------------------
        | Student Unit Registrations
        |--------------------------------------------------------------------------
        | This is where students register individual units every
        | semester, trimester or other academic period.
        */

        Schema::create('student_units', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_programme_enrolment_id')
                ->constrained('student_programme_enrolments')
                ->cascadeOnDelete();

            $table->foreignId('unit_id')
                ->constrained('units')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->constrained('academic_periods')
                ->restrictOnDelete();

            // Supports repeating a unit after failure or withdrawal
            $table->unsignedTinyInteger('attempt_number')->default(1);

            // registered, dropped, completed, failed, deferred
            $table->string('status', 30)->default('registered');

            $table->date('registered_at')->nullable();
            $table->date('dropped_at')->nullable();

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->unique(
                [
                    'student_programme_enrolment_id',
                    'unit_id',
                    'academic_period_id',
                    'attempt_number',
                ],
                'student_unit_registration_unique'
            );

            $table->index(
                ['academic_period_id', 'status'],
                'student_unit_period_status_index'
            );

            $table->index('unit_id');
        });

        /*
        |--------------------------------------------------------------------------
        | Lecturer Unit Assignments
        |--------------------------------------------------------------------------
        | Assigns lecturers to teach units in an academic period.
        */

        Schema::create('lecturer_unit_assignments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('teacher_id')
                ->constrained('teachers')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->foreignId('unit_id')
                ->constrained('units')
                ->restrictOnDelete();

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->unique(
                ['teacher_id', 'academic_period_id', 'unit_id'],
                'lecturer_unit_period_unique'
            );

            $table->index(
                ['teacher_id', 'academic_period_id'],
                'lecturer_unit_teacher_period_index'
            );

            $table->index('unit_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lecturer_unit_assignments');
        Schema::dropIfExists('student_units');
        Schema::dropIfExists('units');
    }
};
