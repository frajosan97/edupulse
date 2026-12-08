<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->foreignId('class_id')
                ->nullable()
                ->after('academic_period_id')
                ->constrained('classes')
                ->restrictOnDelete();

            $table->foreignId('class_stream_id')
                ->nullable()
                ->after('class_id')
                ->constrained('class_streams')
                ->restrictOnDelete();

            $table->index(['class_id', 'attendance_date']);
            $table->index(['class_stream_id', 'attendance_date']);
        });

        Schema::table('attendance_records', function (Blueprint $table) {
            $table->foreignId('student_class_enrolment_id')
                ->nullable()
                ->after('user_id')
                ->constrained('student_class_enrolments')
                ->restrictOnDelete();

            $table->index('student_class_enrolment_id');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            $table->dropIndex(['student_class_enrolment_id']);
            $table->dropConstrainedForeignId('student_class_enrolment_id');
        });

        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->dropIndex(['class_stream_id', 'attendance_date']);
            $table->dropIndex(['class_id', 'attendance_date']);
            $table->dropConstrainedForeignId('class_stream_id');
            $table->dropConstrainedForeignId('class_id');
        });
    }
};