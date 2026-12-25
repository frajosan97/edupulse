<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentMethodCredential extends Model
{
    use HasFactory;

    protected $fillable = [
        'payment_method_id',
        'key',
        'value',
    ];

    protected $casts = [
        // Laravel's built-in encryption (AES-256-CBC using APP_KEY).
        // Decrypts automatically on read, encrypts on write.
        'value' => 'encrypted',
    ];

    // Never expose the ciphertext/plaintext in JSON responses.
    protected $hidden = [
        'value',
    ];

    // ------------------------------------------------------------------
    // Relationships
    // ------------------------------------------------------------------

    public function paymentMethod(): BelongsTo
    {
        return $this->belongsTo(PaymentMethod::class);
    }
}