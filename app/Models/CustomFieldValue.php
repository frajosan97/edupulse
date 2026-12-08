<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class CustomFieldValue extends Model
{
    use HasFactory;

    protected $fillable = [
        'custom_field_id',
        'customizable_type',
        'customizable_id',
        'value',
    ];

    // Relationships
    public function customField(): BelongsTo
    {
        return $this->belongsTo(CustomField::class);
    }

    public function customizable(): MorphTo
    {
        return $this->morphTo();
    }

    // Helpers
    public function getTypedValueAttribute()
    {
        if (!$this->customField) {
            return $this->value;
        }

        return match ($this->customField->field_type) {
            'number' => is_numeric($this->value) ? (float) $this->value : null,
            'checkbox' => filter_var($this->value, FILTER_VALIDATE_BOOLEAN),
            'date' => $this->value ? \Carbon\Carbon::parse($this->value) : null,
            'select' => $this->value,
            default => $this->value,
        };
    }
}