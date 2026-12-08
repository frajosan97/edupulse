<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('fee_structures', function (Blueprint $table) {
            $table->foreignId('class_id')
                ->nullable()
                ->after('academic_period_id')
                ->constrained('classes')
                ->restrictOnDelete();

            $table->index(['class_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('fee_structures', function (Blueprint $table) {
            $table->dropIndex(['class_id', 'status']);
            $table->dropConstrainedForeignId('class_id');
        });
    }
};