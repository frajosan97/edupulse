<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudentCredit extends Model
{
    use HasFactory;

    public const STATUSES = ['available', 'partially_used', 'used', 'refunded', 'cancelled'];
    public const CODE_PREFIX = 'CR-';

    protected $fillable = [
        'student_id', 'payment_id', 'credit_number', 'amount',
        'amount_used', 'amount_refunded', 'balance', 'currency',
        'source_type', 'source_id', 'status', 'notes', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'amount_used' => 'decimal:2',
            'amount_refunded' => 'decimal:2',
            'balance' => 'decimal:2',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $credit): void {
            if (blank($credit->credit_number)) {
                $credit->credit_number = static::generateCreditNumber();
            }
        });
    }

    public static function generateCreditNumber(): string
    {
        $prefix = self::CODE_PREFIX . now()->format('Ymd') . '-';
        $last = static::query()
            ->where('credit_number', 'like', $prefix . '%')
            ->orderByDesc('credit_number')
            ->value('credit_number');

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

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(StudentCreditApplication::class);
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    public function scopeAvailable(Builder $q): Builder
    {
        return $q->whereIn('status', ['available', 'partially_used'])->where('balance', '>', 0);
    }

    public function scopeForStudent(Builder $q, int $studentId): Builder
    {
        return $q->where('student_id', $studentId);
    }

    /* Helpers */

    public function recalculate(): void
    {
        $used = (float) $this->applications()->sum('amount');
        $refunded = (float) $this->refunds()
            ->whereIn('status', ['approved', 'processed'])
            ->sum('amount');

        $balance = max(0, (float) $this->amount - $used - $refunded);

        $status = 'available';
        if ($balance <= 0) {
            $status = $refunded > 0 && $used <= 0 ? 'refunded' : 'used';
        } elseif ($used > 0 || $refunded > 0) {
            $status = 'partially_used';
        }

        $this->forceFill([
            'amount_used' => $used,
            'amount_refunded' => $refunded,
            'balance' => $balance,
            'status' => $status,
        ])->save();
    }
}