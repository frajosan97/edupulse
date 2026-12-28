<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Faculties
        |--------------------------------------------------------------------------
        */

        Schema::create('faculties', function (Blueprint $table) {
            $table->id();

            $table->string('name', 180);
            $table->string('code', 60)->unique();

            $table->text('description')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();
        });


        /*
        |--------------------------------------------------------------------------
        | Schools
        |--------------------------------------------------------------------------
        */

        Schema::create('schools', function (Blueprint $table) {
            $table->id();

            $table->foreignId('faculty_id')
                ->constrained('faculties')
                ->restrictOnDelete();

            $table->string('name', 180);
            $table->string('code', 60);

            $table->text('description')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['faculty_id', 'code'],
                'school_faculty_code_unique'
            );
        });


        /*
        |--------------------------------------------------------------------------
        | Departments
        |--------------------------------------------------------------------------
        */

        Schema::create('departments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('faculty_id')
                ->nullable()
                ->constrained('faculties')
                ->nullOnDelete();

            $table->foreignId('school_id')
                ->nullable()
                ->constrained('schools')
                ->nullOnDelete();

            $table->string('name', 180);
            $table->string('code', 60)->unique();

            $table->foreignId('head_of_department_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->text('description')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index('head_of_department_id');
        });


        /*
        |--------------------------------------------------------------------------
        | Programmes
        |--------------------------------------------------------------------------
        | A programme defines a qualification.
        */

        Schema::create('programmes', function (Blueprint $table) {
            $table->id();

            $table->foreignId('department_id')
                ->nullable()
                ->constrained('departments')
                ->nullOnDelete();

            $table->string('name', 180);
            $table->string('code', 60)->unique();

            // Certificate, diploma, bachelor's, master's, doctorate
            $table->string('award_type', 80)->nullable();

            $table->unsignedSmallInteger('duration_value')->nullable();

            // Months, years
            $table->string('duration_unit', 30)->nullable();

            $table->unsignedSmallInteger('total_credit_hours')->nullable();

            $table->text('description')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();
        });


        /*
        |--------------------------------------------------------------------------
        | Courses
        |--------------------------------------------------------------------------
        | Specializations or options within a programme.
        | A programme can have multiple courses.
        */

        Schema::create('courses', function (Blueprint $table) {
            $table->id();

            $table->foreignId('programme_id')
                ->constrained('programmes')
                ->restrictOnDelete();

            $table->string('name', 180);
            $table->string('code', 60);

            $table->text('description')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['programme_id', 'code'],
                'course_programme_code_unique'
            );

            $table->index(['programme_id', 'is_active']);
        });

        /*
        |--------------------------------------------------------------------------
        | Student Programme Enrolments
        |--------------------------------------------------------------------------
        | Registers a student into a programme.
        | course_id stores the student's selected specialization, if any.
        */

        Schema::create('student_programme_enrolments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->cascadeOnDelete();

            $table->foreignId('programme_id')
                ->constrained('programmes')
                ->restrictOnDelete();

            $table->foreignId('course_id')
                ->nullable()
                ->constrained('courses')
                ->restrictOnDelete();

            // Academic year in which the student joined the programme
            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->date('enrolment_date')->nullable();
            $table->date('expected_completion_date')->nullable();
            $table->date('completion_date')->nullable();

            // enrolled, deferred, completed, withdrawn, transferred
            $table->string('status', 30)->default('enrolled');

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->index(
                ['student_id', 'academic_year_id'],
                'student_programme_year_index'
            );

            $table->index(
                ['programme_id', 'status'],
                'student_programme_status_index'
            );

            $table->index('course_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_programme_enrolments');
        Schema::dropIfExists('courses');
        Schema::dropIfExists('programmes');
        Schema::dropIfExists('departments');
        Schema::dropIfExists('schools');
        Schema::dropIfExists('faculties');
    }
};