<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Curricula
        |--------------------------------------------------------------------------
        | Examples: CBC, 8-4-4.
        */

        Schema::create('curricula', function (Blueprint $table) {
            $table->id();

            $table->string('name', 150);
            $table->string('code', 50)->unique();

            $table->text('description')->nullable();

            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);

            $table->timestamps();
        });


        /*
        |--------------------------------------------------------------------------
        | Classes
        |--------------------------------------------------------------------------
        | Examples: Grade 1, Grade 2, Grade 9, Form 1, Form 2.
        | Each class belongs to a curriculum.
        */

        Schema::create('classes', function (Blueprint $table) {
            $table->id();

            $table->foreignId('curriculum_id')
                ->constrained('curricula')
                ->restrictOnDelete();

            $table->string('name', 100);
            $table->string('code', 50);

            // Order of progression: Grade 1 = 1, Grade 2 = 2, etc.
            $table->unsignedSmallInteger('level_order')->default(1);

            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->unique(
                ['curriculum_id', 'code'],
                'class_curriculum_code_unique'
            );

            $table->index(['curriculum_id', 'level_order']);
        });


        /*
        |--------------------------------------------------------------------------
        | Streams
        |--------------------------------------------------------------------------
        | Reusable stream labels.
        | Examples: East, West, North, Boys, Girls, Blue.
        */

        Schema::create('streams', function (Blueprint $table) {
            $table->id();

            $table->string('name', 100);
            $table->string('code', 50)->unique();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
        });


        /*
        |--------------------------------------------------------------------------
        | Class Streams
        |--------------------------------------------------------------------------
        | Connects a class to its available streams.
        | A stream can be reused across different classes.
        */

        Schema::create('class_streams', function (Blueprint $table) {
            $table->id();

            $table->foreignId('class_id')
                ->constrained('classes')
                ->restrictOnDelete();

            $table->foreignId('stream_id')
                ->constrained('streams')
                ->restrictOnDelete();

            $table->unsignedInteger('capacity')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->unique(
                ['class_id', 'stream_id'],
                'class_stream_unique'
            );

            $table->index(['class_id', 'is_active']);
            $table->index(['stream_id', 'is_active']);
        });


        /*
        |--------------------------------------------------------------------------
        | Student Class Enrolments
        |--------------------------------------------------------------------------
        | Records the class and optional stream a student belongs to
        | during a particular academic year.
        |
        | A new record is created when a student progresses to another
        | class in the following academic year.
        */

        Schema::create('student_class_enrolments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('class_id')
                ->constrained('classes')
                ->restrictOnDelete();

            $table->foreignId('class_stream_id')
                ->nullable()
                ->constrained('class_streams')
                ->nullOnDelete();

            $table->date('enrolment_date')->nullable();
            $table->date('completion_date')->nullable();

            // enrolled, repeated, completed, transferred, withdrawn
            $table->string('status', 30)->default('enrolled');

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->index(
                ['student_id', 'academic_year_id'],
                'student_class_year_index'
            );

            $table->index(
                ['class_id', 'academic_year_id'],
                'student_class_year_class_index'
            );

            $table->index(
                ['class_stream_id', 'status'],
                'student_class_stream_status_index'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_class_enrolments');
        Schema::dropIfExists('class_streams');
        Schema::dropIfExists('streams');
        Schema::dropIfExists('classes');
        Schema::dropIfExists('curricula');
    }
};