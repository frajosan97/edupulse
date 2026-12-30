<?php

declare(strict_types=1);

use App\Http\Controllers\Tenant\AcademicPeriodController;
use App\Http\Controllers\Tenant\AcademicYearController;
use App\Http\Controllers\Tenant\CertificateController;
use App\Http\Controllers\Tenant\ClassModelController;
use App\Http\Controllers\Tenant\ClassStreamController;
use App\Http\Controllers\Tenant\CourseController;
use App\Http\Controllers\Tenant\CurriculumController;
use App\Http\Controllers\Tenant\DashboardController;
use App\Http\Controllers\Tenant\DepartmentController;
use App\Http\Controllers\Tenant\ExamController;
use App\Http\Controllers\Tenant\ExamMarkController;
use App\Http\Controllers\Tenant\FacultyController;
use App\Http\Controllers\Tenant\Finance\AuditTrailController;
use App\Http\Controllers\Tenant\Finance\ChartOfAccountController;
use App\Http\Controllers\Tenant\Finance\ExpenseCategoryController;
use App\Http\Controllers\Tenant\Finance\ExpenseController;
use App\Http\Controllers\Tenant\Finance\FeeCategoryController;
use App\Http\Controllers\Tenant\Finance\FeeInvoiceController;
use App\Http\Controllers\Tenant\Finance\FeeStructureController;
use App\Http\Controllers\Tenant\Finance\FinanceVendorController;
use App\Http\Controllers\Tenant\Finance\FinancialAccountController;
use App\Http\Controllers\Tenant\Finance\GeneralLedgerController;
use App\Http\Controllers\Tenant\Finance\JournalEntryController;
use App\Http\Controllers\Tenant\Finance\PaymentController;
use App\Http\Controllers\Tenant\Finance\PaymentMethodController;
use App\Http\Controllers\Tenant\Finance\PeriodCloseController;
use App\Http\Controllers\Tenant\Finance\ReconciliationController;
use App\Http\Controllers\Tenant\Finance\RefundController;
use App\Http\Controllers\Tenant\Finance\ReportsController;
use App\Http\Controllers\Tenant\Finance\StudentCreditController;
use App\Http\Controllers\Tenant\Finance\TrialBalanceController;
use App\Http\Controllers\Tenant\Finance\YearEndCloseController;
use App\Http\Controllers\Tenant\GradingClassificationController;
use App\Http\Controllers\Tenant\GradingScaleController;
use App\Http\Controllers\Tenant\GradingSystemController;
use App\Http\Controllers\Tenant\HomeController;
use App\Http\Controllers\Tenant\MeritListController;
use App\Http\Controllers\Tenant\PathwayController;
use App\Http\Controllers\Tenant\ProgrammeController;
use App\Http\Controllers\Tenant\ReportCardController;
use App\Http\Controllers\Tenant\SchoolController;
use App\Http\Controllers\Tenant\Settings\SchoolContactController;
use App\Http\Controllers\Tenant\Settings\SchoolImageController;
use App\Http\Controllers\Tenant\Settings\SchoolProfileController;
use App\Http\Controllers\Tenant\Settings\SchoolThemeController;
use App\Http\Controllers\Tenant\StaffController;
use App\Http\Controllers\Tenant\StreamController;
use App\Http\Controllers\Tenant\Student\StudentSubjectController;
use App\Http\Controllers\Tenant\Student\StudentUnitController;
use App\Http\Controllers\Tenant\StudentController;
use App\Http\Controllers\Tenant\SubjectController;
use App\Http\Controllers\Tenant\TranscriptController;
use App\Http\Controllers\Tenant\UnitController;

use Illuminate\Support\Facades\Route;
use Stancl\Tenancy\Middleware\InitializeTenancyByDomain;
use Stancl\Tenancy\Middleware\PreventAccessFromCentralDomains;

/*
|--------------------------------------------------------------------------
| Tenant Routes
|--------------------------------------------------------------------------
*/

