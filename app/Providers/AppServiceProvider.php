<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\AcademicPeriod;
use App\Models\AcademicYear;
use App\Models\ChartOfAccount;
use App\Models\ClassModel;
use App\Models\ClassStream;
use App\Models\Course;
use App\Models\Curriculum;
use App\Models\Department;
use App\Models\Exam;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Faculty;
use App\Models\FeeCategory;
use App\Models\FeeInvoice;
use App\Models\FeeStructure;
use App\Models\FeeStructureItem;
use App\Models\FinanceVendor;
use App\Models\FinancialAccount;
use App\Models\GradingClassification;
use App\Models\GradingScale;
use App\Models\GradingSystem;
use App\Models\JournalEntry;
use App\Models\Pathway;
use App\Models\Payment;
use App\Models\PaymentMethod;
use App\Models\Programme;
use App\Models\Refund;
use App\Models\School;
use App\Models\Stream;
use App\Models\Student;
use App\Models\StudentCredit;
use App\Models\Subject;
use App\Models\Unit;
use App\Models\User;

use App\Policies\Tenant\AcademicPeriodPolicy;
use App\Policies\Tenant\AcademicYearPolicy;
use App\Policies\Tenant\ClassModelPolicy;
use App\Policies\Tenant\ClassStreamPolicy;
use App\Policies\Tenant\CoursePolicy;
use App\Policies\Tenant\CurriculumPolicy;
use App\Policies\Tenant\DepartmentPolicy;
use App\Policies\Tenant\ExamPolicy;
use App\Policies\Tenant\FacultyPolicy;
use App\Policies\Tenant\GradingClassificationPolicy;
use App\Policies\Tenant\GradingScalePolicy;
use App\Policies\Tenant\GradingSystemPolicy;
use App\Policies\Tenant\PathwayPolicy;
use App\Policies\Tenant\ProgrammePolicy;
use App\Policies\Tenant\SchoolPolicy;
use App\Policies\Tenant\StreamPolicy;
use App\Policies\Tenant\StudentPolicy;
use App\Policies\Tenant\SubjectPolicy;
use App\Policies\Tenant\UnitPolicy;
use App\Policies\Tenant\UserPolicy;

use App\Policies\Tenant\Finance\ChartOfAccountPolicy;
use App\Policies\Tenant\Finance\ExpenseCategoryPolicy;
use App\Policies\Tenant\Finance\ExpensePolicy;
use App\Policies\Tenant\Finance\FeeCategoryPolicy;
use App\Policies\Tenant\Finance\FeeInvoicePolicy;
use App\Policies\Tenant\Finance\FeeStructureItemPolicy;
use App\Policies\Tenant\Finance\FeeStructurePolicy;
use App\Policies\Tenant\Finance\FinanceVendorPolicy;
use App\Policies\Tenant\Finance\FinancialAccountPolicy;
use App\Policies\Tenant\Finance\JournalEntryPolicy;
use App\Policies\Tenant\Finance\PaymentPolicy;
use App\Policies\Tenant\Finance\PaymentMethodPolicy;
use App\Policies\Tenant\Finance\RefundPolicy;
use App\Policies\Tenant\Finance\StudentCreditPolicy;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Model → Policy map used by {@see registerPolicies()}.
     *
     * @var array<class-string, class-string>
     */
    protected array $policies = [
            /* --------------------------------------------------------------
            | Org hierarchy / academics
            |-------------------------------------------------------------- */
        AcademicPeriod::class => AcademicPeriodPolicy::class,
        AcademicYear::class => AcademicYearPolicy::class,
        ClassModel::class => ClassModelPolicy::class,
        ClassStream::class => ClassStreamPolicy::class,
        Course::class => CoursePolicy::class,
        Curriculum::class => CurriculumPolicy::class,
        Department::class => DepartmentPolicy::class,
        Exam::class => ExamPolicy::class,
        Faculty::class => FacultyPolicy::class,
        GradingClassification::class => GradingClassificationPolicy::class,
        GradingScale::class => GradingScalePolicy::class,
        GradingSystem::class => GradingSystemPolicy::class,
        Pathway::class => PathwayPolicy::class,
        Programme::class => ProgrammePolicy::class,
        School::class => SchoolPolicy::class,
        Stream::class => StreamPolicy::class,
        Subject::class => SubjectPolicy::class,
        Unit::class => UnitPolicy::class,

            /* --------------------------------------------------------------
             | People
             |-------------------------------------------------------------- */
        Student::class => StudentPolicy::class,
        User::class => UserPolicy::class,

            /* --------------------------------------------------------------
             | Finance (tenant-scoped policies)
             |-------------------------------------------------------------- */
        ChartOfAccount::class => ChartOfAccountPolicy::class,
        Expense::class => ExpensePolicy::class,
        ExpenseCategory::class => ExpenseCategoryPolicy::class,
        FeeCategory::class => FeeCategoryPolicy::class,
        FeeInvoice::class => FeeInvoicePolicy::class,
        FeeStructure::class => FeeStructurePolicy::class,
        FeeStructureItem::class => FeeStructureItemPolicy::class,
        FinanceVendor::class => FinanceVendorPolicy::class,
        FinancialAccount::class => FinancialAccountPolicy::class,
        JournalEntry::class => JournalEntryPolicy::class,
        Payment::class => PaymentPolicy::class,
        PaymentMethod::class => PaymentMethodPolicy::class,
        Refund::class => RefundPolicy::class,
        StudentCredit::class => StudentCreditPolicy::class,
    ];

    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureMorphMap();
        $this->registerPolicies();
        JsonResource::withoutWrapping();
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(
            fn(): ?Password => app()->isProduction()
                ? Password::min(12)
                    ->mixedCase()
                    ->letters()
                    ->numbers()
                    ->symbols()
                    ->uncompromised()
                : null,
        );
    }

    /**
     * Map the short markable_type strings stored in exam_mark_items to
     * their model classes so morphTo() / morphMany() resolve correctly.
     */
    protected function configureMorphMap(): void
    {
        Relation::morphMap([
            'subject' => Subject::class,
            'unit' => Unit::class,
            'course' => Course::class,
        ]);
    }

    /**
     * Register all model policies from the `$policies` map.
     */
    protected function registerPolicies(): void
    {
        foreach ($this->policies as $model => $policy) {
            Gate::policy($model, $policy);
        }
    }
}