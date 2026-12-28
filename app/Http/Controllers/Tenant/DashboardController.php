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
use App\Support\DashboardRegistry;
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

        // Dashboard key => props builder.
        // Multiple roles share a key, so this map is smaller than a role map.
        $dashboardBuilders = [
            'admin' => fn() => $this->adminProps($modules),
            'finance' => fn() => $this->financeProps($modules),
            'student' => fn() => $this->studentProps($user, $modules),
            'parent' => fn() => $this->parentProps($user, $modules),
            'teaching' => fn() => $this->teachingProps($user, $modules),
            'admissions' => fn() => $this->admissionsProps($modules),
            'hod' => fn() => $this->hodProps($user, $modules),
            'librarian' => fn() => $this->librarianProps($modules),
            'hr' => fn() => $this->hrProps($modules),
            'transport' => fn() => $this->transportProps($modules),
            'hostel' => fn() => $this->hostelProps($modules),
        ];

        $dashboardKey = DashboardRegistry::dashboardFor($role->name);
        abort_unless(
            $dashboardKey !== null && isset($dashboardBuilders[$dashboardKey]),
            403,
            'No dashboard is configured for this role.'
        );

        $page = sprintf('common/dashboards/%s', $dashboardKey);
        $props = $dashboardBuilders[$dashboardKey]();

        return Inertia::render($page, array_merge([
            'role' => $role->name,
            'dashboard' => $dashboardKey,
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

    private function withModule(string $module, array $modules): bool
    {
        return (bool) ($modules[$module] ?? false);
    }

    /**
     * Run a callback only when the module is enabled; otherwise return default.
     * Uses the same $modules snapshot as withModule() so the whole request is consistent.
     */
    private function when(string $module, callable $fn, array $modules, mixed $default = null): mixed
    {
        return $this->withModule($module, $modules)
            ? $this->safe($fn, $default)
            : $default;
    }

    private function activeStudentCount(): int
    {
        return Student::query()->where('student_status', 'active')->count();
    }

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

    /**
     * Folder-prefixed absolute path, e.g. folderPath('/finance/invoices').
     */
    private function folderPath(string $path): string
    {
        $folder = trim(InstitutionContext::folder(), '/');
        $path = '/' . ltrim($path, '/');
        return $folder === '' ? $path : '/' . $folder . $path;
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
        $hasHR = $this->withModule(ModuleRegistry::HR, $modules);

        $currentYear = $hasAcademics
            ? $this->safe(fn() => AcademicYear::getCurrent()?->only(['id', 'name', 'code']))
            : null;
        $currentPeriod = $hasAcademics
            ? $this->safe(fn() => AcademicPeriod::getCurrent()?->only(['id', 'name', 'code']))
            : null;

        /* ---- Stats --------------------------------------------------- */

        $stats = [
            'students' => $hasAcademics ? $this->safe(fn() => Student::count(), 0) : 0,
            'active_students' => $hasAcademics ? $this->safe(fn() => $this->activeStudentCount(), 0) : 0,
            'staff' => $hasHR ? $this->safe(fn() => User::staff()->count(), 0) : 0,
            'teaching' => $hasHR ? $this->safe(fn() => User::teaching()->count(), 0) : 0,
            'active' => $hasHR ? $this->safe(fn() => User::staff()->active()->count(), 0) : 0,
            'exams' => $hasExams ? $this->safe(fn() => Exam::active()->count(), 0) : 0,
            'new_this_month' => $hasAcademics
                ? $this->safe(fn() => Student::whereBetween('created_at', [
                    now()->startOfMonth(),
                    now()->endOfMonth(),
                ])->count(), 0)
                : 0,
        ];

        if ($isSchool) {
            $stats['classes'] = $hasAcademics ? $this->safe(fn() => ClassModel::active()->count(), 0) : 0;
            $stats['streams'] = $hasAcademics ? $this->safe(fn() => ClassStream::active()->count(), 0) : 0;
            $stats['subjects'] = $hasAcademics ? $this->safe(fn() => Subject::active()->count(), 0) : 0;
        }

        if ($isTertiary) {
            $stats['programmes'] = $hasAcademics ? $this->safe(fn() => Programme::active()->count(), 0) : 0;
            $stats['courses'] = $hasAcademics ? $this->safe(fn() => Course::count(), 0) : 0;
            $stats['units'] = $hasAcademics ? $this->safe(fn() => Unit::count(), 0) : 0;
        }

        // Level-normalized summary for the salutation card / stat cards.
        $levelStats = $isTertiary
            ? [
                ['label' => 'Programmes', 'value' => $stats['programmes'] ?? 0],
                ['label' => 'Courses', 'value' => $stats['courses'] ?? 0],
                ['label' => 'Units', 'value' => $stats['units'] ?? 0],
            ]
            : [
                ['label' => 'Classes', 'value' => $stats['classes'] ?? 0],
                ['label' => 'Streams', 'value' => $stats['streams'] ?? 0],
                ['label' => 'Subjects', 'value' => $stats['subjects'] ?? 0],
            ];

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
            'levelStats' => $levelStats,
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
            ->whereNotIn('status', ['draft', 'cancelled'])
            ->selectRaw('
                COALESCE(SUM(total), 0) as invoiced,
                COALESCE(SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END), 0) as outstanding
            ')
            ->first());

        $collected = $this->safe(fn() => (float) Payment::confirmed()->sum('amount'), 0.0);

        return [
            'invoiced' => (float) ($row->invoiced ?? 0),
            'collected' => (float) $collected,
            'outstanding' => (float) ($row->outstanding ?? 0),
            'available' => true,
        ];
    }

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
            ->with([
                'student.user:id,first_name,last_name',
                'paymentMethod:id,name',
            ])
            ->latest('paid_at')
            ->limit(6)
            ->get()
            ->map(fn($p) => [
                'id' => $p->id,
                'receipt_number' => $p->receipt_number,
                'student' => trim(($p->student?->user?->first_name ?? '') . ' ' . ($p->student?->user?->last_name ?? '')),
                'amount' => (float) $p->amount,
                'method' => $p->paymentMethod?->name,
                'paid_at' => $p->paid_at?->toIso8601String(),
            ])
            ->all();
    }

    /**
     * Gender distribution — read from `users.gender` (never `students.gender`).
     * Lower-cased + trimmed so "Male" / "male" / " male " collapse into one bucket.
     * Guarded against soft-deleted users on the joined side.
     */
    private function genderBreakdown(): array
    {
        return $this->safe(function (): array {
            return Student::query()
                ->join('users', 'users.id', '=', 'students.user_id')
                ->whereNull('users.deleted_at')
                ->selectRaw("LOWER(COALESCE(NULLIF(TRIM(users.gender), ''), 'unknown')) as gender, COUNT(*) as count")
                ->groupBy('gender')
                ->pluck('count', 'gender')
                ->all();
        }, []);
    }

    /**
     * Single grouped query instead of 6 separate count queries.
     * Returns the last 6 months in ascending order.
     */
    private function enrolmentTrend(): array
    {
        $start = Carbon::now()->subMonths(5)->startOfMonth();

        $rows = Student::query()
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as bucket, COUNT(*) as total")
            ->where('created_at', '>=', $start)
            ->groupBy('bucket')
            ->pluck('total', 'bucket');

        return collect(range(5, 0))->map(function (int $i) use ($rows) {
            $month = Carbon::now()->subMonths($i);
            $key = $month->format('Y-m');
            return [
                'label' => $month->format('M'),
                'value' => (int) ($rows[$key] ?? 0),
            ];
        })->all();
    }

    /**
     * Single grouped query per series instead of 12 separate aggregates.
     */
    private function feeCollectionTrend(): array
    {
        $start = Carbon::now()->subMonths(5)->startOfMonth();
        $end = Carbon::now()->endOfMonth();

        $collected = Payment::confirmed()
            ->selectRaw("DATE_FORMAT(paid_at, '%Y-%m') as bucket, SUM(amount) as total")
            ->whereBetween('paid_at', [$start, $end])
            ->groupBy('bucket')
            ->pluck('total', 'bucket');

        $invoiced = FeeInvoice::query()
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as bucket, SUM(total) as total")
            ->whereBetween('created_at', [$start, $end])
            ->groupBy('bucket')
            ->pluck('total', 'bucket');

        return collect(range(5, 0))->map(function (int $i) use ($collected, $invoiced) {
            $month = Carbon::now()->subMonths($i);
            $key = $month->format('Y-m');
            return [
                'label' => $month->format('M'),
                'collected' => round((float) ($collected[$key] ?? 0), 2),
                'invoiced' => round((float) ($invoiced[$key] ?? 0), 2),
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

        $base = $this->financeSummary();

        return [
            'moduleDisabled' => false,
            'finance' => [
                'invoiced' => $base['invoiced'],
                'collected' => $base['collected'],
                'outstanding' => $base['outstanding'],
                'overdue' => (float) FeeInvoice::overdue()->sum('balance'),
                'today_collections' => (float) Payment::confirmed()
                    ->whereBetween('paid_at', [$today->copy()->startOfDay(), $today->copy()->endOfDay()])
                    ->sum('amount'),
                'this_month' => (float) Payment::confirmed()
                    ->whereBetween('paid_at', [
                        $today->copy()->startOfMonth(),
                        $today->copy()->endOfMonth(),
                    ])
                    ->sum('amount'),
            ],
            // Join payment_methods because tenant payments store payment_method_id,
            // not a denormalized payment_method string.
            'byMethod' => $this->safe(fn() => Payment::confirmed()
                ->join('payment_methods', 'payment_methods.id', '=', 'payments.payment_method_id')
                ->selectRaw('payment_methods.name as method, SUM(payments.amount) as total, COUNT(*) as count')
                ->groupBy('payment_methods.id', 'payment_methods.name')
                ->orderByDesc('total')
                ->get()
                ->map(fn($r) => [
                    'method' => (string) $r->method,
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
                ->map(fn($i) => [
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
        $examsEnabled = $this->withModule(ModuleRegistry::EXAMS, $modules);
        $academicsOn = $this->withModule(ModuleRegistry::ACADEMICS, $modules);

        $finance = $financeEnabled
            ? [
                'invoiced' => (float) FeeInvoice::where('student_id', $student->id)->sum('total'),
                'paid' => (float) Payment::confirmed()->where('student_id', $student->id)->sum('amount'),
                'balance' => (float) FeeInvoice::where('student_id', $student->id)->where('balance', '>', 0)->sum('balance'),
                'available' => true,
            ]
            : ['invoiced' => 0.0, 'paid' => 0.0, 'balance' => 0.0, 'available' => false];

        $recentMarks = $examsEnabled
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
        $unitsTaken = null;

        if ($isSchool && $academicsOn) {
            $class = $this->safe(fn() => $student->classEnrolments()
                ->whereIn('status', ['enrolled', 'repeated'])
                ->with('class')
                ->first()?->class?->only(['id', 'name', 'code']));
        }

        if ($isTertiary && $academicsOn) {
            $programme = $this->safe(fn() => $student->programmeEnrolments()
                ->whereIn('status', ['enrolled', 'deferred'])
                ->with('programme')
                ->first()?->programme?->only(['id', 'name', 'code']));

            $unitsTaken = $this->safe(fn() => $student->unitEnrolments()
                ->whereIn('status', ['enrolled', 'registered', 'active'])
                ->count(), 0);
        }

        return [
            'student' => [
                'id' => $student->id,
                'admission_number' => $student->admission_number,
                'student_status' => $student->student_status,
                'class' => $class,
                'programme' => $programme,
                'units_taken' => $unitsTaken,
            ],
            'finance' => $finance,
            'recentMarks' => $recentMarks,
            'currentYear' => $academicsOn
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
            ->get(), collect());

        if ($wards->isEmpty()) {
            return [
                'wards' => [],
                'total_ward_balance' => 0.0,
                'average_score' => null,
            ];
        }

        $wardIds = $wards->pluck('id')->all();

        // One grouped query for balances (instead of one per ward).
        $balances = $financeEnabled
            ? FeeInvoice::query()
                ->whereIn('student_id', $wardIds)
                ->where('balance', '>', 0)
                ->selectRaw('student_id, SUM(balance) as total')
                ->groupBy('student_id')
                ->pluck('total', 'student_id')
            : collect();

        // One grouped query for average exam scores (instead of one per ward).
        $averages = $examsEnabled
            ? ExamMark::query()
                ->whereIn('student_id', $wardIds)
                ->selectRaw('student_id, AVG(percentage) as avg_pct')
                ->groupBy('student_id')
                ->pluck('avg_pct', 'student_id')
            : collect();

        $rows = $wards->map(function (Student $s) use ($financeEnabled, $examsEnabled, $balances, $averages) {
            return [
                'id' => $s->id,
                'name' => trim(($s->user?->first_name ?? '') . ' ' . ($s->user?->last_name ?? '')),
                'admission_number' => $s->admission_number,
                'balance' => $financeEnabled ? (float) ($balances[$s->id] ?? 0) : null,
                'average_score' => $examsEnabled
                    ? round((float) ($averages[$s->id] ?? 0), 1)
                    : null,
            ];
        })->all();

        $validAverages = collect($rows)->pluck('average_score')->filter(fn($v) => $v !== null);

        return [
            'wards' => $rows,
            'total_ward_balance' => collect($rows)->sum(fn($w) => (float) ($w['balance'] ?? 0)),
            'average_score' => $validAverages->isNotEmpty()
                ? round((float) $validAverages->avg(), 1)
                : null,
        ];
    }

    /* -----------------------------------------------------------------
     | Teaching staff
     |-----------------------------------------------------------------*/

    private function teachingProps(User $user, array $modules): array
    {
        $teacher = $this->safe(fn() => $user->teacher);
        $academicsOn = $this->withModule(ModuleRegistry::ACADEMICS, $modules);
        $examsOn = $this->withModule(ModuleRegistry::EXAMS, $modules);

        $assignments = $teacher && $academicsOn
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

        $upcomingExams = $examsOn
            ? $this->safe(fn() => Exam::active()
                ->orderBy('start_date')
                ->limit(5)
                ->get()
                ->map(fn($e) => [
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

        $pendingMarks = $examsOn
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

    private function admissionsProps(array $modules): array
    {
        $today = Carbon::today();
        $isSchool = InstitutionContext::isSchool();
        $isTertiary = InstitutionContext::isTertiary();
        $academicsOn = $this->withModule(ModuleRegistry::ACADEMICS, $modules);

        $stats = [
            'students' => $this->when(ModuleRegistry::ACADEMICS, fn() => Student::count(), $modules, 0),
            'new_this_month' => $this->when(ModuleRegistry::ACADEMICS, fn() => Student::whereBetween('created_at', [
                $today->copy()->startOfMonth(),
                $today->copy()->endOfMonth(),
            ])->count(), $modules, 0),
            'active_students' => $this->when(ModuleRegistry::ACADEMICS, fn() => $this->activeStudentCount(), $modules, 0),
        ];

        if ($isSchool) {
            $stats['classes'] = $this->when(ModuleRegistry::ACADEMICS, fn() => ClassModel::active()->count(), $modules, 0);
            $stats['streams'] = $this->when(ModuleRegistry::ACADEMICS, fn() => ClassStream::active()->count(), $modules, 0);
        }

        if ($isTertiary) {
            $stats['programmes'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Programme::active()->count(), $modules, 0);
            $stats['courses'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Course::count(), $modules, 0);
        }

        return [
            'stats' => $stats,
            'recentStudents' => $academicsOn
                ? $this->safe(fn() => Student::with('user:id,first_name,last_name')
                    ->latest()
                    ->limit(8)
                    ->get()
                    ->map(fn($s) => [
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
        $hasHR = $this->withModule(ModuleRegistry::HR, $modules);

        $stats = [
            'teachers' => $hasHR ? $this->safe(fn() => User::teaching()->count(), 0) : 0,
        ];

        if ($isSchool) {
            $stats['subjects'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Subject::active()->count(), $modules, 0);
            $stats['classes'] = $this->when(ModuleRegistry::ACADEMICS, fn() => ClassModel::active()->count(), $modules, 0);
        }

        if ($isTertiary) {
            $stats['units'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Unit::count(), $modules, 0);
            $stats['programmes'] = $this->when(ModuleRegistry::ACADEMICS, fn() => Programme::active()->count(), $modules, 0);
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
        $hasHR = $this->withModule(ModuleRegistry::HR, $modules);

        return [
            'moduleDisabled' => !$hasHR,
            'stats' => [
                'staff' => $hasHR ? $this->safe(fn() => User::staff()->count(), 0) : 0,
                'teaching' => $hasHR ? $this->safe(fn() => User::teaching()->count(), 0) : 0,
                'active' => $hasHR ? $this->safe(fn() => User::staff()->active()->count(), 0) : 0,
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
     | Alerts — level-aware and folder-prefixed links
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
                    'href' => $this->folderPath('/finance/invoices') . '?status=overdue',
                ];
            }

            $pendingRefunds = $this->safe(fn() => Refund::pending()->count(), 0);
            if ($pendingRefunds > 0) {
                $alerts[] = [
                    'type' => 'info',
                    'title' => 'Pending refunds',
                    'message' => "{$pendingRefunds} refund request(s) awaiting approval.",
                    'href' => $this->folderPath('/finance/refunds') . '?status=pending',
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
                    'href' => $this->folderPath('/exams/marks') . '?status=draft',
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
                    'href' => $this->folderPath('/students') . '?missing_pathway=1',
                ];
            }
        }

        return $alerts;
    }
}