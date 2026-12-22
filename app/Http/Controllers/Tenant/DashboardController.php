<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\AcademicPeriod;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\ClassStream;
use App\Models\Course;
use App\Models\Exam;
use App\Models\ExamMark;
use App\Models\FeeInvoice;
use App\Models\Payment;
use App\Models\Programme;
use App\Models\Refund;
use App\Models\SchoolImage;
use App\Models\Student;
use App\Models\StudentClassEnrolment;
use App\Models\Subject;
use App\Models\Unit;
use App\Models\User;
use App\Support\Institution\InstitutionContext;
use App\Support\Modules\ModuleRegistry;
use App\Support\Modules\TenantModules;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $tenant = tenancy()->tenant;

        abort_unless($user && $tenant, 500, 'Tenant or user not resolved.');

        $role = $user->roles()->orderBy('name')->first();
        abort_unless($role, 403, 'User has no assigned role.');

        $level = InstitutionContext::level();
        $folder = InstitutionContext::folder();
        $isSchool = InstitutionContext::isSchool();
        $isTertiary = InstitutionContext::isTertiary();

        $modules = TenantModules::map();

        $page = sprintf('%s/dashboards/%s', $folder, $role->name);

        $props = match ($role->name) {
            User::ROLE_ADMIN => $this->adminProps($modules),
            User::ROLE_FINANCE => $this->financeProps($modules),
            User::ROLE_STUDENT => $this->studentProps($user, $modules),
            User::ROLE_PARENT => $this->parentProps($user, $modules),
            User::ROLE_TEACHER,
            User::ROLE_LECTURER,
            User::ROLE_PROFESSOR => $this->teachingProps($user, $modules),
            User::ROLE_REGISTRAR,
            User::ROLE_ADMISSIONS_OFFICER => $this->registrarProps($modules),
            User::ROLE_HOD => $this->hodProps($user, $modules),
            User::ROLE_LIBRARIAN => $this->librarianProps($modules),
            User::ROLE_HR_MANAGER => $this->hrProps($modules),
            User::ROLE_TRANSPORT_MANAGER => $this->transportProps($modules),
            User::ROLE_HOSTEL_MANAGER,
            User::ROLE_BOARDING_MASTER => $this->hostelProps($modules),
            default => [],
        };

        return Inertia::render($page, array_merge([
            'role' => $role->name,
            'institution_level' => $level,
            'institution_folder' => $folder,
            'is_school_level' => $isSchool,
            'is_tertiary_level' => $isTertiary,
            'modules' => $modules,
            'institution' => [
                'name' => $tenant->name,
                'type' => $tenant->institution_type,
                'logo_url' => $tenant->logo_url ?? null,
                'banner_url' => $this->bannerUrl(),
            ],
            'user' => [
                'name' => $user->full_name,
                'email' => $user->email,
                'avatar_url' => $user->avatar_url,
                'role_label' => $user->primaryRoleLabel(),
            ],
        ], $props));
    }

    /* -----------------------------------------------------------------
     | Guards
     |-----------------------------------------------------------------*/

    private function safe(callable $fn, mixed $default = null): mixed
    {
        try {
            return $fn();
        } catch (\Throwable $e) {
            report($e);
            return $default;
        }
    }

    private function when(string $module, callable $fn, mixed $default = null): mixed
    {
        return TenantModules::has($module)
            ? $this->safe($fn, $default)
            : $default;
    }

    private function withModule(string $module, array $modules): bool
    {
        return (bool) ($modules[$module] ?? false);
    }

    private function activeStudentCount(): int
    {
        return Student::query()->where('student_status', 'active')->count();
    }

    /**
     * Current banner image URL — used as the salutation card background.
     * Respects SchoolImage scopes: currentlyVisible + ofType('banner') + ordered.
     */
    private function bannerUrl(): ?string
    {
        return $this->safe(function (): ?string {
            $image = SchoolImage::query()
                ->ofType('banner')
                ->currentlyVisible()
                ->ordered()
                ->first();

            return $image?->url;
        });
    }

    /* -----------------------------------------------------------------
     | Admin
     |-----------------------------------------------------------------*/

    private function adminProps(array $modules): array
    {
        $isSchool = InstitutionContext::isSchool();
        $isTertiary = InstitutionContext::isTertiary();

        $hasAcademics = $this->withModule(ModuleRegistry::ACADEMICS, $modules);
        $hasExams = $this->withModule(ModuleRegistry::EXAMS, $modules);
        $hasFinance = $this->withModule(ModuleRegistry::FINANCE, $modules);

        $currentYear = $hasAcademics
            ? $this->safe(fn() => AcademicYear::getCurrent()?->only(['id', 'name', 'code']))
            : null;
        $currentPeriod = $hasAcademics
            ? $this->safe(fn() => AcademicPeriod::getCurrent()?->only(['id', 'name', 'code']))
            : null;

        /* ---- Stats --------------------------------------------------- */

        // Base counts — one batch per table where possible
        $stats = [
            'students' => $hasAcademics ? $this->safe(fn() => Student::count(), 0) : 0,
            'active_students' => $hasAcademics ? $this->safe(fn() => $this->activeStudentCount(), 0) : 0,
            'staff' => $this->safe(fn() => User::staff()->count(), 0),
            'teaching' => $this->safe(fn() => User::teaching()->count(), 0),
            'active' => $this->safe(fn() => User::staff()->active()->count(), 0),
            'exams' => $hasExams ? $this->safe(fn() => Exam::active()->count(), 0) : 0,
            'new_this_month' => $hasAcademics
                ? $this->safe(fn() => Student::whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)->count(), 0)
                : 0,
        ];

        // School-level
        if ($isSchool) {
            $stats['classes'] = $hasAcademics ? $this->safe(fn() => ClassModel::active()->count(), 0) : 0;
            $stats['streams'] = $hasAcademics ? $this->safe(fn() => ClassStream::active()->count(), 0) : 0;
            $stats['subjects'] = $hasAcademics ? $this->safe(fn() => Subject::active()->count(), 0) : 0;
        }

        // Tertiary-level
        if ($isTertiary) {
            $stats['programmes'] = $hasAcademics ? $this->safe(fn() => Programme::active()->count(), 0) : 0;
            $stats['courses'] = $hasAcademics ? $this->safe(fn() => Course::count(), 0) : 0;
            $stats['units'] = $hasAcademics ? $this->safe(fn() => Unit::count(), 0) : 0;
        }

        /* ---- Finance ------------------------------------------------ */

        $finance = $hasFinance
            ? $this->financeSummary()
            : ['invoiced' => 0.0, 'collected' => 0.0, 'outstanding' => 0.0, 'available' => false];

        $outstandingBreakdown = $hasFinance
            ? $this->safe(fn() => $this->outstandingBreakdown(), [])
            : [];

        $feeTrend = $hasFinance
            ? $this->safe(fn() => $this->feeCollectionTrend(), [])
            : [];

        $recentPayments = $hasFinance
            ? $this->safe(fn() => $this->recentPayments(), [])
            : [];

        /* ---- Academics --------------------------------------------- */

        $enrolmentTrend = $hasAcademics
            ? $this->safe(fn() => $this->enrolmentTrend(), [])
            : [];

        $genderBreakdown = $hasAcademics
            ? $this->safe(fn() => $this->genderBreakdown(), [])
            : [];

        return [
            'stats' => $stats,
            'finance' => $finance,
            'currentYear' => $currentYear,
            'currentPeriod' => $currentPeriod,
            'enrolmentTrend' => $enrolmentTrend,
            'feeTrend' => $feeTrend,
            'recentPayments' => $recentPayments,
            'genderBreakdown' => $genderBreakdown,
            'outstandingBreakdown' => $outstandingBreakdown,
            'alerts' => $this->alerts($modules),
        ];
    }

    /* -----------------------------------------------------------------
     | Aggregates (optimized)
     |-----------------------------------------------------------------*/

    private function financeSummary(): array
    {
        $row = $this->safe(fn() => FeeInvoice::query()
            ->selectRaw('COALESCE(SUM(total), 0) as invoiced, COALESCE(SUM(balance), 0) as outstanding')
            ->first());

        $collected = $this->safe(fn() => (float) Payment::confirmed()->sum('amount'), 0.0);

        return [
            'invoiced' => (float) ($row->invoiced ?? 0),
            'collected' => (float) $collected,
            'outstanding' => (float) ($row->outstanding ?? 0),
            'available' => true,
        ];
    }

    /**
     * Aggregated outstanding buckets in one query.
     */
    private function outstandingBreakdown(): array
    {
        $now = now()->toDateString();

        $rows = FeeInvoice::query()
            ->selectRaw("
                COUNT(*) as total_count,
                COALESCE(SUM(balance), 0) as total_outstanding,
                SUM(CASE WHEN balance > 0 AND due_date IS NOT NULL AND due_date < ? AND status NOT IN ('draft','cancelled','paid') THEN 1 ELSE 0 END) as overdue_count,
                COALESCE(SUM(CASE WHEN balance > 0 AND due_date IS NOT NULL AND due_date < ? AND status NOT IN ('draft','cancelled','paid') THEN balance ELSE 0 END), 0) as overdue_amount,
                SUM(CASE WHEN status = 'partially_paid' THEN 1 ELSE 0 END) as partially_paid_count,
                COALESCE(SUM(CASE WHEN status = 'partially_paid' THEN balance ELSE 0 END), 0) as partially_paid,
                SUM(CASE WHEN status = 'issued' AND balance > 0 THEN 1 ELSE 0 END) as unpaid_issued_count,
                COALESCE(SUM(CASE WHEN status = 'issued' AND balance > 0 THEN balance ELSE 0 END), 0) as unpaid_issued
            ", [$now, $now])
            ->where('balance', '>', 0)
            ->first();

        return [
            'total_outstanding' => (float) ($rows->total_outstanding ?? 0),
            'overdue_amount' => (float) ($rows->overdue_amount ?? 0),
            'overdue_count' => (int) ($rows->overdue_count ?? 0),
            'partially_paid' => (float) ($rows->partially_paid ?? 0),
            'partially_paid_count' => (int) ($rows->partially_paid_count ?? 0),
            'unpaid_issued' => (float) ($rows->unpaid_issued ?? 0),
            'unpaid_issued_count' => (int) ($rows->unpaid_issued_count ?? 0),
        ];
    }

    private function recentPayments(): array
    {
        return Payment::confirmed()
            ->with('student.user:id,first_name,last_name')
            ->latest('paid_at')
            ->limit(6)
            ->get()
            ->map(fn(Payment $p) => [
                'id' => $p->id,
                'receipt_number' => $p->receipt_number,
                'student' => trim(($p->student?->user?->first_name ?? '') . ' ' . ($p->student?->user?->last_name ?? '')),
                'amount' => (float) $p->amount,
                'method' => $p->payment_method,
                'paid_at' => $p->paid_at?->toIso8601String(),
            ])
            ->all();
    }

    private function genderBreakdown(): array
    {
        return Student::query()
            ->join('users', 'users.id', '=', 'students.user_id')
            ->selectRaw("COALESCE(NULLIF(users.gender, ''), 'unknown') as gender, COUNT(*) as count")
            ->groupBy('gender')
            ->pluck('count', 'gender')
            ->all();
    }

    private function enrolmentTrend(): array
    {
        return collect(range(5, 0))->map(function (int $i) {
            $month = Carbon::now()->subMonths($i);
            return [
                'label' => $month->format('M'),
                'value' => Student::whereYear('created_at', $month->year)
                    ->whereMonth('created_at', $month->month)
                    ->count(),
            ];
        })->all();
    }

    private function feeCollectionTrend(): array
    {
        return collect(range(5, 0))->map(function (int $i) {
            $month = Carbon::now()->subMonths($i);
            return [
                'label' => $month->format('M'),
                'collected' => (float) Payment::confirmed()
                    ->whereYear('paid_at', $month->year)
                    ->whereMonth('paid_at', $month->month)
                    ->sum('amount'),
                'invoiced' => (float) FeeInvoice::whereYear('created_at', $month->year)
                    ->whereMonth('created_at', $month->month)
                    ->sum('total'),
            ];
        })->all();
    }

    /* -----------------------------------------------------------------
     | Finance role
     |-----------------------------------------------------------------*/

    private function financeProps(array $modules): array
    {
        if (!$this->withModule(ModuleRegistry::FINANCE, $modules)) {
            return [
                'moduleDisabled' => true,
                'finance' => null,
                'byMethod' => [],
                'feeTrend' => [],
                'recentInvoices' => [],
                'recentPayments' => [],
                'outstandingBreakdown' => [],
            ];
        }

        $today = Carbon::today();

        return [
            'moduleDisabled' => false,
            'finance' => [
                'invoiced' => (float) FeeInvoice::sum('total'),
                'collected' => (float) Payment::confirmed()->sum('amount'),
                'outstanding' => (float) FeeInvoice::where('balance', '>', 0)->sum('balance'),
                'overdue' => (float) FeeInvoice::overdue()->sum('balance'),
                'today_collections' => (float) Payment::confirmed()->whereDate('paid_at', $today)->sum('amount'),
                'this_month' => (float) Payment::confirmed()
                    ->whereMonth('paid_at', $today->month)
                    ->whereYear('paid_at', $today->year)
                    ->sum('amount'),
            ],
            'byMethod' => $this->safe(fn() => Payment::confirmed()
                ->selectRaw('payment_method, SUM(amount) as total, COUNT(*) as count')
                ->groupBy('payment_method')
                ->get()
                ->map(fn($r) => [
                    'method' => $r->payment_method,
                    'total' => (float) $r->total,
                    'count' => (int) $r->count,
                ])
                ->all(), []),
            'feeTrend' => $this->safe(fn() => $this->feeCollectionTrend(), []),
            'outstandingBreakdown' => $this->safe(fn() => $this->outstandingBreakdown(), []),
            'recentInvoices' => $this->safe(fn() => FeeInvoice::with('student.user:id,first_name,last_name')
                ->latest()
                ->limit(8)
                ->get()
                ->map(fn(FeeInvoice $i) => [
                    'id' => $i->id,
                    'invoice_number' => $i->invoice_number,
                    'student' => trim(($i->student?->user?->first_name ?? '') . ' ' . ($i->student?->user?->last_name ?? '')),
                    'total' => (float) $i->total,
                    'balance' => (float) $i->balance,
                    'status' => $i->status,
                    'due_date' => $i->due_date?->toDateString(),
                ])
                ->all(), []),
            'recentPayments' => $this->safe(fn() => $this->recentPayments(), []),
        ];
    }

    /* -----------------------------------------------------------------
     | Student
     |-----------------------------------------------------------------*/

    private function studentProps(User $user, array $modules): array
    {
        $isSchool = InstitutionContext::isSchool();
        $isTertiary = InstitutionContext::isTertiary();

        $student = $this->safe(fn() => $user->student()->first());

        if (!$student) {
            return ['student' => null];
        }

        $financeEnabled = $this->withModule(ModuleRegistry::FINANCE, $modules);

        $finance = $financeEnabled
            ? [
                'invoiced' => (float) FeeInvoice::where('student_id', $student->id)->sum('total'),
                'paid' => (float) Payment::confirmed()->where('student_id', $student->id)->sum('amount'),
                'balance' => (float) FeeInvoice::where('student_id', $student->id)->where('balance', '>', 0)->sum('balance'),
                'available' => true,
            ]
            : ['invoiced' => 0.0, 'paid' => 0.0, 'balance' => 0.0, 'available' => false];

        $recentMarks = $this->withModule(ModuleRegistry::EXAMS, $modules)
            ? $this->safe(fn() => $student->examMarks()
                ->with('exam:id,name,code,exam_type')
                ->latest()
                ->limit(6)
                ->get()
                ->map(fn($m) => [
                    'id' => $m->id,
                    'exam' => $m->exam?->name,
                    'exam_type' => $m->exam?->exam_type,
                    'percentage' => $m->percentage,
                    'grade' => $m->grade,
                    'position' => $m->position,
                    'class_size' => $m->class_size,
                    'status' => $m->status,
                ])
                ->all(), [])
            : [];

        $class = null;
        $programme = null;

        if ($isSchool && $this->withModule(ModuleRegistry::ACADEMICS, $modules)) {
            $class = $this->safe(fn() => $student->classEnrolments()
                ->whereIn('status', ['enrolled', 'repeated'])
                ->with('class')
                ->first()?->class?->only(['id', 'name', 'code']));
        }

        if ($isTertiary && $this->withModule(ModuleRegistry::ACADEMICS, $modules)) {
            $programme = $this->safe(fn() => $student->programmeEnrolments()
                ->whereIn('status', ['enrolled', 'deferred'])
                ->with('programme')
                ->first()?->programme?->only(['id', 'name', 'code']));
        }

        return [
            'student' => [
                'id' => $student->id,
                'admission_number' => $student->admission_number,
                'student_status' => $student->student_status,
                'class' => $class,
                'programme' => $programme,
            ],
            'finance' => $finance,
            'recentMarks' => $recentMarks,
            'currentYear' => $this->withModule(ModuleRegistry::ACADEMICS, $modules)
                ? $this->safe(fn() => AcademicYear::getCurrent()?->only(['id', 'name', 'code']))
                : null,
        ];
    }

    /* -----------------------------------------------------------------
     | Parent
     |-----------------------------------------------------------------*/

    private function parentProps(User $user, array $modules): array
    {
        $financeEnabled = $this->withModule(ModuleRegistry::FINANCE, $modules);
        $examsEnabled = $this->withModule(ModuleRegistry::EXAMS, $modules);

        $wards = $this->safe(fn() => $user->wards()
            ->with('user:id,first_name,last_name')
            ->get()
            ->map(function (Student $s) use ($financeEnabled, $examsEnabled) {
                $balance = $financeEnabled
                    ? (float) FeeInvoice::where('student_id', $s->id)->where('balance', '>', 0)->sum('balance')
                    : null;

                $avg = $examsEnabled
                    ? round((float) $s->examMarks()->avg('percentage'), 1)
                    : null;

                return [
                    'id' => $s->id,
                    'name' => trim(($s->user?->first_name ?? '') . ' ' . ($s->user?->last_name ?? '')),
                    'admission_number' => $s->admission_number,
                    'balance' => $balance,
                    'average_score' => $avg,
                ];
            })
            ->all(), []);

        return [
            'wards' => $wards,
            'total_ward_balance' => collect($wards)->sum(fn($w) => (float) ($w['balance'] ?? 0)),
            'average_score' => $wards
                ? round(collect($wards)->avg(fn($w) => (float) ($w['average_score'] ?? 0)), 1)
                : null,
        ];
    }

    /* -----------------------------------------------------------------
     | Teaching staff
     |-----------------------------------------------------------------*/

    private function teachingProps(User $user, array $modules): array
    {
        $teacher = $this->safe(fn() => $user->teacher);

        $assignments = $teacher && $this->withModule(ModuleRegistry::ACADEMICS, $modules)
            ? $this->safe(fn() => $teacher->subjectAssignments()
                ->with(['subject:id,name,code', 'class:id,name,code'])
                ->get()
                ->map(fn($a) => [
                    'id' => $a->id,
                    'subject' => $a->subject?->only(['id', 'name', 'code']),
                    'class' => $a->class?->only(['id', 'name', 'code']),
                ])
                ->all(), [])
            : [];

        $upcomingExams = $this->withModule(ModuleRegistry::EXAMS, $modules)
            ? $this->safe(fn() => Exam::active()
                ->orderBy('start_date')
                ->limit(5)
                ->get()
                ->map(fn(Exam $e) => [
                    'id' => $e->id,
                    'name' => $e->name,
                    'code' => $e->code,
                    'exam_type' => $e->exam_type,
                    'status' => $e->status,
                    'start_date' => $e->start_date?->toDateString(),
                    'end_date' => $e->end_date?->toDateString(),
                ])
                ->all(), [])
            : [];

        $pendingMarks = $this->withModule(ModuleRegistry::EXAMS, $modules)
            ? $this->safe(fn() => ExamMark::where('status', 'draft')->count(), 0)
            : 0;

        return [
            'teacher' => $teacher ? [
                'id' => $teacher->id,
                'employee_number' => $teacher->employee_number ?? null,
            ] : null,
            'assignments' => $assignments,
            'assignments_count' => count($assignments),
            'upcomingExams' => $upcomingExams,
            'upcoming_exams_count' => count($upcomingExams),
            'pendingMarks' => $pendingMarks,
        ];
    }

    /* -----------------------------------------------------------------
     | Registrar / Admissions
     |-----------------------------------------------------------------*/

    private function registrarProps(array $modules): array
    {
        $today = Carbon::today();
        $isSchool = InstitutionContext::isSchool();
        $isTertiary = InstitutionContext::isTertiary();

        $stats = [
            'students' => $this->when(ModuleRegistry::ACADEMICS, fn() => Student::count(), 0),
            'new_this_month' => $this->when(ModuleRegistry::ACADEMICS, fn() => Student::whereMonth('created_at', $today->month)
                ->whereYear('created_at', $today->year)->count(), 0),
            'active_students' => $this->when(ModuleRegistry::ACADEMICS, fn() => $this->activeStudentCount(), 0),
        ];

        if ($isSchool) {
            $stats['classes'] = $this->when(ModuleRegistry::ACADEMICS, fn() => ClassModel::active()->count(), 0);
            $stats['streams'] = $this->when(ModuleRegistry::ACADEMICS, fn() => ClassStream::active()->count(), 0);
        }

        if ($isTertiary) {
            $stats['programmes'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Programme::active()->count(), 0);
            $stats['courses'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Course::count(), 0);
        }

        return [
            'stats' => $stats,
            'recentStudents' => $this->withModule(ModuleRegistry::ACADEMICS, $modules)
                ? $this->safe(fn() => Student::with('user:id,first_name,last_name')
                    ->latest()
                    ->limit(8)
                    ->get()
                    ->map(fn(Student $s) => [
                        'id' => $s->id,
                        'admission_number' => $s->admission_number,
                        'name' => trim(($s->user?->first_name ?? '') . ' ' . ($s->user?->last_name ?? '')),
                        'created_at' => $s->created_at?->toDateString(),
                    ])
                    ->all(), [])
                : [],
        ];
    }

    /* -----------------------------------------------------------------
     | HOD
     |-----------------------------------------------------------------*/

    private function hodProps(User $user, array $modules): array
    {
        $isSchool = InstitutionContext::isSchool();
        $isTertiary = InstitutionContext::isTertiary();

        $stats = [
            'teachers' => $this->safe(fn() => User::teaching()->count(), 0),
        ];

        if ($isSchool) {
            $stats['subjects'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Subject::active()->count(), 0);
            $stats['classes'] = $this->when(ModuleRegistry::ACADEMICS, fn() => ClassModel::active()->count(), 0);
        }

        if ($isTertiary) {
            $stats['units'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Unit::count(), 0);
            $stats['programmes'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Programme::active()->count(), 0);
        }

        return [
            'stats' => $stats,
            'department_id' => $this->safe(fn() => $user->teacher?->department_id),
        ];
    }

    /* -----------------------------------------------------------------
     | Other roles
     |-----------------------------------------------------------------*/

    private function librarianProps(array $modules): array
    {
        if (!$this->withModule(ModuleRegistry::LIBRARY, $modules)) {
            return ['moduleDisabled' => true, 'stats' => null];
        }

        return [
            'moduleDisabled' => false,
            'stats' => [
                'books' => $this->safe(fn() => DB::connection('tenant')->table('library_books')->count(), 0),
                'loans' => $this->safe(fn() => DB::connection('tenant')->table('library_loans')->whereNull('returned_at')->count(), 0),
                'overdue' => $this->safe(fn() => DB::connection('tenant')->table('library_loans')
                    ->whereNull('returned_at')
                    ->where('due_at', '<', now())
                    ->count(), 0),
            ],
        ];
    }

    private function hrProps(array $modules): array
    {
        return [
            'moduleDisabled' => !$this->withModule(ModuleRegistry::HR, $modules),
            'stats' => [
                'staff' => $this->safe(fn() => User::staff()->count(), 0),
                'teaching' => $this->safe(fn() => User::teaching()->count(), 0),
                'active' => $this->safe(fn() => User::staff()->active()->count(), 0),
            ],
        ];
    }

    private function transportProps(array $modules): array
    {
        if (!$this->withModule(ModuleRegistry::TRANSPORT, $modules)) {
            return ['moduleDisabled' => true, 'stats' => null];
        }

        return [
            'moduleDisabled' => false,
            'stats' => [
                'routes' => $this->safe(fn() => DB::connection('tenant')->table('transport_routes')->count(), 0),
                'vehicles' => $this->safe(fn() => DB::connection('tenant')->table('vehicles')->count(), 0),
                'assignments' => $this->safe(fn() => DB::connection('tenant')->table('student_transport_assignments')
                    ->where('is_active', true)->count(), 0),
            ],
        ];
    }

    private function hostelProps(array $modules): array
    {
        if (!$this->withModule(ModuleRegistry::HOSTEL, $modules)) {
            return ['moduleDisabled' => true, 'stats' => null];
        }

        return [
            'moduleDisabled' => false,
            'stats' => [
                'hostels' => $this->safe(fn() => DB::connection('tenant')->table('hostels')->count(), 0),
                'rooms' => $this->safe(fn() => DB::connection('tenant')->table('hostel_rooms')->count(), 0),
                'occupied' => $this->safe(fn() => DB::connection('tenant')->table('hostel_allocations')
                    ->where('is_active', true)->count(), 0),
            ],
        ];
    }

    /* -----------------------------------------------------------------
     | Alerts — level-aware
     |-----------------------------------------------------------------*/

    private function alerts(array $modules): array
    {
        $alerts = [];

        if ($this->withModule(ModuleRegistry::FINANCE, $modules)) {
            $overdue = $this->safe(fn() => FeeInvoice::overdue()->count(), 0);
            if ($overdue > 0) {
                $alerts[] = [
                    'type' => 'warning',
                    'title' => 'Overdue invoices',
                    'message' => "{$overdue} invoice(s) are past due.",
                    'href' => '/finance/invoices?status=overdue',
                ];
            }

            $pendingRefunds = $this->safe(fn() => Refund::pending()->count(), 0);
            if ($pendingRefunds > 0) {
                $alerts[] = [
                    'type' => 'info',
                    'title' => 'Pending refunds',
                    'message' => "{$pendingRefunds} refund request(s) awaiting approval.",
                    'href' => '/finance/refunds?status=pending',
                ];
            }
        }

        if ($this->withModule(ModuleRegistry::EXAMS, $modules)) {
            $draft = $this->safe(fn() => ExamMark::where('status', 'draft')->count(), 0);
            if ($draft > 0) {
                $alerts[] = [
                    'type' => 'info',
                    'title' => 'Pending marks entry',
                    'message' => "{$draft} exam mark(s) still in draft.",
                    'href' => '/exams/marks?status=draft',
                ];
            }
        }

        if (InstitutionContext::isSchool() && $this->withModule(ModuleRegistry::ACADEMICS, $modules)) {
            $cbcMissingPathway = $this->safe(fn() => StudentClassEnrolment::query()
                ->whereIn('status', ['enrolled', 'repeated'])
                ->whereNull('pathway_id')
                ->whereHas('class.curriculum', fn($q) => $q->whereRaw('UPPER(code) = ?', ['CBC']))
                ->count(), 0);

            if ($cbcMissingPathway > 0) {
                $alerts[] = [
                    'type' => 'danger',
                    'title' => 'CBC students missing pathway',
                    'message' => "{$cbcMissingPathway} CBC student(s) have no pathway assigned.",
                    'href' => '/students?missing_pathway=1',
                ];
            }
        }

        return $alerts;
    }
}