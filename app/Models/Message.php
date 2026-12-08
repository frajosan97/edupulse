<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string|null $message_type
 * @property string|null $message_id
 * @property string $mobile
 * @property string|null $message
 * @property int|null $response_code
 * @property string|null $response_description
 * @property int|null $network_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read bool $was_successful
 * @property-read bool $is_failed
 */
class Message extends Model
{
    use HasFactory, SoftDeletes;

    /* -----------------------------------------------------------------
     | Common message types (SMS gateway conventions)
     |-----------------------------------------------------------------*/

    public const TYPE_SMS = 'sms';
    public const TYPE_WHATSAPP = 'whatsapp';
    public const TYPE_PUSH = 'push';

    /* -----------------------------------------------------------------
     | Common SMS gateway response codes
     |-----------------------------------------------------------------*/

    public const RESPONSE_SUCCESS = 0;
    public const RESPONSE_FAILED = 1;
    public const RESPONSE_INVALID = 2;
    public const RESPONSE_INSUFFICIENT_CREDIT = 3;

    protected $fillable = [
        'message_type',
        'message_id',
        'mobile',
        'message',
        'response_code',
        'response_description',
        'network_id',
    ];

    protected $casts = [
        'response_code' => 'integer',
        'network_id' => 'integer',
    ];

    /* -----------------------------------------------------------------
     | Accessors
     |-----------------------------------------------------------------*/

    /**
     * A response_code of 0 (or a 2xx-ish success string) means delivered.
     * Adjust the match once you know your gateway's exact success codes.
     */
    protected function wasSuccessful(): \Illuminate\Database\Eloquent\Casts\Attribute
    {
        return \Illuminate\Database\Eloquent\Casts\Attribute::get(
            fn(): bool => $this->response_code === self::RESPONSE_SUCCESS
                || str_contains((string) $this->response_description, 'Success')
        );
    }

    protected function isFailed(): \Illuminate\Database\Eloquent\Casts\Attribute
    {
        return \Illuminate\Database\Eloquent\Casts\Attribute::get(
            fn(): bool => $this->response_code !== null
                && !$this->was_successful
        );
    }

    /**
     * Mask the phone number for logs / display: 2547** ***123.
     */
    protected function maskedMobile(): \Illuminate\Database\Eloquent\Casts\Attribute
    {
        return \Illuminate\Database\Eloquent\Casts\Attribute::get(function (): string {
            $mobile = (string) $this->attributes['mobile'];

            if (strlen($mobile) <= 6) {
                return $mobile;
            }

            return substr($mobile, 0, 4)
                . str_repeat('*', max(0, strlen($mobile) - 7))
                . substr($mobile, -3);
        });
    }

    /* -----------------------------------------------------------------
     | Scopes
     |-----------------------------------------------------------------*/

    public function scopeSuccessful($query)
    {
        return $query->where('response_code', self::RESPONSE_SUCCESS);
    }

    public function scopeFailed($query)
    {
        return $query->whereNotNull('response_code')
            ->where('response_code', '!=', self::RESPONSE_SUCCESS);
    }

    public function scopePending($query)
    {
        return $query->whereNull('response_code');
    }

    public function scopeForMobile($query, string $mobile)
    {
        return $query->where('mobile', $mobile);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('message_type', $type);
    }

    public function scopeRecent($query, int $days = 7)
    {
        return $query->where('created_at', '>=', now()->subDays($days));
    }

    /* -----------------------------------------------------------------
     | Helpers
     |-----------------------------------------------------------------*/

    /**
     * Record the gateway's response for an outbound message.
     */
    public function recordResponse(
        int $code,
        ?string $description = null,
        ?string $messageId = null,
        ?int $networkId = null
    ): bool {
        return $this->update([
            'response_code' => $code,
            'response_description' => $description,
            'message_id' => $messageId ?? $this->message_id,
            'network_id' => $networkId ?? $this->network_id,
        ]);
    }

    /**
     * Create an outbound message log entry before dispatch.
     */
    public static function queueOutbound(
        string $mobile,
        string $message,
        string $type = self::TYPE_SMS
    ): self {
        return static::create([
            'mobile' => $mobile,
            'message' => $message,
            'message_type' => $type,
        ]);
    }
}