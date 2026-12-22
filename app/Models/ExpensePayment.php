<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExpensePayment extends Model
{
    use HasFactory;

    public const STATUSES = ['pending', 'completed', 'failed', 'reversed'];
    public const METHODS = ['cash', 'bank_transfer', 'cheque', 'mpesa', 'card', 'other'];

    protected $fillable = [
        'expense_id',
        'financial_account_id',
        'journal_entry_id',
        'payment_number',
        'payment_method',
        'reference_number',
        'amount',
        'currency',
        'paid_at',
        'status',
        'paid_by',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'paid_at' => 'datetime',
        ];
    }

    public function expense(): BelongsTo
    {
        return $this->belongsTo(Expense::class);
    }

    public function financialAccount(): BelongsTo
    {
        return $this->belongsTo(FinancialAccount::class);
    }

    public function journalEntry(): BelongsTo
    {
        return $this->belongsTo(JournalEntry::class);
    }

    public function payer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }

    public function scopeCompleted(Builder $q): Builder
    {
        return $q->where('status', 'completed');
    }

    protected static function booted(): void
    {
        static::saved(function (self $payment): void {
            $payment->expense?->recalculate();
        });

        static::deleted(function (self $payment): void {
            $payment->expense?->recalculate();
        });
    }
}