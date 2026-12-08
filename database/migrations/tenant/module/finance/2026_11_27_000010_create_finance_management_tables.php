<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        /*
        |--------------------------------------------------------------------------
        | Chart Of Accounts
        |--------------------------------------------------------------------------
        | Foundation of the accounting system.
        |
        | account_type:
        | asset, liability, equity, income, expense
        */

        Schema::create('chart_of_accounts', function (Blueprint $table) {
            $table->id();

            $table->foreignId('parent_id')
                ->nullable()
                ->constrained('chart_of_accounts')
                ->restrictOnDelete();

            $table->string('account_code', 30)->unique();
            $table->string('name', 150);

            $table->string('account_type', 30);

            $table->text('description')->nullable();

            $table->boolean('is_system_account')->default(false);
            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['account_type', 'is_active']);
        });


        /*
        |--------------------------------------------------------------------------
        | Financial Accounts
        |--------------------------------------------------------------------------
        | Cash accounts, bank accounts and mobile money accounts.
        | Each account maps to a chart of accounts entry.
        |
        | account_type:
        | cash, bank, mobile_money
        */

        Schema::create('financial_accounts', function (Blueprint $table) {
            $table->id();

            $table->foreignId('chart_account_id')
                ->constrained('chart_of_accounts')
                ->restrictOnDelete();

            $table->string('name', 150);
            $table->string('account_type', 30);

            $table->string('provider', 100)->nullable();
            $table->string('account_number', 100)->nullable();
            $table->string('branch', 100)->nullable();

            $table->string('currency', 3)->default('KES');

            $table->boolean('is_default')->default(false);
            $table->boolean('is_active')->default(true);

            $table->text('description')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['account_type', 'is_active']);
        });


        /*
        |--------------------------------------------------------------------------
        | Journal Entries
        |--------------------------------------------------------------------------
        | Every posted financial transaction is represented in the
        | general ledger through journal entries and journal lines.
        |
        | source_type and source_id identify the originating record,
        | for example a fee invoice, payment or expense.
        */

        Schema::create('journal_entries', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_year_id')
                ->nullable()
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->string('entry_number', 60)->unique();

            $table->date('entry_date');

            $table->string('description', 255);

            $table->string('source_type', 100)->nullable();
            $table->unsignedBigInteger('source_id')->nullable();

            // draft, posted, reversed
            $table->string('status', 20)->default('draft');

            $table->foreignId('posted_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('posted_at')->nullable();

            $table->foreignId('reversed_by')
                ->nullable()
                ->constrained('journal_entries')
                ->nullOnDelete();

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->index(['entry_date', 'status']);
            $table->index(['source_type', 'source_id']);
            $table->index(['academic_year_id', 'academic_period_id', 'status']);
        });


        /*
        |--------------------------------------------------------------------------
        | Journal Entry Lines
        |--------------------------------------------------------------------------
        | Double-entry accounting.
        | Every posted journal entry must have equal total debits
        | and credits.
        */

        Schema::create('journal_entry_lines', function (Blueprint $table) {
            $table->id();

            $table->foreignId('journal_entry_id')
                ->constrained('journal_entries')
                ->cascadeOnDelete();

            $table->foreignId('chart_account_id')
                ->constrained('chart_of_accounts')
                ->restrictOnDelete();

            $table->text('description')->nullable();

            $table->decimal('debit', 14, 2)->default(0);
            $table->decimal('credit', 14, 2)->default(0);

            $table->unsignedInteger('line_order')->default(0);

            $table->timestamps();

            $table->index(['chart_account_id', 'journal_entry_id']);
        });


        /*
        |--------------------------------------------------------------------------
        | Fee Categories
        |--------------------------------------------------------------------------
        | Examples:
        | Tuition, Transport, Boarding, Meals, Examination,
        | Registration, Accommodation, Laboratory.
        */

        Schema::create('fee_categories', function (Blueprint $table) {
            $table->id();

            $table->string('name', 120);
            $table->string('code', 50)->unique();

            $table->text('description')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();
        });


        /*
        |--------------------------------------------------------------------------
        | Fee Structures
        |--------------------------------------------------------------------------
        | Defines fees applicable to an academic year / period.
        |
        | Institution-specific targeting (class, programme, course, unit)
        | is added by the per-institution-group migrations:
        |   - primary_secondary: class_id
        |   - college_university: programme_id / course_id / unit_id
        |
        | academic_period_id can be null for annual charges.
        */

        Schema::create('fee_structures', function (Blueprint $table) {
            $table->id();

            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->string('name', 180);
            $table->string('code', 60);

            $table->string('currency', 3)->default('KES');

            // draft, active, inactive
            $table->string('status', 20)->default('draft');

            $table->text('description')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->unique(
                ['academic_year_id', 'code'],
                'fee_structure_year_code_unique'
            );

            $table->index(['academic_year_id', 'academic_period_id']);
            $table->index('status');
        });


        /*
        |--------------------------------------------------------------------------
        | Fee Structure Items
        |--------------------------------------------------------------------------
        | Individual charges within a fee structure.
        |
        | billing_basis:
        | fixed, per_student, per_unit, per_credit_hour
        |
        | College/university-specific links (course_id, unit_id) are added
        | by the college_university migration.
        */

        Schema::create('fee_structure_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('fee_structure_id')
                ->constrained('fee_structures')
                ->cascadeOnDelete();

            $table->foreignId('fee_category_id')
                ->constrained('fee_categories')
                ->restrictOnDelete();

            $table->string('description', 180);

            $table->string('billing_basis', 30)->default('fixed');

            $table->decimal('amount', 14, 2);

            $table->boolean('is_mandatory')->default(true);

            $table->unsignedInteger('display_order')->default(0);

            $table->timestamps();

            $table->index(['fee_structure_id', 'display_order']);
        });


        /*
        |--------------------------------------------------------------------------
        | Student Fee Assignments
        |--------------------------------------------------------------------------
        | Assigns a fee structure to an individual student.
        */

        Schema::create('student_fee_assignments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            $table->foreignId('fee_structure_id')
                ->constrained('fee_structures')
                ->restrictOnDelete();

            $table->foreignId('academic_year_id')
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            // active, suspended, cancelled
            $table->string('status', 20)->default('active');

            $table->date('assigned_at')->nullable();

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->index(['student_id', 'academic_year_id']);
            $table->index(['fee_structure_id', 'status']);
        });


        /*
        |--------------------------------------------------------------------------
        | Financial Aid Types
        |--------------------------------------------------------------------------
        | Examples:
        | Scholarship, bursary, sponsorship, staff discount,
        | sibling discount, government funding.
        */

        Schema::create('financial_aid_types', function (Blueprint $table) {
            $table->id();

            $table->string('name', 120);
            $table->string('code', 50)->unique();

            $table->text('description')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();
        });


        /*
        |--------------------------------------------------------------------------
        | Student Financial Aid
        |--------------------------------------------------------------------------
        | Financial assistance awarded to a student.
        |
        | amount_type:
        | fixed, percentage
        */

        Schema::create('student_financial_aids', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            $table->foreignId('financial_aid_type_id')
                ->constrained('financial_aid_types')
                ->restrictOnDelete();

            $table->foreignId('academic_year_id')
                ->nullable()
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->string('reference_number', 100)->nullable();

            $table->string('amount_type', 20)->default('fixed');

            $table->decimal('amount', 14, 2);

            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();

            // pending, approved, rejected, exhausted, cancelled
            $table->string('status', 20)->default('pending');

            $table->foreignId('approved_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('approved_at')->nullable();

            $table->text('remarks')->nullable();

            $table->timestamps();

            $table->index(['student_id', 'status']);
            $table->index(['academic_year_id', 'academic_period_id']);
        });


        /*
        |--------------------------------------------------------------------------
        | Fee Invoices
        |--------------------------------------------------------------------------
        | Student invoices generated from fee structures.
        */

        Schema::create('fee_invoices', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            $table->foreignId('student_fee_assignment_id')
                ->nullable()
                ->constrained('student_fee_assignments')
                ->restrictOnDelete();

            $table->foreignId('academic_year_id')
                ->nullable()
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->foreignId('journal_entry_id')
                ->nullable()
                ->constrained('journal_entries')
                ->restrictOnDelete();

            $table->string('invoice_number', 100)->unique();

            $table->date('invoice_date');
            $table->date('due_date')->nullable();

            $table->string('currency', 3)->default('KES');

            $table->decimal('subtotal', 14, 2)->default(0);
            $table->decimal('discount', 14, 2)->default(0);
            $table->decimal('tax', 14, 2)->default(0);
            $table->decimal('total', 14, 2)->default(0);

            // draft, issued, partially_paid, paid, overdue, cancelled
            $table->string('status', 30)->default('draft');

            $table->text('notes')->nullable();

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('issued_at')->nullable();

            $table->timestamps();

            $table->index(['student_id', 'status']);
            $table->index(['academic_year_id', 'academic_period_id']);
            $table->index(['invoice_date', 'due_date']);
        });


        /*
        |--------------------------------------------------------------------------
        | Fee Invoice Items
        |--------------------------------------------------------------------------
        | Snapshot of charges at the time the invoice is generated.
        */

        Schema::create('fee_invoice_items', function (Blueprint $table) {
            $table->id();

            $table->foreignId('fee_invoice_id')
                ->constrained('fee_invoices')
                ->cascadeOnDelete();

            $table->foreignId('fee_structure_item_id')
                ->nullable()
                ->constrained('fee_structure_items')
                ->nullOnDelete();

            $table->foreignId('fee_category_id')
                ->nullable()
                ->constrained('fee_categories')
                ->nullOnDelete();

            $table->string('description', 180);

            $table->decimal('quantity', 10, 2)->default(1);
            $table->decimal('unit_price', 14, 2);

            $table->decimal('discount', 14, 2)->default(0);
            $table->decimal('tax', 14, 2)->default(0);

            $table->decimal('amount', 14, 2);

            $table->timestamps();

            $table->index('fee_invoice_id');
        });


        /*
        |--------------------------------------------------------------------------
        | Fee Invoice Adjustments
        |--------------------------------------------------------------------------
        | Discounts, scholarships, bursaries and waivers applied
        | to a specific invoice.
        */

        Schema::create('fee_invoice_adjustments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('fee_invoice_id')
                ->constrained('fee_invoices')
                ->cascadeOnDelete();

            $table->foreignId('student_financial_aid_id')
                ->nullable()
                ->constrained('student_financial_aids')
                ->restrictOnDelete();

            $table->string('adjustment_type', 30);
            // discount, scholarship, bursary, waiver, credit

            $table->string('description', 180);

            $table->decimal('amount', 14, 2);

            $table->foreignId('approved_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('approved_at')->nullable();

            $table->timestamps();

            $table->index(['fee_invoice_id', 'adjustment_type']);
        });


        /*
        |--------------------------------------------------------------------------
        | Payments
        |--------------------------------------------------------------------------
        | Payments received through cash, bank, M-Pesa or other methods.
        |
        | payment_method:
        | cash, bank_transfer, cheque, mpesa, card, other
        */

        Schema::create('payments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            $table->foreignId('financial_account_id')
                ->nullable()
                ->constrained('financial_accounts')
                ->restrictOnDelete();

            $table->foreignId('journal_entry_id')
                ->nullable()
                ->constrained('journal_entries')
                ->restrictOnDelete();

            $table->string('receipt_number', 100)->unique();

            $table->string('payment_method', 30);

            $table->string('reference_number', 150)->nullable();

            $table->decimal('amount', 14, 2);

            $table->string('currency', 3)->default('KES');

            // pending, completed, failed, reversed
            $table->string('status', 20)->default('completed');

            $table->timestamp('paid_at')->nullable();

            $table->foreignId('received_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['student_id', 'paid_at']);
            $table->index(['payment_method', 'status']);
            $table->index('reference_number');
        });


        /*
        |--------------------------------------------------------------------------
        | Payment Allocations
        |--------------------------------------------------------------------------
        | One payment can settle multiple invoices.
        | One invoice can receive multiple payments.
        |
        | Any unallocated payment amount remains as student credit.
        */

        Schema::create('payment_allocations', function (Blueprint $table) {
            $table->id();

            $table->foreignId('payment_id')
                ->constrained('payments')
                ->restrictOnDelete();

            $table->foreignId('fee_invoice_id')
                ->constrained('fee_invoices')
                ->restrictOnDelete();

            $table->decimal('amount', 14, 2);

            $table->timestamp('allocated_at')->nullable();

            $table->foreignId('allocated_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->unique(
                ['payment_id', 'fee_invoice_id'],
                'payment_invoice_allocation_unique'
            );

            $table->index('fee_invoice_id');
        });


        /*
        |--------------------------------------------------------------------------
        | Suppliers / Vendors
        |--------------------------------------------------------------------------
        */

        Schema::create('finance_vendors', function (Blueprint $table) {
            $table->id();

            $table->string('name', 180);
            $table->string('code', 60)->unique();

            $table->string('contact_person', 150)->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();

            $table->string('tax_number', 100)->nullable();

            $table->text('address')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();
        });


        /*
        |--------------------------------------------------------------------------
        | Expense Categories
        |--------------------------------------------------------------------------
        | Examples:
        | Salaries, utilities, maintenance, supplies, transport.
        */

        Schema::create('expense_categories', function (Blueprint $table) {
            $table->id();

            $table->string('name', 120);
            $table->string('code', 50)->unique();

            $table->foreignId('chart_account_id')
                ->nullable()
                ->constrained('chart_of_accounts')
                ->restrictOnDelete();

            $table->text('description')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
            $table->softDeletes();
        });


        /*
        |--------------------------------------------------------------------------
        | Expenses
        |--------------------------------------------------------------------------
        | Records institutional expenses and supplier payments.
        */

        Schema::create('expenses', function (Blueprint $table) {
            $table->id();

            $table->foreignId('expense_category_id')
                ->constrained('expense_categories')
                ->restrictOnDelete();

            $table->foreignId('vendor_id')
                ->nullable()
                ->constrained('finance_vendors')
                ->restrictOnDelete();

            $table->foreignId('financial_account_id')
                ->nullable()
                ->constrained('financial_accounts')
                ->restrictOnDelete();

            $table->foreignId('academic_year_id')
                ->nullable()
                ->constrained('academic_years')
                ->restrictOnDelete();

            $table->foreignId('academic_period_id')
                ->nullable()
                ->constrained('academic_periods')
                ->restrictOnDelete();

            $table->foreignId('journal_entry_id')
                ->nullable()
                ->constrained('journal_entries')
                ->restrictOnDelete();

            $table->string('expense_number', 100)->unique();

            $table->string('description', 255);

            $table->string('reference_number', 150)->nullable();

            $table->date('expense_date');

            $table->decimal('subtotal', 14, 2)->default(0);
            $table->decimal('tax', 14, 2)->default(0);
            $table->decimal('total', 14, 2);

            $table->string('currency', 3)->default('KES');

            // draft, pending, approved, paid, cancelled
            $table->string('status', 30)->default('draft');

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('approved_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('approved_at')->nullable();
            $table->timestamp('paid_at')->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['expense_date', 'status']);
            $table->index(['expense_category_id', 'expense_date']);
            $table->index(['vendor_id', 'status']);
            $table->index(['academic_year_id', 'academic_period_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expenses');
        Schema::dropIfExists('expense_categories');
        Schema::dropIfExists('finance_vendors');

        Schema::dropIfExists('payment_allocations');
        Schema::dropIfExists('payments');

        Schema::dropIfExists('fee_invoice_adjustments');
        Schema::dropIfExists('fee_invoice_items');
        Schema::dropIfExists('fee_invoices');

        Schema::dropIfExists('student_financial_aids');
        Schema::dropIfExists('financial_aid_types');

        Schema::dropIfExists('student_fee_assignments');
        Schema::dropIfExists('fee_structure_items');
        Schema::dropIfExists('fee_structures');
        Schema::dropIfExists('fee_categories');

        Schema::dropIfExists('journal_entry_lines');
        Schema::dropIfExists('journal_entries');

        Schema::dropIfExists('financial_accounts');
        Schema::dropIfExists('chart_of_accounts');
    }
};