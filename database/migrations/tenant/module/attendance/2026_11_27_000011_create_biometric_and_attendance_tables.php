<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Biometric Devices
        |--------------------------------------------------------------------------
        | Fingerprint scanners, facial recognition devices and RFID terminals.
        |
        | device_type:
        | fingerprint, facial, rfid, multi_biometric
        */

        Schema::create('biometric_devices', function (Blueprint $table) {
            $table->id();

            $table->string('name', 150);
            $table->string('device_code', 100)->unique();

            $table->string('manufacturer', 100)->nullable();
            $table->string('model', 100)->nullable();
            $table->string('serial_number', 150)->nullable();

            $table->string('device_type', 40);

            $table->string('ip_address', 45)->nullable();
            $table->unsignedSmallInteger('port')->nullable();

            $table->string('location', 180)->nullable();

            // online, offline, inactive, error
            $table->string('status', 30)->default('inactive');

            $table->timestamp('last_seen_at')->nullable();
            $table->timestamp('last_synced_at')->nullable();

            $table->json('configuration')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['device_type', 'is_active']);
            $table->index('status');
        });


        /*
        |--------------------------------------------------------------------------
        | Biometric Credentials
        |--------------------------------------------------------------------------
        | Connects a user to their identity on a biometric device.
        |
        | One user can have different device identifiers on different devices.
        | Do not store raw fingerprint or facial biometric templates here.
        |
        | credential_type:
        | fingerprint, facial, rfid, pin
        */

        Schema::create('biometric_credentials', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->foreignId('biometric_device_id')
                ->constrained('biometric_devices')
                ->cascadeOnDelete();

            $table->string('credential_type', 30);

            // Identifier assigned to the user by the biometric device.
            $table->string('device_user_id', 150);

            $table->string('credential_reference', 180)->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamp('enrolled_at')->nullable();
            $table->timestamp('last_used_at')->nullable();

            $table->timestamps();

            $table->unique(
                ['biometric_device_id', 'device_user_id'],
                'biometric_device_user_unique'
            );

            $table->index(['user_id', 'credential_type']);
            $table->index(['user_id', 'is_active']);
        });


        /*
        |--------------------------------------------------------------------------
        | Attendance Sessions
        |--------------------------------------------------------------------------
        | Represents an attendance occurrence.
        |
        | Institution-specific targeting is added by the per-group migrations:
        |   - primary_secondary: class_id, class_stream_id
        |   - college_university: programme_course_id, unit_id
        |
        | Staff sessions need no class or academic programme in either group.
        |
        | session_type:
        | student, staff, lesson, event
        */

        Schema::create('attendance_sessions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_year_id')
                ->nullable()
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->string('name', 180);

            $table->string('session_type', 30);
            // student, staff, lesson, event

            $table->date('attendance_date');

            $table->dateTime('scheduled_start_at')->nullable();
            $table->dateTime('scheduled_end_at')->nullable();

            $table->unsignedSmallInteger('grace_minutes')->default(0);

            $table->dateTime('check_in_deadline')->nullable();

            // scheduled, ongoing, completed, cancelled
            $table->string('status', 30)->default('scheduled');

            $table->text('description')->nullable();

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->index(['attendance_date', 'session_type']);
            $table->index(['academic_year_id', 'academic_period_id']);
            $table->index('status');
        });


        /*
        |--------------------------------------------------------------------------
        | Attendance Records
        |--------------------------------------------------------------------------
        | Processed attendance for individual users.
        |
        | Each user has one attendance record per session.
        |
        | Institution-specific enrolment links are added by the per-group
        | migrations:
        |   - primary_secondary: student_class_enrolment_id
        |   - college_university: student_course_id, student_unit_id
        |
        | teacher_id is kept in the shared table because staff attendance
        | applies to both institution groups.
        |
        | attendance_role:
        | student, staff
        |
        | status:
        | present, late, absent, excused, left_early
        */

        Schema::create('attendance_records', function (Blueprint $table) {
            $table->id();

            $table->foreignId('attendance_session_id')
                ->constrained('attendance_sessions')
                ->restrictOnDelete();

            $table->foreignId('user_id')
                ->constrained('users')
                ->restrictOnDelete();

            $table->foreignId('teacher_id')
                ->nullable()
                ->constrained('teachers')
                ->restrictOnDelete();

            $table->string('attendance_role', 20);

            $table->string('status', 30)->default('present');

            $table->dateTime('check_in_at')->nullable();
            $table->dateTime('check_out_at')->nullable();

            $table->unsignedSmallInteger('minutes_late')->default(0);

            $table->unsignedSmallInteger('minutes_early_departure')->default(0);

            $table->string('check_in_method', 30)->nullable();
            $table->string('check_out_method', 30)->nullable();

            $table->text('remarks')->nullable();

            $table->foreignId('marked_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('marked_at')->nullable();

            $table->timestamps();

            $table->unique(
                ['attendance_session_id', 'user_id'],
                'attendance_session_user_unique'
            );

            $table->index(['user_id', 'status']);
            $table->index(['attendance_role', 'status']);
            $table->index('teacher_id');
        });


        /*
        |--------------------------------------------------------------------------
        | Attendance Events
        |--------------------------------------------------------------------------
        | Raw attendance events received from devices or other sources.
        |
        | Events are preserved independently of processed attendance records.
        |
        | source:
        | biometric, rfid, qr, manual, mobile
        |
        | event_type:
        | check_in, check_out, unknown
        |
        | verification_method:
        | fingerprint, facial, rfid, pin, qr, manual
        */

        Schema::create('attendance_events', function (Blueprint $table) {
            $table->id();

            $table->foreignId('biometric_device_id')
                ->nullable()
                ->constrained('biometric_devices')
                ->nullOnDelete();

            $table->foreignId('biometric_credential_id')
                ->nullable()
                ->constrained('biometric_credentials')
                ->nullOnDelete();

            $table->foreignId('user_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('attendance_session_id')
                ->nullable()
                ->constrained('attendance_sessions')
                ->nullOnDelete();

            $table->foreignId('attendance_record_id')
                ->nullable()
                ->constrained('attendance_records')
                ->nullOnDelete();

            $table->string('source', 30);

            $table->string('event_type', 30)->default('unknown');

            $table->string('verification_method', 30)->nullable();

            // Original identifier received from the device.
            $table->string('device_user_id', 150)->nullable();

            $table->string('external_event_id', 180)->nullable();

            $table->dateTime('occurred_at');

            $table->dateTime('received_at')->nullable();

            // pending, processed, ignored, failed
            $table->string('processing_status', 30)->default('pending');

            $table->text('processing_error')->nullable();

            $table->json('raw_payload')->nullable();

            $table->timestamps();

            $table->unique(
                ['biometric_device_id', 'external_event_id'],
                'attendance_device_event_unique'
            );

            $table->index(['user_id', 'occurred_at']);
            $table->index(['occurred_at', 'processing_status']);
            $table->index(['attendance_session_id', 'user_id']);
            $table->index('attendance_record_id');
            $table->index(['source', 'event_type']);
        });


        /*
        |--------------------------------------------------------------------------
        | Attendance Adjustments
        |--------------------------------------------------------------------------
        | Audit trail for manual attendance corrections.
        |
        | Examples:
        | Correcting an incorrect check-in time.
        | Changing absent to present.
        | Recording an approved absence.
        */

        Schema::create('attendance_adjustments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('attendance_record_id')
                ->constrained('attendance_records')
                ->restrictOnDelete();

            $table->string('previous_status', 30)->nullable();
            $table->string('new_status', 30)->nullable();

            $table->dateTime('previous_check_in_at')->nullable();
            $table->dateTime('new_check_in_at')->nullable();

            $table->dateTime('previous_check_out_at')->nullable();
            $table->dateTime('new_check_out_at')->nullable();

            $table->text('reason');

            $table->foreignId('requested_by')
                ->constrained('users')
                ->restrictOnDelete();

            $table->foreignId('approved_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // pending, approved, rejected
            $table->string('status', 20)->default('pending');

            $table->timestamp('approved_at')->nullable();

            $table->timestamps();

            $table->index(['attendance_record_id', 'status']);
            $table->index('requested_by');
        });


        /*
        |--------------------------------------------------------------------------
        | Device Synchronization Logs
        |--------------------------------------------------------------------------
        | Tracks communication and synchronization with biometric devices.
        |
        | Examples:
        | Fetching attendance logs.
        | Registering a user.
        | Updating device settings.
        */

        Schema::create('device_sync_logs', function (Blueprint $table) {
            $table->id();

            $table->foreignId('biometric_device_id')
                ->constrained('biometric_devices')
                ->restrictOnDelete();

            $table->string('operation', 60);

            // successful, failed, partial
            $table->string('status', 20)->default('successful');

            $table->unsignedInteger('records_received')->default(0);

            $table->unsignedInteger('records_processed')->default(0);

            $table->unsignedInteger('records_failed')->default(0);

            $table->dateTime('started_at');
            $table->dateTime('completed_at')->nullable();

            $table->text('message')->nullable();

            $table->json('details')->nullable();

            $table->timestamps();

            $table->index(['biometric_device_id', 'started_at']);
            $table->index(['operation', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('device_sync_logs');
        Schema::dropIfExists('attendance_adjustments');
        Schema::dropIfExists('attendance_events');
        Schema::dropIfExists('attendance_records');
        Schema::dropIfExists('attendance_sessions');
        Schema::dropIfExists('biometric_credentials');
        Schema::dropIfExists('biometric_devices');
    }
};