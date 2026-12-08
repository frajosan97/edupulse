<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class CustomField extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'entity_type',
        'name',
        'field_key',
        'field_type',
        'options',
        'help_text',
        'placeholder',
        'is_required',
        'is_active',
        'display_order',
    ];

    protected $casts = [
        'options' => 'array',
        'is_required' => 'boolean',
        'is_active' => 'boolean',
        'display_order' => 'integer',
    ];

    // Relationships
    public function values(): MorphMany
    {
        return $this->hasMany(CustomFieldValue::class);
    }

    // Scopes
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForEntity($query, string $entityType)
    {
        return $query->where('entity_type', $entityType);
    }

    public function scopeOrdered($query)
    {
        return $query->orderBy('display_order');
    }

    // Helpers
    public function hasOptions(): bool
    {
        return in_array($this->field_type, ['select', 'radio', 'checkbox'])
            && !empty($this->options);
    }
}