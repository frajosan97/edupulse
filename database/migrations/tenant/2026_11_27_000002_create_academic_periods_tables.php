<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('academic_years', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100); // e.g. 2026 Academic Year
            $table->string('code', 50)->unique(); // e.g. 2026
            $table->date('start_date');
            $table->date('end_date');
            $table->boolean('is_current')->default(false);
            $table->string('status', 30)->default('active'); // planned, active, completed, cancelled
            $table->text('description')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['status', 'is_current']);
            $table->index(['start_date', 'end_date']);
        });

        Schema::create('academic_periods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->string('name', 100); // Term 1, Semester 1, Trimester 1
            $table->string('code', 50);
            $table->string('period_type', 30)->default('term'); // term, semester, trimester, quarter
            $table->unsignedTinyInteger('sequence')->default(1);
            $table->date('start_date');
            $table->date('end_date');
            $table->boolean('is_current')->default(false);
            $table->string('status', 30)->default('active');
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['academic_year_id', 'code']);
            $table->index(['academic_year_id', 'sequence']);
            $table->index(['status', 'is_current']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('academic_periods');
        Schema::dropIfExists('academic_years');
    }
};