Route::middleware([
    'web',
    InitializeTenancyByDomain::class,
    PreventAccessFromCentralDomains::class,
])->group(function () {

    /*
    |-----------------------------------------------------------------------
    | Public Frontend Routes
    |-----------------------------------------------------------------------
    */

    Route::get('/', [HomeController::class, 'index'])->name('home');
    Route::inertia('/contact-us', 'contact-us')->name('contact-us');
    Route::inertia('/applications_home', 'applications/welcome')->name('applications_home');

    /*
    |-----------------------------------------------------------------------
    | Authenticated Routes
    |-----------------------------------------------------------------------
    */

    Route::middleware(['auth', 'verified', 'check-access'])->group(function () {

        /*
        |-------------------------------------------------------------------
        | 1. STATIC ROUTES — no wildcards, safe to register first
        |-------------------------------------------------------------------
        */

        // Dashboard
        Route::prefix('dashboard')->group(function () {
            Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
            Route::get('/live', [DashboardController::class, 'live'])->name('dashboard.live');
        });

        // Exam marks entry (static)
        Route::get('/marks-entry', [ExamMarkController::class, 'entry'])->name('marks.entry');

        // Finance reporting / control (all static)
        Route::get('trial-balance', [TrialBalanceController::class, 'index'])->name('trial-balance.index');
        Route::get('audit-trail', [AuditTrailController::class, 'index'])->name('audit-trail.index');
        Route::get('finance-reports', [ReportsController::class, 'index'])->name('finance-reports.index');
        Route::get('reconciliation', [ReconciliationController::class, 'index'])->name('reconciliation.index');
        Route::get('period-close', [PeriodCloseController::class, 'index'])->name('period-close.index');
        Route::get('year-end-close', [YearEndCloseController::class, 'index'])->name('year-end-close.index');

        /*
        |-------------------------------------------------------------------
        | 2. PREFIXED STATIC / NESTED ROUTES — registered BEFORE resources
        |    so wildcard resource params ({staff}, {feeInvoice}, etc.)
        |    cannot shadow them.
        |-------------------------------------------------------------------
        */

        // Staff — export (static segment)
        Route::prefix('staff')->name('staff.')->group(function () {
            Route::get('/export-pdf', [StaffController::class, 'exportPdf'])->name('export-pdf');
            Route::get('/export-excel', [StaffController::class, 'exportExcel'])->name('export-excel');
        });

        // Student — export (static segment)
        Route::prefix('students')->name('students.')->group(function () {
            Route::get('/export-pdf', [StudentController::class, 'exportPdf'])->name('export-pdf');
            Route::get('/export-excel', [StudentController::class, 'exportExcel'])->name('export-excel');
        });

        // Subject — export (static segment)
        Route::prefix('subjects')->name('subjects.')->group(function () {
            Route::get('/export-pdf', [SubjectController::class, 'exportPdf'])->name('export-pdf');
            Route::get('/export-excel', [SubjectController::class, 'exportExcel'])->name('export-excel');
        });

        // Fee invoices — bulk generation + submit (static segments)
        Route::prefix('fee-invoices')->name('fee-invoices.')->group(function () {
            Route::get('/generate', [FeeInvoiceController::class, 'generateForm'])->name('generate-page');
            Route::post('/generate', [FeeInvoiceController::class, 'generate'])->name('generate');
            Route::post('/bulk/issue', [FeeInvoiceController::class, 'bulkIssue'])->name('bulk-issue');
            Route::post('/bulk/cancel', [FeeInvoiceController::class, 'bulkCancel'])->name('bulk-cancel');
            Route::post('/bulk/destroy', [FeeInvoiceController::class, 'bulkDestroy'])->name('bulk-destroy');
        });

        // Fee structures — items endpoint
        Route::prefix('fee-structures')->name('fee-structures.')->group(function () {
            Route::get('/{feeStructure}/items', [FeeStructureController::class, 'items'])
                ->whereNumber('feeStructure')
                ->name('items');
        });

        // Students — bulk assign class (static segment before /students/{student})
        Route::post('students/bulk-assign-class', [StudentController::class, 'bulkAssignClass'])
            ->name('students.bulk-assign-class');

        // Student subjects (nested under students/{student})
        Route::prefix('students/{student}')->name('students.subjects.')->group(function () {
            Route::get('subjects/available', [StudentSubjectController::class, 'available'])->name('available');
            Route::post('subjects', [StudentSubjectController::class, 'store'])->name('store');
            Route::delete('subjects/{studentSubject}', [StudentSubjectController::class, 'destroy'])->name('destroy');
        });

        // Student unit registration (portal)
        Route::prefix('student-units')->name('student-units.')->group(function () {
            Route::get('/', [StudentUnitController::class, 'index'])->name('index');
            Route::get('available', [StudentUnitController::class, 'available'])->name('available');
            Route::post('/', [StudentUnitController::class, 'store'])->name('store');
            Route::get('{studentUnit}', [StudentUnitController::class, 'show'])->whereNumber('studentUnit')->name('show');
            Route::delete('{studentUnit}', [StudentUnitController::class, 'destroy'])->whereNumber('studentUnit')->name('destroy');
        });

        /*
        |-------------------------------------------------------------------
        | 3. DOMAIN PREFIX GROUPS — all nested routes, numeric wildcards
        |-------------------------------------------------------------------
        */

        // Exams
        Route::prefix('exams')->name('exams.')->group(function () {
            Route::post('/{exam}/publish', [ExamController::class, 'publish'])->name('publish');
            Route::post('/{exam}/recompute', [ExamController::class, 'recompute'])->name('recompute');
            Route::get('/{exam}/marks/setup', [ExamMarkController::class, 'setup'])->name('marks.setup');
            Route::get('/{exam}/marks/grid', [ExamMarkController::class, 'grid'])->name('marks.grid');
            Route::post('/{exam}/marks', [ExamMarkController::class, 'bulkStore'])->name('marks.store');
            Route::get('/{exam}/marks', [ExamMarkController::class, 'index'])->name('marks.index');
        });

        // Transcripts
        Route::prefix('transcripts')->name('transcripts.')->group(function () {
            Route::get('/', [TranscriptController::class, 'index'])->name('index');
            Route::get('/students/{student}', [TranscriptController::class, 'show'])->name('show');
            Route::get('/students/{student}/pdf', [TranscriptController::class, 'pdf'])->name('pdf');
            Route::post('/bulk', [TranscriptController::class, 'bulk'])->name('bulk');
            Route::get('/bulk/{batch}', [TranscriptController::class, 'bulkStatus'])->name('bulk.status');
            Route::get('/bulk/{batch}/download', [TranscriptController::class, 'bulkDownload'])->name('bulk.download');
            Route::get('/students/{student}/all-years', [TranscriptController::class, 'allYears'])->name('all-years');
            Route::get('/students/{student}/all-years/pdf', [TranscriptController::class, 'allYearsPdf'])->name('all-years.pdf');
        });

        // Certificates
        Route::prefix('certificates')->name('certificates.')->group(function () {
            Route::get('/', [CertificateController::class, 'index'])->name('index');
            Route::get('/students/{student}', [CertificateController::class, 'show'])->name('show');
            Route::get('/students/{student}/pdf', [CertificateController::class, 'pdf'])->name('pdf');
            Route::post('/bulk', [CertificateController::class, 'bulk'])->name('bulk');
            Route::get('/bulk/{batch}', [CertificateController::class, 'bulkStatus'])->name('bulk.status');
            Route::get('/bulk/{batch}/download', [CertificateController::class, 'bulkDownload'])->name('bulk.download');
        });

        // Merit lists
        Route::prefix('merit-lists')->name('merit-lists.')->group(function () {
            Route::get('/', [MeritListController::class, 'index'])->name('index');
            Route::get('/class/{class}', [MeritListController::class, 'show'])->name('show');
            Route::get('/class/{class}/pdf', [MeritListController::class, 'pdf'])->name('pdf');
            Route::get('/class/{class}/excel', [MeritListController::class, 'excel'])->name('excel');
        });

        // Report cards
        Route::prefix('report-cards')->name('report-cards.')->group(function () {
            Route::get('/', [ReportCardController::class, 'index'])->name('index');
            Route::get('/students/{student}', [ReportCardController::class, 'show'])->name('show');
            Route::get('/students/{student}/pdf', [ReportCardController::class, 'pdf'])->name('pdf');
            Route::post('/bulk', [ReportCardController::class, 'bulk'])->name('bulk');
            Route::get('/bulk/{batch}', [ReportCardController::class, 'bulkStatus'])->name('bulk.status');
            Route::get('/bulk/{batch}/download', [ReportCardController::class, 'bulkDownload'])->name('bulk.download');
        });

        /*
        |-------------------------------------------------------------------
        | 4. FINANCE — post-resource non-RESTful actions
        |-------------------------------------------------------------------
        */

        // Payments
        Route::prefix('payments')->name('payments.')->group(function () {
            Route::post('/{payment}/reverse', [PaymentController::class, 'reverse'])->whereNumber('payment')->name('reverse');
            Route::post('/{payment}/allocate', [PaymentController::class, 'allocate'])->whereNumber('payment')->name('allocate');
            Route::get('/{payment}/receipt', [PaymentController::class, 'receipt'])->whereNumber('payment')->name('receipt');
        });

        // Fee invoices — item-level actions
        Route::prefix('fee-invoices')->name('fee-invoices.')->group(function () {
            Route::post('/{feeInvoice}/issue', [FeeInvoiceController::class, 'issue'])->whereNumber('feeInvoice')->name('issue');
            Route::post('/{feeInvoice}/cancel', [FeeInvoiceController::class, 'cancel'])->whereNumber('feeInvoice')->name('cancel');
            Route::post('/{feeInvoice}/recalculate', [FeeInvoiceController::class, 'recalculate'])->whereNumber('feeInvoice')->name('recalculate');
            Route::get('/{feeInvoice}/pdf', [FeeInvoiceController::class, 'pdf'])->whereNumber('feeInvoice')->name('pdf');
        });

        // Fee structures — activate/deactivate
        Route::prefix('fee-structures')->name('fee-structures.')->group(function () {
            Route::post('/{feeStructure}/activate', [FeeStructureController::class, 'activate'])->whereNumber('feeStructure')->name('activate');
            Route::post('/{feeStructure}/deactivate', [FeeStructureController::class, 'deactivate'])->whereNumber('feeStructure')->name('deactivate');
        });

        // Expenses
        Route::prefix('expenses')->name('expenses.')->group(function () {
            Route::post('/{expense}/submit', [ExpenseController::class, 'submit'])->whereNumber('expense')->name('submit');
            Route::post('/{expense}/approve', [ExpenseController::class, 'approve'])->whereNumber('expense')->name('approve');
            Route::post('/{expense}/reject', [ExpenseController::class, 'reject'])->whereNumber('expense')->name('reject');
            Route::post('/{expense}/cancel', [ExpenseController::class, 'cancel'])->whereNumber('expense')->name('cancel');
        });

        // Refunds
        Route::prefix('refunds')->name('refunds.')->group(function () {
            Route::post('/{refund}/approve', [RefundController::class, 'approve'])->whereNumber('refund')->name('approve');
            Route::post('/{refund}/reject', [RefundController::class, 'reject'])->whereNumber('refund')->name('reject');
            Route::post('/{refund}/process', [RefundController::class, 'process'])->whereNumber('refund')->name('process');
            Route::post('/{refund}/cancel', [RefundController::class, 'cancel'])->whereNumber('refund')->name('cancel');
        });

        // Student credits
        Route::prefix('student-credits')->name('student-credits.')->group(function () {
            Route::post('/{studentCredit}/apply', [StudentCreditController::class, 'apply'])->whereNumber('studentCredit')->name('apply');
            Route::post('/{studentCredit}/cancel', [StudentCreditController::class, 'cancel'])->whereNumber('studentCredit')->name('cancel');
        });

        // Journal entries
        Route::prefix('journal-entries')->name('journal-entries.')->group(function () {
            Route::post('/{journalEntry}/post', [JournalEntryController::class, 'post'])->whereNumber('journalEntry')->name('post');
            Route::post('/{journalEntry}/reverse', [JournalEntryController::class, 'reverse'])->whereNumber('journalEntry')->name('reverse');
        });

        // Chart of accounts
        Route::prefix('chart-of-accounts')->name('chart-of-accounts.')->group(function () {
            Route::get('/{chartOfAccount}/balance', [ChartOfAccountController::class, 'balance'])->whereNumber('chartOfAccount')->name('balance');
        });

        // Financial accounts
        Route::prefix('financial-accounts')->name('financial-accounts.')->group(function () {
            Route::post('/{financialAccount}/set-default', [FinancialAccountController::class, 'setDefault'])->whereNumber('financialAccount')->name('set-default');
        });

        // Payment method toggler
        Route::post('payment-methods/{paymentMethod}/toggle', [PaymentMethodController::class, 'toggle'])
            ->whereNumber('paymentMethod')
            ->name('payment-methods.toggle');

        // General Ledger
        Route::prefix('ledger')->name('ledger.')->group(function () {
            Route::get('/', [GeneralLedgerController::class, 'index'])->name('index');
            Route::get('/{chartOfAccount}', [GeneralLedgerController::class, 'show'])->whereNumber('chartOfAccount')->name('show');
        });

        /*
        |-------------------------------------------------------------------
        | 5. RESOURCE ROUTES — registered LAST so numeric-constrained
        |    wildcards can never shadow static routes defined above.
        |-------------------------------------------------------------------
        */

        Route::resources([
            'academic-years' => AcademicYearController::class,
            'academic-periods' => AcademicPeriodController::class,
            'faculties' => FacultyController::class,
            'schools' => SchoolController::class,
            'departments' => DepartmentController::class,
            'programmes' => ProgrammeController::class,
            'courses' => CourseController::class,
            'units' => UnitController::class,
            'staff' => StaffController::class,
            'students' => StudentController::class,
            'grading-systems' => GradingSystemController::class,
            'grading-scales' => GradingScaleController::class,
            'grading-classifications' => GradingClassificationController::class,
            'streams' => StreamController::class,
            'classes' => ClassModelController::class,
            'class-streams' => ClassStreamController::class,
            'curricula' => CurriculumController::class,
            'pathways' => PathwayController::class,
            'subjects' => SubjectController::class,
            'exams' => ExamController::class,
            'fee-invoices' => FeeInvoiceController::class,
            'fee-structures' => FeeStructureController::class,
            'fee-categories' => FeeCategoryController::class,
            'expenses' => ExpenseController::class,
            'expense-categories' => ExpenseCategoryController::class,
            'vendors' => FinanceVendorController::class,
            'chart-of-accounts' => ChartOfAccountController::class,
            'financial-accounts' => FinancialAccountController::class,
            'payments' => PaymentController::class,
            'refunds' => RefundController::class,
            'student-credits' => StudentCreditController::class,
            'journal-entries' => JournalEntryController::class,
            'payment-methods' => PaymentMethodController::class,
        ]);

        /*
        |-------------------------------------------------------------------
        | 6. ATTACHABLE IMAGES — constrained ownerType, numeric IDs
        |-------------------------------------------------------------------
        */

        Route::prefix('{ownerType}')
            ->whereIn('ownerType', ['faculties', 'schools', 'departments', 'programmes', 'courses'])
            ->group(function () {
                Route::post('/{owner}/images', [SchoolImageController::class, 'store'])->whereNumber('owner')->name('images.store');
                Route::put('/{owner}/images/{schoolImage}', [SchoolImageController::class, 'update'])->whereNumber(['owner', 'schoolImage'])->name('images.update');
                Route::delete('/{owner}/images/{schoolImage}', [SchoolImageController::class, 'destroy'])->whereNumber(['owner', 'schoolImage'])->name('images.destroy');
            });

        /*
        |-------------------------------------------------------------------
        | 7. SYSTEM SETTINGS — resource routes
        |-------------------------------------------------------------------
        */

        Route::prefix('system-settings')->group(function () {
            Route::resources([
                'school-profile' => SchoolProfileController::class,
                'school-themes' => SchoolThemeController::class,
                'school-contacts' => SchoolContactController::class,
                'school-images' => SchoolImageController::class,
            ]);
        });
    });

    /*
    |-----------------------------------------------------------------------
    | Settings
    |-----------------------------------------------------------------------
    */

    require __DIR__ . '/settings.php';
});