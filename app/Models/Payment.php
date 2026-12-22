<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class Payment extends Model
{
    use HasFactory;

    public const METHOD_CASH = 'cash';
    public const METHOD_BANK_TRANSFER = 'bank_transfer';
    public const METHOD_CHEQUE = 'cheque';
    public const METHOD_MPESA = 'mpesa';
    public const METHOD_CARD = 'card';
    public const METHOD_OTHER = 'other';

    public const METHODS = [
        self::METHOD_CASH,
        self::METHOD_BANK_TRANSFER,
        self::METHOD_CHEQUE,
        self::METHOD_MPESA,
        self::METHOD_CARD,
        self::METHOD_OTHER,
    ];

    public const STATUS_PENDING = 'pending';
    public const STATUS_COMPLETED = 'completed';
    public const STATUS_FAILED = 'failed';
    public const STATUS_REVERSED = 'reversed';

    public const STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_COMPLETED,
        self::STATUS_FAILED,
        self::STATUS_REVERSED,
    ];

    public const SORTS = [
        'receipt_number',
        'payment_method',
        'amount',
        'paid_at',
        'status',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'paid_at';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 25;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'student_id',
        'financial_account_id',
        'journal_entry_id',
        'receipt_number',
        'payment_method',
        'reference_number',
        'amount',
        'currency',
        'status',
        'paid_at',
        'received_by',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'paid_at' => 'datetime',
        ];
    }

    /* Relationships */

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function financialAccount(): BelongsTo
    {
        return $this->belongsTo(FinancialAccount::class);
    }

    public function journalEntry(): BelongsTo
    {
        return $this->belongsTo(JournalEntry::class);
    }

    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }

    public function allocations(): HasMany
    {
        return $this->hasMany(PaymentAllocation::class);
    }

    public function credits(): HasMany
    {
        return $this->hasMany(StudentCredit::class);
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    /* Scopes */

    public function scopeCompleted(Builder $q): Builder
    {
        return $q->where('status', self::STATUS_COMPLETED);
    }

    public function scopeConfirmed(Builder $q): Builder
    {
        return $this->scopeCompleted($q);
    }

    public function scopeForStudent(Builder $q, int $studentId): Builder
    {
        return $q->where('student_id', $studentId);
    }

    public function scopeOfMethod(Builder $q, string $method): Builder
    {
        return $q->where('payment_method', $method);
    }

    public function scopeFiltered(Builder $q, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $q->where(function (Builder $q) use ($term): void {
                $q->where('receipt_number', 'like', $term)
                    ->orWhere('reference_number', 'like', $term)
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

        if (!empty($filters['financial_account_id'])) {
            $q->where('financial_account_id', (int) $filters['financial_account_id']);
        }

        $method = (string) ($filters['payment_method'] ?? '');
        if (in_array($method, self::METHODS, true)) {
            $q->where('payment_method', $method);
        }

        $status = (string) ($filters['status'] ?? '');
        if (in_array($status, self::STATUSES, true)) {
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

        return $q->orderBy('payments.' . $sort, $direction);
    }

    /* Helpers */

    public function allocatedAmount(): float
    {
        return (float) $this->allocations()->sum('amount');
    }

    public function unallocatedAmount(): float
    {
        return max(0, (float) $this->amount - $this->allocatedAmount());
    }

    /**
     * Distribute a payment across invoices in FIFO order (oldest due first).
     * Any remainder is moved into a student credit.
     */
    public function allocateToInvoices(?int $userId = null): void
    {
        DB::transaction(function () use ($userId): void {
            $remaining = (float) $this->amount - $this->allocatedAmount();

            if ($remaining <= 0) {
                return;
            }

            $invoices = FeeInvoice::query()
                ->where('student_id', $this->student_id)
                ->whereIn('status', ['issued', 'partially_paid', 'overdue'])
                ->where('balance', '>', 0)
                ->orderByRaw('due_date IS NULL, due_date ASC')
                ->orderBy('invoice_date')
                ->get();

            foreach ($invoices as $invoice) {
                if ($remaining <= 0) {
                    break;
                }

                $existing = PaymentAllocation::query()
                    ->where('payment_id', $this->id)
                    ->where('fee_invoice_id', $invoice->id)
                    ->value('amount') ?? 0;

                $available = (float) $invoice->balance - (float) $existing;
                if ($available <= 0) {
                    continue;
                }

                $applied = min($remaining, $available);

                if ($existing > 0) {
                    PaymentAllocation::query()
                        ->where('payment_id', $this->id)
                        ->where('fee_invoice_id', $invoice->id)
                        ->update(['amount' => (float) $existing + $applied]);
                } else {
                    PaymentAllocation::create([
                        'payment_id' => $this->id,
                        'fee_invoice_id' => $invoice->id,
                        'amount' => $applied,
                        'allocated_at' => now(),
                        'allocated_by' => $userId ?? auth()->id(),
                    ]);
                }

                $invoice->recalculate();
                $remaining -= $applied;
            }

            if ($remaining > 0) {
                StudentCredit::create([
                    'student_id' => $this->student_id,
                    'payment_id' => $this->id,
                    'credit_number' => StudentCredit::generateCreditNumber(),
                    'amount' => $remaining,
                    'balance' => $remaining,
                    'currency' => $this->currency,
                    'source_type' => 'payment',
                    'source_id' => $this->id,
                    'status' => 'available',
                    'created_by' => $userId ?? auth()->id(),
                ]);
            }
        });
    }
}