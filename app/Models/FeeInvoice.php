<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class FeeInvoice extends Model
{
    use HasFactory;

    public const RESOURCE_COLUMNS = [
        'id',
        'student_id',
        'invoice_number',
        'invoice_date',
        'due_date',
        'currency',
        'subtotal',
        'discount',
        'tax',
        'total',
        'amount_paid',
        'balance',
        'status',
        'created_at',
    ];

    public const SORTS = [
        'invoice_number',
        'invoice_date',
        'due_date',
        'total',
        'balance',
        'status',
        'created_at',
    ];

    public const STATUSES = ['draft', 'issued', 'partially_paid', 'paid', 'cancelled'];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'invoice_date';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 25;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'student_id',
        'student_fee_assignment_id',
        'academic_year_id',
        'academic_period_id',
        'journal_entry_id',
        'invoice_number',
        'invoice_date',
        'due_date',
        'currency',
        'subtotal',
        'discount',
        'tax',
        'total',
        'amount_paid',
        'balance',
        'status',
        'notes',
        'created_by',
        'issued_at',
    ];

    protected function casts(): array
    {
        return [
            'invoice_date' => 'date',
            'due_date' => 'date',
            'subtotal' => 'decimal:2',
            'discount' => 'decimal:2',
            'tax' => 'decimal:2',
            'total' => 'decimal:2',
            'amount_paid' => 'decimal:2',
            'balance' => 'decimal:2',
            'issued_at' => 'datetime',
        ];
    }

    /* Relationships */

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function feeAssignment(): BelongsTo
    {
        return $this->belongsTo(StudentFeeAssignment::class, 'student_fee_assignment_id');
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    public function journalEntry(): BelongsTo
    {
        return $this->belongsTo(JournalEntry::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(FeeInvoiceItem::class);
    }

    public function adjustments(): HasMany
    {
        return $this->hasMany(FeeInvoiceAdjustment::class);
    }

    public function allocations(): HasMany
    {
        return $this->hasMany(PaymentAllocation::class);
    }

    public function creditApplications(): HasMany
    {
        return $this->hasMany(StudentCreditApplication::class);
    }

    /* Scopes */

    public function scopeDraft(Builder $q): Builder
    {
        return $q->where('status', 'draft');
    }

    public function scopeIssued(Builder $q): Builder
    {
        return $q->where('status', 'issued');
    }

    public function scopePaid(Builder $q): Builder
    {
        return $q->where('status', 'paid');
    }

    public function scopeUnpaid(Builder $q): Builder
    {
        return $q->whereIn('status', ['issued', 'partially_paid']);
    }

    public function scopeOverdue(Builder $q): Builder
    {
        return $q->where('balance', '>', 0)
            ->whereNotNull('due_date')
            ->where('due_date', '<', now()->toDateString())
            ->whereNotIn('status', ['draft', 'cancelled', 'paid']);
    }

    public function scopeForStudent(Builder $q, int $studentId): Builder
    {
        return $q->where('student_id', $studentId);
    }

    public function scopeFiltered(Builder $q, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $q->where(function (Builder $q) use ($term): void {
                $q->where('invoice_number', 'like', $term)
                    ->orWhereHas('student', function (Builder $s) use ($term): void {
                        $s->where('admission_number', 'like', $term)
                            ->orWhereHas('user', function (Builder $u) use ($term): void {
                                $u->where('first_name', 'like', $term)
                                    ->orWhere('last_name', 'like', $term);
                            });
                    });
            });
        }

        if (!empty($filters['student_id'])) {
            $q->where('student_id', (int) $filters['student_id']);
        }

        if (!empty($filters['academic_year_id'])) {
            $q->where('academic_year_id', (int) $filters['academic_year_id']);
        }

        if (!empty($filters['academic_period_id'])) {
            $q->where('academic_period_id', (int) $filters['academic_period_id']);
        }

        $status = (string) ($filters['status'] ?? '');
        if ($status === 'overdue') {
            $q->overdue();
        } elseif (in_array($status, self::STATUSES, true)) {
            $q->where('status', $status);
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }
        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $q->orderBy('fee_invoices.' . $sort, $direction);
    }

    /* Helpers */

    public function isOverdue(): bool
    {
        return $this->balance > 0
            && $this->due_date !== null
            && Carbon::parse($this->due_date)->isPast()
            && !in_array($this->status, ['draft', 'cancelled', 'paid'], true);
    }

    public function recalculate(): void
    {
        $subtotal = (float) $this->items()->sum('amount');
        $discount = (float) $this->adjustments()->sum('amount');
        $total = max(0, $subtotal - $discount + (float) $this->tax);

        $paid = (float) $this->allocations()->sum('amount')
            + (float) $this->creditApplications()->sum('amount');

        $balance = max(0, $total - $paid);

        $status = $this->status;
        if (!in_array($status, ['draft', 'cancelled'], true)) {
            $status = $balance <= 0
                ? 'paid'
                : ($paid > 0 ? 'partially_paid' : 'issued');
        }

        $this->forceFill([
            'subtotal' => $subtotal,
            'discount' => $discount,
            'total' => $total,
            'amount_paid' => $paid,
            'balance' => $balance,
            'status' => $status,
        ])->save();
    }
}