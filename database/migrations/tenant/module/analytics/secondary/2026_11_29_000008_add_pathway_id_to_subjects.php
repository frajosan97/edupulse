<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('subjects', function (Blueprint $table) {
            $table->foreignId('pathway_id')
                ->nullable()
                ->after('curriculum_id')
                ->constrained('pathways')
                ->nullOnDelete();

            $table->index('pathway_id');
            $table->index(['curriculum_id', 'pathway_id']);
        });
    }

    public function down(): void
    {
        Schema::table('subjects', function (Blueprint $table) {
            $table->dropIndex(['curriculum_id', 'pathway_id']);
            $table->dropIndex(['pathway_id']);
            $table->dropConstrainedForeignId('pathway_id');
        });
    }
};