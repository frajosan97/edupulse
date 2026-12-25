<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PaymentMethod extends Model
{
    use HasFactory;

    protected $fillable = [
        'type',
        'name',
        'is_active',
        'is_default',
        'instructions',
        'sort_order',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_default' => 'boolean',
        'sort_order' => 'integer',
    ];

    // ------------------------------------------------------------------
    // Relationships
    // ------------------------------------------------------------------

    public function credentials(): HasMany
    {
        return $this->hasMany(PaymentMethodCredential::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    /**
     * Get a single decrypted credential value by key.
     */
    public function credential(string $key): ?string
    {
        $credential = $this->credentials->firstWhere('key', $key);

        return $credential?->value;
    }

    /**
     * Get all credentials as a key => decrypted value array.
     */
    public function credentialsMap(): array
    {
        return $this->credentials
            ->pluck('value', 'key')
            ->toArray();
    }

    /**
     * Check whether all required keys for this method type are present.
     */
    public function hasRequiredCredentials(): bool
    {
        $required = config("payment_methods.{$this->type}.required_keys", []);

        if (empty($required)) {
            return true;
        }

        $present = $this->credentials->pluck('key')->all();

        return empty(array_diff($required, $present));
    }

    // ------------------------------------------------------------------
    // Scopes
    // ------------------------------------------------------------------

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeDefault($query)
    {
        return $query->where('is_default', true);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }
}