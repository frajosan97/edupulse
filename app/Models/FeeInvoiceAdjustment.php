<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FeeInvoiceAdjustment extends Model
{
    use HasFactory;

    public const TYPES = ['discount', 'scholarship', 'bursary', 'waiver', 'credit'];

    protected $fillable = [
        'fee_invoice_id',
        'student_financial_aid_id',
        'adjustment_type',
        'description',
        'amount',
        'approved_by',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'approved_at' => 'datetime',
        ];
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(FeeInvoice::class, 'fee_invoice_id');
    }

    public function financialAid(): BelongsTo
    {
        return $this->belongsTo(StudentFinancialAid::class, 'student_financial_aid_id');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}