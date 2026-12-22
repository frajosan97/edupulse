<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();

            $table->string('username')->unique();
            $table->string('first_name');
            $table->string('middle_name')->nullable();
            $table->string('last_name');
            $table->string('name')->storedAs(
                "CONCAT_WS(' ', first_name, middle_name, last_name)"
            );
            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('phone')->nullable();
            $table->timestamp('phone_verified_at')->nullable();
            $table->enum('gender', [
                'male',
                'female',
                'other'
            ])->nullable();
            $table->string('avatar')->nullable();
            $table->string('signature')->nullable();

            // ── GEO: optional geography (County → Constituency → Ward → Location)
            $table->foreignId('county_id')
                ->nullable()
                ->constrained('counties')
                ->nullOnDelete();

            $table->foreignId('constituency_id')
                ->nullable()
                ->constrained('constituencies')
                ->nullOnDelete();

            $table->foreignId('ward_id')
                ->nullable()
                ->constrained('wards')
                ->nullOnDelete();

            $table->foreignId('location_id')
                ->nullable()
                ->constrained('locations')
                ->nullOnDelete();

            $table->enum('status', [
                'pending',
                'active',
                'inactive',
                'suspended'
            ])->default('pending');

            $table->string('password');
            $table->boolean('password_changed')->default(false);
            $table->rememberToken();
            $table->timestamps();
            $table->softDeletes();

            // ── GEO: indexes for filtering/reporting
            $table->index('county_id');
            $table->index('constituency_id');
            $table->index('ward_id');
            $table->index('location_id');
        });

        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('users');
    }
};