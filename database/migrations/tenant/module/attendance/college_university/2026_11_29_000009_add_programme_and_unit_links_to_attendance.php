<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->foreignId('programme_course_id')
                ->nullable()
                ->after('academic_period_id')
                ->constrained('programme_course')
                ->restrictOnDelete();

            $table->foreignId('unit_id')
                ->nullable()
                ->after('programme_course_id')
                ->constrained('units')
                ->restrictOnDelete();

            $table->index(['programme_course_id', 'attendance_date']);
            $table->index(['unit_id', 'attendance_date']);
        });

        Schema::table('attendance_records', function (Blueprint $table) {
            $table->foreignId('student_course_id')
                ->nullable()
                ->after('user_id')
                ->constrained('student_courses')
                ->restrictOnDelete();

            $table->foreignId('student_unit_id')
                ->nullable()
                ->after('student_course_id')
                ->constrained('student_units')
                ->restrictOnDelete();

            $table->index('student_course_id');
            $table->index('student_unit_id');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            $table->dropIndex(['student_unit_id']);
            $table->dropIndex(['student_course_id']);
            $table->dropConstrainedForeignId('student_unit_id');
            $table->dropConstrainedForeignId('student_course_id');
        });

        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->dropIndex(['unit_id', 'attendance_date']);
            $table->dropIndex(['programme_course_id', 'attendance_date']);
            $table->dropConstrainedForeignId('unit_id');
            $table->dropConstrainedForeignId('programme_course_id');
        });
    }
};