<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\FeeInvoiceFilters;
use App\Enums\Currency;
use App\Enums\InstitutionType;
use App\Models\AcademicPeriod;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\FeeInvoice;
use App\Models\FeeInvoiceItem;
use App\Models\FeeStructure;
use App\Models\FeeStructureItem;
use App\Models\Programme;
use App\Models\SchoolProfile;
use App\Models\Student;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class FeeInvoiceService
{
    private const DEFAULT_INSTITUTION_LEVEL = User::INSTITUTION_PRIMARY;

    private const VALID_INSTITUTION_LEVELS = [
        User::INSTITUTION_PRIMARY,
        User::INSTITUTION_SECONDARY,
        User::INSTITUTION_COLLEGE,
        User::INSTITUTION_UNIVERSITY,
    ];

    /* ────────────────────────────────────────────────────────────────────
     | Institution level
     | ──────────────────────────────────────────────────────────────────── */

    public function institutionLevel(): string
    {
        if (!tenancy()->initialized) {
            return self::DEFAULT_INSTITUTION_LEVEL;
        }

        $tenant = tenancy();
        $profileType = SchoolProfile::query()->value('institution_type');
        $tenantType = $tenant->tenant->institution_type ?? null;

        $level = $this->normalizeInstitutionType($profileType)
            ?? $this->normalizeInstitutionType($tenantType);

        if ($level === null || !in_array($level, self::VALID_INSTITUTION_LEVELS, true)) {
            throw new InvalidArgumentException(
                'A valid institution type must be configured in the school profile.'
            );
        }

        return $level;
    }

    private function normalizeInstitutionType(mixed $value): ?string
    {
        if ($value instanceof InstitutionType) {
            return $value->value;
        }

        return is_string($value) && $value !== '' ? $value : null;
    }

    private function isSchoolLevel(?string $level = null): bool
    {
        $level ??= $this->institutionLevel();

        return in_array($level, [
            User::INSTITUTION_PRIMARY,
            User::INSTITUTION_SECONDARY,
        ], true);
    }

    private function isTertiaryLevel(?string $level = null): bool
    {
        $level ??= $this->institutionLevel();

        return in_array($level, [
            User::INSTITUTION_COLLEGE,
            User::INSTITUTION_UNIVERSITY,
        ], true);
    }

    /* ────────────────────────────────────────────────────────────────────
     | Index
     | ──────────────────────────────────────────────────────────────────── */

    public function paginate(FeeInvoiceFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'items.category:id,name',
            ])
            ->orderBy($filters->sort, $filters->dir)
            ->orderByDesc('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Single-invoice CRUD
     | ──────────────────────────────────────────────────────────────────── */

    public function create(array $data): FeeInvoice
    {
        return DB::transaction(function () use ($data): FeeInvoice {
            $structure = FeeStructure::query()
                ->with(['items.category:id,name'])
                ->findOrFail($data['fee_structure_id']);

            $items = $data['items'] ?? $this->buildItemsFromStructure($structure);

            $subtotal = collect($items)->sum(
                fn($i) => (float) ($i['amount'] ?? (float) ($i['quantity'] ?? 1) * (float) $i['unit_price'])
            );
            $discount = (float) ($data['discount'] ?? 0);
            $tax = (float) ($data['tax'] ?? 0);
            $total = max(0, $subtotal - $discount + $tax);

            $invoice = FeeInvoice::query()->create([
                'student_id' => (int) $data['student_id'],
                'student_fee_assignment_id' => $data['student_fee_assignment_id'] ?? null,
                'academic_year_id' => $data['academic_year_id'] ?? $structure->academic_year_id,
                'academic_period_id' => $data['academic_period_id'] ?? $structure->academic_period_id,
                'invoice_number' => $data['invoice_number'] ?? $this->generateInvoiceNumber(),
                'invoice_date' => $data['invoice_date'] ?? now()->toDateString(),
                'due_date' => $data['due_date'] ?? null,
                'currency' => $data['currency'] ?? $structure->currency ?? Currency::defaultCode(),
                'subtotal' => $subtotal,
                'discount' => $discount,
                'tax' => $tax,
                'total' => $total,
                'amount_paid' => 0,
                'balance' => $total,
                'status' => 'draft',
                'notes' => $data['notes'] ?? null,
                'created_by' => auth()->id(),
            ]);

            $this->syncItems($invoice, $items);

            return $invoice->fresh()->load([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'items.category:id,name',
            ]);
        });
    }

    public function update(FeeInvoice $invoice, array $data): FeeInvoice
    {
        if ($invoice->status !== 'draft') {
            throw new \DomainException('Only draft invoices can be edited.');
        }

        return DB::transaction(function () use ($invoice, $data): FeeInvoice {
            $invoice->update([
                'invoice_date' => $data['invoice_date'] ?? $invoice->invoice_date,
                'due_date' => $data['due_date'] ?? $invoice->due_date,
                'currency' => $data['currency'] ?? $invoice->currency,
                'discount' => $data['discount'] ?? $invoice->discount,
                'tax' => $data['tax'] ?? $invoice->tax,
                'notes' => $data['notes'] ?? $invoice->notes,
            ]);

            if (array_key_exists('items', $data)) {
                $this->syncItems($invoice, $data['items']);
            }

            $invoice->recalculate();

            return $invoice->fresh()->load([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'items.category:id,name',
            ]);
        });
    }

    public function issue(FeeInvoice $invoice): FeeInvoice
    {
        if ($invoice->status !== 'draft') {
            throw new \DomainException('Only draft invoices can be issued.');
        }

        if ($invoice->items()->count() === 0) {
            throw new \DomainException('Invoice has no items and cannot be issued.');
        }

        $invoice->update([
            'status' => 'issued',
            'issued_at' => now(),
        ]);

        $invoice->recalculate();

        return $invoice->fresh();
    }

    public function cancel(FeeInvoice $invoice): FeeInvoice
    {
        if ($invoice->status === 'paid') {
            throw new \DomainException('Paid invoices cannot be cancelled.');
        }

        if ($invoice->status === 'cancelled') {
            return $invoice;
        }

        if ((float) $invoice->amount_paid > 0) {
            throw new \DomainException(
                'Invoices with payments applied cannot be cancelled. Reverse the payments first.'
            );
        }

        $invoice->update(['status' => 'cancelled']);

        return $invoice->fresh();
    }

    public function delete(FeeInvoice $invoice): void
    {
        if ($invoice->status !== 'draft') {
            throw new \DomainException('Only draft invoices can be deleted.');
        }

        $invoice->delete();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Loaders
     | ──────────────────────────────────────────────────────────────────── */

    public function loadForShow(FeeInvoice $invoice): FeeInvoice
    {
        return $invoice->load([
            'student:id,admission_number,user_id',
            'student.user:id,first_name,last_name',
            'academicYear:id,name,code',
            'academicPeriod:id,name',
            'items.category:id,name',
            'adjustments.approver:id,name',
        ]);
    }

    public function loadForEdit(FeeInvoice $invoice): FeeInvoice
    {
        return $invoice->load('items.category:id,name');
    }

    public function loadForPdf(FeeInvoice $invoice): FeeInvoice
    {
        return $invoice->load([
            'student:id,admission_number,user_id',
            'student.user:id,first_name,last_name',
            'academicYear:id,name,code',
            'academicPeriod:id,name',
            'items.category:id,name',
        ]);
    }

    public function recalculate(FeeInvoice $invoice): FeeInvoice
    {
        $invoice->recalculate();
        return $invoice->fresh();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Dynamic bulk generation
     | ──────────────────────────────────────────────────────────────────── */

    public function generateForStudents(array $scope): array
    {
        $level = $this->institutionLevel();
        $isSchool = $this->isSchoolLevel($level);

        $students = $this->resolveStudents($scope, $isSchool);

        if ($students->isEmpty()) {
            return ['created' => [], 'skipped' => []];
        }

        $created = [];
        $skipped = [];

        foreach ($students as $student) {
            $structure = $this->resolveStructureForStudent($student, $scope, $isSchool);

            if (!$structure) {
                $skipped[] = [
                    'student_id' => $student->id,
                    'student' => $this->studentLabel($student),
                    'reason' => 'No active fee structure matches this student\'s enrolment.',
                ];
                continue;
            }

            $existing = FeeInvoice::query()
                ->where('student_id', $student->id)
                ->whereIn('status', ['draft', 'issued', 'partially_paid'])
                ->where('academic_year_id', $structure->academic_year_id)
                ->when(
                    $structure->academic_period_id,
                    fn($q) => $q->where('academic_period_id', $structure->academic_period_id)
                )
                ->exists();

            if ($existing) {
                $skipped[] = [
                    'student_id' => $student->id,
                    'student' => $this->studentLabel($student),
                    'reason' => 'An open invoice already exists for this structure/period.',
                ];
                continue;
            }

            try {
                $invoice = $this->create([
                    'student_id' => $student->id,
                    'fee_structure_id' => $structure->id,
                    'academic_year_id' => $structure->academic_year_id,
                    'academic_period_id' => $structure->academic_period_id,
                    'invoice_date' => $scope['invoice_date'] ?? now()->toDateString(),
                    'due_date' => $scope['due_date'] ?? null,
                    'currency' => $structure->currency,
                    'notes' => $scope['notes'] ?? null,
                ]);

                $created[] = [
                    'student_id' => $student->id,
                    'student' => $this->studentLabel($student),
                    'invoice_id' => $invoice->id,
                    'invoice_number' => $invoice->invoice_number,
                    'structure' => $structure->name,
                    'total' => (float) $invoice->total,
                ];
            } catch (\Throwable $e) {
                $skipped[] = [
                    'student_id' => $student->id,
                    'student' => $this->studentLabel($student),
                    'reason' => $e->getMessage(),
                ];
            }
        }

        return ['created' => $created, 'skipped' => $skipped];
    }

    private function resolveStudents(array $scope, bool $isSchool): Collection
    {
        $query = Student::query()->with('user:id,first_name,last_name');

        if (!empty($scope['student_ids'])) {
            $query->whereIn('id', $scope['student_ids']);
        }

        if ($isSchool && !empty($scope['class_ids'])) {
            $query->whereHas('classEnrolments', function ($q) use ($scope) {
                $q->whereIn('class_id', $scope['class_ids'])
                    ->whereIn('status', ['enrolled', 'repeated'])
                    ->when(
                        !empty($scope['academic_year_id']),
                        fn($x) => $x->where('academic_year_id', (int) $scope['academic_year_id'])
                    );
            });
        }

        if (!$isSchool && !empty($scope['programme_ids'])) {
            $query->whereHas('programmeEnrolments', function ($q) use ($scope) {
                $q->whereIn('programme_id', $scope['programme_ids'])
                    ->whereIn('status', ['enrolled', 'deferred'])
                    ->when(
                        !empty($scope['academic_year_id']),
                        fn($x) => $x->where('academic_year_id', (int) $scope['academic_year_id'])
                    );
            });
        }

        if (!empty($scope['academic_year_id'])) {
            $query->where(function ($q) use ($scope, $isSchool) {
                if ($isSchool) {
                    $q->whereHas(
                        'classEnrolments',
                        fn($x) => $x->where('academic_year_id', (int) $scope['academic_year_id'])
                            ->whereIn('status', ['enrolled', 'repeated'])
                    );
                } else {
                    $q->whereHas(
                        'programmeEnrolments',
                        fn($x) => $x->where('academic_year_id', (int) $scope['academic_year_id'])
                            ->whereIn('status', ['enrolled', 'deferred'])
                    );
                }
            });
        }

        return $query->orderBy('admission_number')->get();
    }

    private function resolveStructureForStudent(Student $student, array $scope, bool $isSchool): ?FeeStructure
    {
        $query = FeeStructure::query()
            ->where('status', 'active')
            ->with('items')
            ->when(
                !empty($scope['academic_year_id']),
                fn($q) => $q->where('academic_year_id', (int) $scope['academic_year_id'])
            )
            ->when(
                !empty($scope['academic_period_id']),
                fn($q) => $q->where('academic_period_id', (int) $scope['academic_period_id'])
            );

        if ($isSchool) {
            $enrolment = $student->classEnrolments()
                ->whereIn('status', ['enrolled', 'repeated'])
                ->latest('id')
                ->first();

            if (!$enrolment || !$enrolment->class_id) {
                return null;
            }

            return $query
                ->where(function ($q) use ($enrolment) {
                    $q->where('class_id', $enrolment->class_id);
                    if ($enrolment->class_stream_id) {
                        $q->orWhere(function ($w) use ($enrolment) {
                            $w->where('class_id', $enrolment->class_id)
                                ->where('class_stream_id', $enrolment->class_stream_id);
                        });
                    }
                })
                ->orderByDesc('id')
                ->first();
        }

        $enrolment = $student->programmeEnrolments()
            ->whereIn('status', ['enrolled', 'deferred'])
            ->latest('id')
            ->first();

        if (!$enrolment || !$enrolment->programme_id) {
            return null;
        }

        return $query
            ->where('programme_id', $enrolment->programme_id)
            ->when(
                $enrolment->course_id,
                fn($q) => $q->where(
                    fn($w) => $w->whereNull('course_id')->orWhere('course_id', $enrolment->course_id)
                )
            )
            ->orderByDesc('id')
            ->first();
    }

    private function studentLabel(Student $student): string
    {
        $name = trim("{$student->user?->first_name} {$student->user?->last_name}");
        return $student->admission_number . ($name ? " — {$name}" : '');
    }

    /* ────────────────────────────────────────────────────────────────────
     | Bulk operations
     | ──────────────────────────────────────────────────────────────────── */

    public function bulkIssue(array $ids): array
    {
        $issued = [];
        $failed = [];

        foreach (FeeInvoice::query()->whereIn('id', $ids)->get() as $invoice) {
            try {
                $this->issue($invoice);
                $issued[] = $invoice->id;
            } catch (\Throwable $e) {
                $failed[] = ['id' => $invoice->id, 'reason' => $e->getMessage()];
            }
        }

        return ['issued' => $issued, 'failed' => $failed];
    }

    public function bulkCancel(array $ids): array
    {
        $cancelled = [];
        $failed = [];

        foreach (FeeInvoice::query()->whereIn('id', $ids)->get() as $invoice) {
            try {
                $this->cancel($invoice);
                $cancelled[] = $invoice->id;
            } catch (\Throwable $e) {
                $failed[] = ['id' => $invoice->id, 'reason' => $e->getMessage()];
            }
        }

        return ['cancelled' => $cancelled, 'failed' => $failed];
    }

    public function bulkDelete(array $ids): array
    {
        $deleted = [];
        $failed = [];

        foreach (FeeInvoice::query()->whereIn('id', $ids)->get() as $invoice) {
            try {
                $this->delete($invoice);
                $deleted[] = $invoice->id;
            } catch (\Throwable $e) {
                $failed[] = ['id' => $invoice->id, 'reason' => $e->getMessage()];
            }
        }

        return ['deleted' => $deleted, 'failed' => $failed];
    }

    /* ────────────────────────────────────────────────────────────────────
     | Options
     | ──────────────────────────────────────────────────────────────────── */

    public function formOptions(): array
    {
        return [
            'students' => $this->studentOptions(),
            'fee_structures' => FeeStructure::query()
                ->whereIn('status', ['draft', 'active'])
                ->orderBy('name')
                ->get(['id', 'name', 'code'])
                ->map(fn($s): array => [
                    'value' => $s->id,
                    'label' => "{$s->name} ({$s->code})",
                ])
                ->all(),
            'academic_years' => $this->academicYearOptions(),
            'academic_periods' => $this->academicPeriodOptions(),
            'currencies' => Currency::options(),
        ];
    }

    public function generateFormOptions(): array
    {
        $level = $this->institutionLevel();
        $isSchool = $this->isSchoolLevel($level);
        $isTertiary = $this->isTertiaryLevel($level);

        return [
            'institution_level' => $level,
            'is_school_level' => $isSchool,
            'is_tertiary_level' => $isTertiary,
            'students' => $this->studentOptions(),
            'programmes' => $isTertiary
                ? Programme::query()
                    ->orderBy('name')
                    ->get(['id', 'name'])
                    ->map(fn($p): array => ['value' => $p->id, 'label' => $p->name])
                    ->all()
                : [],
            'classes' => $isSchool
                ? ClassModel::query()
                    ->orderBy('name')
                    ->get(['id', 'name'])
                    ->map(fn($c): array => ['value' => $c->id, 'label' => $c->name])
                    ->all()
                : [],
            'academic_years' => $this->academicYearOptions(),
            'academic_periods' => $this->academicPeriodOptions(),
        ];
    }

    private function studentOptions(): array
    {
        return Student::query()
            ->with('user:id,first_name,last_name')
            ->orderBy('admission_number')
            ->get(['id', 'admission_number', 'user_id'])
            ->map(fn($s): array => [
                'value' => $s->id,
                'label' => trim("{$s->admission_number} — {$s->user?->first_name} {$s->user?->last_name}"),
            ])
            ->all();
    }

    private function academicYearOptions(): array
    {
        return AcademicYear::query()
            ->orderByDesc('id')
            ->get(['id', 'name', 'code'])
            ->map(fn($y): array => ['value' => $y->id, 'label' => $y->code ?? $y->name])
            ->all();
    }

    private function academicPeriodOptions(): array
    {
        return AcademicPeriod::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($p): array => ['value' => $p->id, 'label' => $p->name])
            ->all();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Internals
     | ──────────────────────────────────────────────────────────────────── */

    private function filteredQuery(FeeInvoiceFilters $filters): Builder
    {
        return FeeInvoice::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('invoice_number', 'like', $term)
                        ->orWhereHas('student', function (Builder $s) use ($term): void {
                            $s->where('admission_number', 'like', $term)
                                ->orWhereHas('user', function (Builder $u) use ($term): void {
                                    $u->where('first_name', 'like', $term)
                                        ->orWhere('last_name', 'like', $term);
                                });
                        });
                });
            })
            ->when($filters->status !== null, function (Builder $q) use ($filters): void {
                if ($filters->status === 'overdue') {
                    $q->overdue();
                } else {
                    $q->where('status', $filters->status);
                }
            })
            ->when($filters->studentId !== null, fn(Builder $q) => $q->where('student_id', $filters->studentId))
            ->when($filters->academicYearId !== null, fn(Builder $q) => $q->where('academic_year_id', $filters->academicYearId))
            ->when($filters->academicPeriodId !== null, fn(Builder $q) => $q->where('academic_period_id', $filters->academicPeriodId))
            ->when($filters->trashed === 'only', fn(Builder $q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn(Builder $q) => $q->withTrashed());
    }

    private function buildItemsFromStructure(FeeStructure $structure): array
    {
        return $structure->items->map(function (FeeStructureItem $item): array {
            return [
                'fee_structure_item_id' => $item->id,
                'fee_category_id' => $item->fee_category_id,
                'description' => $item->description,
                'quantity' => 1,
                'unit_price' => (float) $item->amount,
                'discount' => 0,
                'tax' => 0,
                'amount' => (float) $item->amount,
            ];
        })->all();
    }

    private function syncItems(FeeInvoice $invoice, array $items): void
    {
        $invoice->items()->delete();

        foreach ($items as $item) {
            $quantity = (float) ($item['quantity'] ?? 1);
            $unitPrice = (float) ($item['unit_price'] ?? 0);
            $discount = (float) ($item['discount'] ?? 0);
            $tax = (float) ($item['tax'] ?? 0);
            $amount = ($item['amount'] ?? null) !== null
                ? (float) $item['amount']
                : max(0, ($quantity * $unitPrice) - $discount + $tax);

            FeeInvoiceItem::query()->create([
                'fee_invoice_id' => $invoice->id,
                'fee_structure_item_id' => $item['fee_structure_item_id'] ?? null,
                'fee_category_id' => $item['fee_category_id'] ?? null,
                'description' => $item['description'],
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'discount' => $discount,
                'tax' => $tax,
                'amount' => $amount,
            ]);
        }
    }

    private function generateInvoiceNumber(): string
    {
        $prefix = 'INV-' . now()->format('Ymd') . '-';
        $last = FeeInvoice::query()
            ->where('invoice_number', 'like', $prefix . '%')
            ->orderByDesc('invoice_number')
            ->lockForUpdate()
            ->value('invoice_number');

        $seq = 1;
        if ($last && preg_match('/(\d+)$/', (string) $last, $m)) {
            $seq = ((int) $m[1]) + 1;
        }

        return $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }
}