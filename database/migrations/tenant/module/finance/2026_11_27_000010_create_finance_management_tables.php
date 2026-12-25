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
        | Payment Methods
        |--------------------------------------------------------------------------
        | Tenant-defined payment methods.
        |
        | type:
        |   mpesa_paybill, mpesa_till, bank_manual, pesapal, ...
        |
        | Credentials (consumer_key, passkey, shortcode, etc.) are stored
        | separately in payment_method_credentials as encrypted key/value pairs.
        */

        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();

            $table->string('type', 50);
            $table->string('name', 100);

            $table->boolean('is_active')->default(false);
            $table->boolean('is_default')->default(false);

            $table->text('instructions')->nullable();
            $table->integer('sort_order')->default(0);

            $table->timestamps();

            $table->index(['type', 'is_active']);
            $table->index('is_default');
        });


        /*
        |--------------------------------------------------------------------------
        | Payment Method Credentials
        |--------------------------------------------------------------------------
        | Encrypted key/value credentials for each payment method.
        |
        | Examples:
        |   mpesa_paybill: shortcode, consumer_key, consumer_secret,
        |                  passkey, callback_url, environment
        |   mpesa_till:    shortcode, consumer_key, consumer_secret,
        |                  passkey, callback_url, environment
        |   bank_manual:   bank_name, account_number, account_name
        |
        | value is encrypted at the model layer (Laravel encrypted cast).
        */

        Schema::create('payment_method_credentials', function (Blueprint $table) {
            $table->id();

            $table->foreignId('payment_method_id')
                ->constrained('payment_methods')
                ->cascadeOnDelete();

            $table->string('key', 100);
            $table->text('value');

            $table->timestamps();

            $table->unique(
                ['payment_method_id', 'key'],
                'payment_method_credential_unique'
            );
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
        |
        | Status is derived from totals + due_date + amount_paid:
        |   draft          -> not yet issued
        |   issued         -> issued, amount_paid = 0, not overdue
        |   partially_paid -> 0 < amount_paid < total, not overdue
        |   paid           -> amount_paid >= total
        |   overdue        -> balance > 0 AND due_date < today (derived, not stored)
        |   cancelled      -> manually cancelled
        |
        | amount_paid and balance are maintained by the application
        | (or by DB triggers) whenever payments/allocations/adjustments
        | change, for query performance. They are denormalized caches —
        | the source of truth is payment_allocations + adjustments.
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

            // Denormalized caches. Source of truth = allocations + adjustments.
            $table->decimal('amount_paid', 14, 2)->default(0);
            $table->decimal('balance', 14, 2)->default(0);

            // draft, issued, partially_paid, paid, cancelled
            // (overdue is derived, not stored)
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
            $table->index(['status', 'due_date']);     // for overdue queries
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

            $table->foreignId('payment_method_id')
                ->nullable()
                ->constrained('payment_methods')
                ->nullOnDelete();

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
            $table->index(['payment_method_id', 'status']);
            $table->index('reference_number');
        });


        /*
        |--------------------------------------------------------------------------
        | Payment Allocations
        |--------------------------------------------------------------------------
        | One payment can settle multiple invoices.
        | One invoice can receive multiple payments.
        |
        | Any unallocated payment amount is moved into student_credits
        | (see below) so it can be applied to future invoices or refunded.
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
        | Student Credits
        |--------------------------------------------------------------------------
        | Overpayments / unallocated payment amounts held on behalf of a
        | student. A credit can be:
        |   - applied to a future invoice (via student_credit_applications)
        |   - refunded (via refunds)
        |
        | source_type / source_id identify where the credit came from,
        | e.g. an overpayment on a payment, or an invoice adjustment
        | of type 'credit'.
        |
        | status:
        |   available, partially_used, used, refunded, cancelled
        */

        Schema::create('student_credits', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            $table->foreignId('payment_id')
                ->nullable()
                ->constrained('payments')
                ->nullOnDelete();

            $table->string('credit_number', 100)->unique();

            $table->decimal('amount', 14, 2);        // original credit amount
            $table->decimal('amount_used', 14, 2)->default(0);
            $table->decimal('amount_refunded', 14, 2)->default(0);
            $table->decimal('balance', 14, 2)->default(0);

            $table->string('currency', 3)->default('KES');

            $table->string('source_type', 100)->nullable();
            $table->unsignedBigInteger('source_id')->nullable();

            // available, partially_used, used, refunded, cancelled
            $table->string('status', 30)->default('available');

            $table->text('notes')->nullable();

            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->index(['student_id', 'status']);
            $table->index(['source_type', 'source_id']);
        });


        /*
        |--------------------------------------------------------------------------
        | Student Credit Applications
        |--------------------------------------------------------------------------
        | Records how a student credit is applied to an invoice.
        | One credit can be applied to multiple invoices over time.
        */

        Schema::create('student_credit_applications', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_credit_id')
                ->constrained('student_credits')
                ->cascadeOnDelete();

            $table->foreignId('fee_invoice_id')
                ->constrained('fee_invoices')
                ->restrictOnDelete();

            $table->decimal('amount', 14, 2);

            $table->timestamp('applied_at')->nullable();

            $table->foreignId('applied_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamps();

            $table->unique(
                ['student_credit_id', 'fee_invoice_id'],
                'credit_invoice_application_unique'
            );

            $table->index('fee_invoice_id');
        });


        /*
        |--------------------------------------------------------------------------
        | Refunds
        |--------------------------------------------------------------------------
        | Structured refund workflow. A refund can originate from:
        |   - an overpayment held in student_credits
        |   - a reversed payment
        |
        | status:
        |   pending, approved, rejected, processed, cancelled
        |
        | A refund reduces the source credit's balance (amount_refunded)
        | and, when processed, posts a journal entry moving money out of
        | the financial account.
        */

        Schema::create('refunds', function (Blueprint $table) {
            $table->id();

            $table->foreignId('student_id')
                ->constrained('students')
                ->restrictOnDelete();

            // Optional links to the source of the refund
            $table->foreignId('student_credit_id')
                ->nullable()
                ->constrained('student_credits')
                ->restrictOnDelete();

            $table->foreignId('payment_id')
                ->nullable()
                ->constrained('payments')
                ->restrictOnDelete();

            $table->foreignId('financial_account_id')
                ->nullable()
                ->constrained('financial_accounts')
                ->restrictOnDelete();

            $table->foreignId('journal_entry_id')
                ->nullable()
                ->constrained('journal_entries')
                ->restrictOnDelete();

            $table->string('refund_number', 100)->unique();

            $table->string('refund_method', 30);
            // cash, bank_transfer, cheque, mpesa, card, other

            $table->string('reference_number', 150)->nullable();

            $table->decimal('amount', 14, 2);

            $table->string('currency', 3)->default('KES');

            $table->string('reason', 255)->nullable();

            // pending, approved, rejected, processed, cancelled
            $table->string('status', 20)->default('pending');

            $table->foreignId('requested_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->foreignId('approved_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('approved_at')->nullable();
            $table->timestamp('processed_at')->nullable();

            $table->foreignId('processed_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['student_id', 'status']);
            $table->index(['status', 'processed_at']);
            $table->index(['student_credit_id']);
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
        | Records institutional expenses owed to vendors.
        |
        | amount_paid and balance are denormalized caches kept in sync
        | from expense_payments (source of truth).
        |
        | status:
        | draft, pending, approved, partially_paid, paid, cancelled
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

            // Primary account used for the expense (convenience link).
            // Individual payments may go through different accounts.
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

            $table->decimal('amount_paid', 14, 2)->default(0);
            $table->decimal('balance', 14, 2)->default(0);

            $table->string('currency', 3)->default('KES');

            // draft, pending, approved, partially_paid, paid, cancelled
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
            $table->index(['status', 'expense_date']);
        });


        /*
        |--------------------------------------------------------------------------
        | Expense Payments
        |--------------------------------------------------------------------------
        | Supports partial payments to vendors. One expense can have
        | multiple payments; one payment belongs to exactly one expense
        | in this design (kept simple; can be refactored to a
        | payment-allocation model later if needed).
        |
        | A journal entry is posted per payment:
        |   Dr Accounts Payable / Expense
        |   Cr Cash/Bank
        */

        Schema::create('expense_payments', function (Blueprint $table) {
            $table->id();

            $table->foreignId('expense_id')
                ->constrained('expenses')
                ->restrictOnDelete();

            $table->foreignId('financial_account_id')
                ->nullable()
                ->constrained('financial_accounts')
                ->restrictOnDelete();

            $table->foreignId('journal_entry_id')
                ->nullable()
                ->constrained('journal_entries')
                ->restrictOnDelete();

            $table->string('payment_number', 100)->unique();

            $table->string('payment_method', 30);
            // cash, bank_transfer, cheque, mpesa, card, other

            $table->string('reference_number', 150)->nullable();

            $table->decimal('amount', 14, 2);

            $table->string('currency', 3)->default('KES');

            $table->timestamp('paid_at')->nullable();

            // pending, completed, failed, reversed
            $table->string('status', 20)->default('completed');

            $table->foreignId('paid_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['expense_id', 'paid_at']);
            $table->index(['payment_method', 'status']);
            $table->index('reference_number');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expense_payments');
        Schema::dropIfExists('expenses');
        Schema::dropIfExists('expense_categories');
        Schema::dropIfExists('finance_vendors');

        Schema::dropIfExists('refunds');
        Schema::dropIfExists('student_credit_applications');
        Schema::dropIfExists('student_credits');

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

        Schema::dropIfExists('payment_method_credentials');
        Schema::dropIfExists('payment_methods');

        Schema::dropIfExists('financial_accounts');
        Schema::dropIfExists('chart_of_accounts');
    }
};