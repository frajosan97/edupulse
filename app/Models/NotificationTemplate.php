<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class NotificationTemplate extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'event',
        'channel',
        'subject',
        'message',
        'variables',
        'is_active',
    ];

    protected $casts = [
        'variables' => 'array',
        'is_active' => 'boolean',
    ];

    // Scopes
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForEvent($query, string $event)
    {
        return $query->where('event', $event);
    }

    public function scopeForChannel($query, string $channel)
    {
        return $query->where('channel', $channel);
    }

    // Helpers
    public static function findFor(string $event, string $channel): ?self
    {
        return static::active()
            ->forEvent($event)
            ->forChannel($channel)
            ->first();
    }

    public function render(array $data = []): array
    {
        $subject = $this->subject;
        $message = $this->message;

        foreach ($data as $key => $value) {
            $placeholder = '{{' . $key . '}}';
            $subject = $subject ? str_replace($placeholder, (string) $value, $subject) : null;
            $message = str_replace($placeholder, (string) $value, $message);
        }

        return [
            'subject' => $subject,
            'message' => $message,
        ];
    }
}