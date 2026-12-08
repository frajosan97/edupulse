<?php

declare(strict_types=1);

namespace App\Models\Landlord;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Payment extends Model
{
    use SoftDeletes;

    public const STATUSES = [
        'pending',
        'completed',
        'failed',
        'refunded',
    ];

    public const SORTS = [
        'amount',
        'payment_date',
        'status',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'payment_date';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    /**
     * JSON keys inside `payment_details` that the free-text search scans.
     * Add keys here as new methods introduce searchable fields.
     */
    public const SEARCHABLE_DETAIL_KEYS = [
        'transaction_id',
        'reference',
        'payer_name',
        'payer_phone',
        'account_no',
        'bank_name',
    ];

    protected $fillable = [
        'invoice_id',
        'payment_method_id',
        'amount',
        'payment_date',
        'status',
        'payment_details',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'payment_date' => 'date',
            'payment_details' => 'array',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    public function paymentMethod(): BelongsTo
    {
        return $this->belongsTo(PaymentMethod::class);
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeCompleted(Builder $query): Builder
    {
        return $query->where('status', 'completed');
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeFailed(Builder $query): Builder
    {
        return $query->where('status', 'failed');
    }

    public function scopeForInvoice(Builder $query, int $invoiceId): Builder
    {
        return $query->where('invoice_id', $invoiceId);
    }

    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        $status = (string) ($filters['status'] ?? '');

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower(
            (string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION)
        );

        if ($search !== '') {
            $this->applySearch($query, $search);
        }

        if (in_array($status, self::STATUSES, true)) {
            $query->where('status', $status);
        }

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('payments.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Internals
    |--------------------------------------------------------------------------
    */

    /**
     * Search the top-level JSON keys defined in SEARCHABLE_DETAIL_KEYS.
     *
     * Uses driver-aware syntax:
     * - MySQL 5.7+/8: JSON_UNQUOTE(JSON_EXTRACT(...)) LIKE ?
     * - PostgreSQL:   payment_details->>'key' ILIKE ?
     * - SQLite:       json_extract(payment_details, '$.key') LIKE ?
     */
    protected function applySearch(Builder $query, string $search): void
    {
        $term = '%' . addcslashes($search, '\\%_') . '%';
        $driver = $query->getModel()->getConnection()->getDriverName();

        $query->where(function (Builder $q) use ($term, $driver): void {
            // Notes is a plain column — always searchable.
            $q->where('notes', 'like', $term);

            foreach (self::SEARCHABLE_DETAIL_KEYS as $key) {
                match ($driver) {
                    'pgsql' => $q->orWhereRaw(
                        "payment_details->>? ILIKE ?",
                        [$key, $term]
                    ),
                    'sqlite' => $q->orWhereRaw(
                        "json_extract(payment_details, ?) LIKE ?",
                        ['$.' . $key, $term]
                    ),
                    default => $q->orWhereRaw(
                        "JSON_UNQUOTE(JSON_EXTRACT(payment_details, ?)) LIKE ?",
                        ['$.' . $key, $term]
                    ),
                };
            }
        });
    }
}