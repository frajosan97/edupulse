<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateTenantsTable extends Migration
{
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | TENANTS
        |--------------------------------------------------------------------------
        */

        Schema::create('tenants', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('name');
            $table->enum('institution_type', [
                'primary',
                'secondary',
                'college',
                'university',
            ])->default('secondary')->index();
            $table->string('email')->nullable()->index();
            $table->string('billing_email')->nullable();
            $table->string('phone')->nullable();
            $table->string('contact_name')->nullable();
            $table->text('address')->nullable();
            $table->string('tenancy_db_connection')->nullable();
            $table->string('tenancy_db_name')->nullable();
            $table->string('tenancy_db_host')->nullable();
            $table->unsignedSmallInteger('tenancy_db_port')->nullable();
            $table->json('data')->nullable();
            $table->string('timezone')->default('Africa/Nairobi');
            $table->char('currency', 3)->default('KES');
            $table->foreignId('county_id')->nullable()
                ->constrained('counties')->nullOnDelete();
            $table->foreignId('constituency_id')->nullable()
                ->constrained('constituencies')->nullOnDelete();
            $table->foreignId('ward_id')->nullable()
                ->constrained('wards')->nullOnDelete();
            $table->enum('status', [
                'pending',
                'active',
                'suspended',
                'cancelled',
            ])->default('pending')->index();
            $table->timestamp('activated_at')->nullable();
            $table->timestamp('suspended_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamp('trial_starts_at')->nullable();
            $table->timestamp('trial_ends_at')->nullable();
            $table->unsignedInteger('student_count')->default(0);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['county_id', 'constituency_id']);
            $table->index(['tenancy_db_connection', 'tenancy_db_name']);
        });

        /*
        |--------------------------------------------------------------------------
        | DOMAINS
        |--------------------------------------------------------------------------
        */

        Schema::create('domains', function (Blueprint $table) {
            $table->increments('id');
            $table->string('domain', 255)->unique();
            $table->string('tenant_id');
            $table->boolean('is_primary')->default(false);
            $table->enum('status', [
                'pending',
                'active',
                'inactive',
            ])->default('pending')->index();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('tenant_id')
                ->references('id')
                ->on('tenants')
                ->cascadeOnUpdate()
                ->cascadeOnDelete();

            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'is_primary']);
        });

        /*
        |--------------------------------------------------------------------------
        | MODULES
        |--------------------------------------------------------------------------
        */


        Schema::create('modules', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->string('code')->unique();
            $table->unsignedInteger('order_number')->nullable();
            $table->string('icon')->nullable();
            $table->text('description')->nullable();

            $table->decimal('base_price', 12, 2)->default(0);
            $table->unsignedInteger('included_students')->default(200);
            $table->decimal('per_student_price', 12, 2)->default(30);
            $table->decimal('max_bill_amount', 12, 2)->default(500000);

            $table->boolean('featured')->default(false);
            $table->boolean('is_active')->default(true)->index();
            $table->json('features')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['is_active', 'order_number']);
        });

        /*
        |--------------------------------------------------------------------------
        | TENANT MODULES
        |--------------------------------------------------------------------------
        */

        Schema::create('tenant_modules', function (Blueprint $table) {
            $table->id();

            $table->string('tenant_id');
            $table->foreign('tenant_id')
                ->references('id')
                ->on('tenants')
                ->cascadeOnDelete();

            $table->foreignId('module_id')
                ->constrained('modules')
                ->cascadeOnDelete();

            $table->unsignedInteger('student_count')->default(0);

            $table->enum('status', [
                'pending',
                'active',
                'inactive',
                'suspended',
                'expired',
            ])->default('active')->index();

            $table->enum('billing_cycle', [
                'monthly',
                'termly',
                'quarterly',
                'yearly',
            ])->default('yearly');

            $table->decimal('custom_amount', 15, 2)->default(0);
            $table->decimal('custom_per_student_price', 12, 2)->default(0);

            $table->timestamp('activated_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('billing_start_date')->nullable();
            $table->timestamp('billing_end_date')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->unique(['tenant_id', 'module_id']);
            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'expires_at']);
        });

        /*
        |--------------------------------------------------------------------------
        | INVOICES
        |--------------------------------------------------------------------------
        */

        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->string('tenant_id');
            $table->foreign('tenant_id')
                ->references('id')
                ->on('tenants')
                ->restrictOnDelete();
            $table->string('invoice_number');
            $table->date('invoice_date');
            $table->date('due_date');
            $table->char('currency', 3)->default('KES');
            $table->decimal('subtotal', 15, 2)->default(0);
            $table->decimal('discount', 15, 2)->default(0);
            $table->decimal('tax', 15, 2)->default(0);
            $table->decimal('total', 15, 2)->default(0);
            $table->enum('status', [
                'draft',
                'issued',
                'partially_paid',
                'paid',
                'cancelled',
            ])->default('draft')->index();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['tenant_id', 'invoice_number']
            );
            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'due_date']);
        });

        /*
        |--------------------------------------------------------------------------
        | INVOICE ITEMS
        |--------------------------------------------------------------------------
        */

        Schema::create('invoice_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')
                ->constrained()
                ->cascadeOnDelete();
            $table->foreignId('module_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();
            $table->string('description');
            $table->unsignedInteger('quantity')->default(1);
            $table->decimal('unit_price', 15, 2)->default(0);
            $table->decimal('total', 15, 2)->default(0);
            $table->timestamps();
            $table->softDeletes();

            $table->index('module_id');
        });

        /*
        |--------------------------------------------------------------------------
        | PAYMENT METHODS
        |--------------------------------------------------------------------------
        */

        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('icon')->nullable();
            $table->json('config')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
        });

        /*
        |--------------------------------------------------------------------------
        | PAYMENTS
        |--------------------------------------------------------------------------
        */

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')
                ->constrained()
                ->restrictOnDelete();
            $table->foreignId('payment_method_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();
            $table->decimal('amount', 15, 2);
            $table->date('payment_date');
            $table->enum('status', [
                'pending',
                'completed',
                'failed',
                'refunded',
            ])->default('pending')->index();
            $table->json('payment_details')->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['invoice_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payments');
        Schema::dropIfExists('payment_methods');
        Schema::dropIfExists('invoice_items');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('tenant_modules');
        Schema::dropIfExists('modules');
        Schema::dropIfExists('domains');
        Schema::dropIfExists('tenants');
    }
}
