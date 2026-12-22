<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Refund extends Model
{
    use HasFactory;

    public const STATUSES = ['pending', 'approved', 'rejected', 'processed', 'cancelled'];
    public const METHODS = ['cash', 'bank_transfer', 'cheque', 'mpesa', 'card', 'other'];
    public const CODE_PREFIX = 'RF-';

    protected $fillable = [
        'student_id',
        'student_credit_id',
        'payment_id',
        'financial_account_id',
        'journal_entry_id',
        'refund_number',
        'refund_method',
        'reference_number',
        'amount',
        'currency',
        'reason',
        'status',
        'requested_by',
        'approved_by',
        'approved_at',
        'processed_at',
        'processed_by',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'approved_at' => 'datetime',
            'processed_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $refund): void {
            if (blank($refund->refund_number)) {
                $refund->refund_number = static::generateRefundNumber();
            }
        });
    }

    public static function generateRefundNumber(): string
    {
        $prefix = self::CODE_PREFIX . now()->format('Ymd') . '-';
        $last = static::query()
            ->where('refund_number', 'like', $prefix . '%')
            ->orderByDesc('refund_number')
            ->value('refund_number');

        $seq = 1;
        if ($last && preg_match('/(\d+)$/', (string) $last, $m)) {
            $seq = ((int) $m[1]) + 1;
        }

        return $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function credit(): BelongsTo
    {
        return $this->belongsTo(StudentCredit::class, 'student_credit_id');
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    public function financialAccount(): BelongsTo
    {
        return $this->belongsTo(FinancialAccount::class);
    }

    public function journalEntry(): BelongsTo
    {
        return $this->belongsTo(JournalEntry::class);
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function processor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by');
    }

    public function scopePending(Builder $q): Builder
    {
        return $q->where('status', 'pending');
    }

    public function scopeApproved(Builder $q): Builder
    {
        return $q->where('status', 'approved');
    }

    public function scopeProcessed(Builder $q): Builder
    {
        return $q->where('status', 'processed');
    }
}