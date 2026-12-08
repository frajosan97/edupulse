<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Students
        |--------------------------------------------------------------------------
        | Student-specific information.
        | Personal account details are stored in users.
        | Curriculum placement is stored in enrolment tables.
        */

        Schema::create('students', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->unique()
                ->constrained('users')
                ->cascadeOnDelete();

            // Institution admission details
            $table->string('admission_number', 50)->unique();
            $table->date('admission_date')->nullable();
            $table->date('leaving_date')->nullable();

            // Kenyan and general identification details
            $table->date('date_of_birth')->nullable();
            $table->string('birth_certificate_entry_number', 50)
                ->nullable()
                ->unique();

            $table->string('citizenship', 30)->nullable();
            $table->string('nationality', 100)->nullable();

            // Special educational needs
            $table->string('disability_status', 30)->default('none');
            $table->text('special_needs_details')->nullable();

            // Residence
            $table->text('residential_address')->nullable();

            // Student's institutional status
            $table->string('student_status', 30)->default('active');

            $table->text('notes')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index('student_status');
            $table->index('admission_date');
        });


        /*
        |--------------------------------------------------------------------------
        | Student Identifiers
        |--------------------------------------------------------------------------
        | Stores education-related identifiers from different authorities.
        |
        | Examples:
        | - KEMIS UPI
        | - Legacy NEMIS UPI
        | - KNEC assessment number
        | - KNEC index number
        | - TVET-MIS registration number
        | - KUCCPS application number
        */

        Schema::create('student_identifiers', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->cascadeOnDelete();

            $table->string('issuing_authority', 50);
            $table->string('identifier_type', 50);
            $table->string('identifier_value', 100);

            // Education level to which the identifier applies
            $table->string('education_level', 30)->nullable();

            // Examples: Grade 3, Grade 6, Grade 9, KCSE
            $table->string('assessment_stage', 50)->nullable();

            $table->date('issued_at')->nullable();

            $table->boolean('is_verified')->default(false);
            $table->timestamp('verified_at')->nullable();

            // Optional additional data received from the issuing authority
            $table->json('metadata')->nullable();

            $table->timestamps();

            // An external identifier must not belong to two students
            // within the same tenant database.
            $table->unique(
                [
                    'issuing_authority',
                    'identifier_type',
                    'identifier_value',
                ],
                'student_identifier_unique'
            );

            $table->index(
                ['student_id', 'identifier_type'],
                'student_identifier_type_index'
            );

            $table->index(
                ['student_id', 'education_level'],
                'student_identifier_level_index'
            );

            $table->index(
                ['issuing_authority', 'identifier_type'],
                'student_identifier_authority_index'
            );
        });


        /*
        |--------------------------------------------------------------------------
        | Guardians
        |--------------------------------------------------------------------------
        | Guardian account details are stored in users.
        | This table stores guardian-specific information only.
        */

        Schema::create('guardians', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->unique()
                ->constrained('users')
                ->cascadeOnDelete();

            // Identification
            $table->string('national_id', 30)->nullable()->unique();
            $table->string('passport_number', 50)->nullable()->unique();

            // Additional contact information
            $table->string('alternative_phone', 30)->nullable();

            // Employment information
            $table->string('occupation', 100)->nullable();
            $table->string('employer', 150)->nullable();

            // Residence
            $table->text('residential_address')->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();
            $table->softDeletes();
        });


        /*
        |--------------------------------------------------------------------------
        | Student Guardian
        |--------------------------------------------------------------------------
        | Connects students to their guardians.
        | A student can have multiple guardians, and a guardian can
        | be connected to multiple students.
        */

        Schema::create('student_guardian', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->cascadeOnDelete();

            $table->foreignId('guardian_id')
                ->constrained('guardians')
                ->cascadeOnDelete();

            // Examples: father, mother, brother, sister, uncle,
            // aunt, grandparent, legal_guardian.
            $table->string('relationship', 50);

            $table->boolean('is_primary')->default(false);
            $table->boolean('is_emergency_contact')->default(false);
            $table->boolean('can_pickup_student')->default(false);

            $table->boolean('receives_academic_notifications')->default(true);
            $table->boolean('receives_financial_notifications')->default(true);

            $table->timestamps();

            $table->unique(
                ['student_id', 'guardian_id'],
                'student_guardian_unique'
            );

            $table->index(['student_id', 'is_primary']);
            $table->index(['guardian_id']);
        });


        /*
        |--------------------------------------------------------------------------
        | Teachers
        |--------------------------------------------------------------------------
        | Teacher-specific employment and professional information.
        | Personal account details are stored in users.
        */

        Schema::create('teachers', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->unique()
                ->constrained('users')
                ->cascadeOnDelete();

            // Institutional identification
            $table->string('employee_number', 50)->unique();

            // Kenyan professional identification
            $table->string('tsc_number', 50)->nullable()->unique();
            $table->string('national_id', 30)->nullable()->unique();

            // Professional information
            $table->string('highest_qualification', 150)->nullable();
            $table->string('specialization', 150)->nullable();
            $table->text('professional_bio')->nullable();

            // Employment information
            // Examples: permanent, contract, part_time, temporary.
            $table->string('employment_type', 30)->nullable();

            $table->date('employment_date')->nullable();
            $table->date('termination_date')->nullable();

            // Examples: active, on_leave, suspended, terminated.
            $table->string('employment_status', 30)->default('active');

            // Residence
            $table->text('residential_address')->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index('employment_status');
            $table->index('employment_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('teachers');
        Schema::dropIfExists('student_guardian');
        Schema::dropIfExists('guardians');
        Schema::dropIfExists('student_identifiers');
        Schema::dropIfExists('students');
    }
};