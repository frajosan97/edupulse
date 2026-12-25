<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Models\PaymentMethod;
use App\Models\PaymentMethodCredential;
use App\Support\PaymentMethodSchema;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PaymentMethodService
{
    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginate(array $filters, int $perPage = 25): LengthAwarePaginator
    {
        return PaymentMethod::query()
            ->with('credentials:id,payment_method_id,key')
            ->when(!empty($filters['search']), function ($q) use ($filters) {
                $term = '%' . addcslashes((string) $filters['search'], '\\%_') . '%';
                $q->where(function ($w) use ($term) {
                    $w->where('name', 'like', $term)
                        ->orWhere('type', 'like', $term);
                });
            })
            ->when(!empty($filters['type']), fn($q) => $q->where('type', $filters['type']))
            ->when(
                isset($filters['is_active']) && $filters['is_active'] !== '',
                fn($q) => $q->where('is_active', (bool) $filters['is_active'])
            )
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): PaymentMethod
    {
        return DB::transaction(function () use ($data): PaymentMethod {
            $schema = PaymentMethodSchema::for($data['type']);
            $this->assertRequiredCredentials($data['type'], $data['credentials'] ?? []);

            if (!empty($data['is_default'])) {
                PaymentMethod::query()->update(['is_default' => false]);
            }

            $method = PaymentMethod::query()->create([
                'type' => $data['type'],
                'name' => $data['name'],
                'is_active' => (bool) ($data['is_active'] ?? false),
                'is_default' => (bool) ($data['is_default'] ?? false),
                'instructions' => $data['instructions'] ?? null,
                'sort_order' => (int) ($data['sort_order'] ?? 0),
            ]);

            $this->syncCredentials($method, $data['credentials'] ?? [], $schema);

            return $method->fresh()->load('credentials');
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(PaymentMethod $method, array $data): PaymentMethod
    {
        return DB::transaction(function () use ($method, $data): PaymentMethod {
            $type = $data['type'] ?? $method->type;
            $schema = PaymentMethodSchema::for($type);
            $this->assertRequiredCredentials($type, $data['credentials'] ?? []);

            if (!empty($data['is_default'])) {
                PaymentMethod::query()
                    ->where('id', '!=', $method->id)
                    ->update(['is_default' => false]);
            }

            $method->update([
                'type' => $type,
                'name' => $data['name'],
                'is_active' => (bool) ($data['is_active'] ?? $method->is_active),
                'is_default' => (bool) ($data['is_default'] ?? $method->is_default),
                'instructions' => $data['instructions'] ?? null,
                'sort_order' => (int) ($data['sort_order'] ?? $method->sort_order),
            ]);

            $this->syncCredentials($method, $data['credentials'] ?? [], $schema);

            return $method->fresh()->load('credentials');
        });
    }

    public function toggle(PaymentMethod $method): PaymentMethod
    {
        $method->update(['is_active' => !$method->is_active]);

        if (!$method->is_active && $method->is_default) {
            $method->update(['is_default' => false]);
        }

        return $method->fresh();
    }

    public function delete(PaymentMethod $method): void
    {
        // Refuse if any payment or refund references this method.
        $hasPayments = $method->payments()->exists() ?? false;
        if ($hasPayments) {
            throw new \DomainException(
                'Cannot delete a payment method that has recorded payments. Deactivate it instead.'
            );
        }

        $method->delete();
    }

    /**
     * @param  array<string, mixed>  $credentials
     */
    private function syncCredentials(PaymentMethod $method, array $credentials, array $schema): void
    {
        foreach ($schema['keys'] as $key => $meta) {
            $value = $credentials[$key] ?? null;

            if ($value === null || $value === '') {
                // Remove only if optional; required keys were validated already.
                if (empty($meta['required'])) {
                    $method->credentials()->where('key', $key)->delete();
                }
                continue;
            }

            PaymentMethodCredential::query()->updateOrCreate(
                ['payment_method_id' => $method->id, 'key' => $key],
                ['value' => $value],
            );
        }
    }

    /**
     * @param  array<string, mixed>  $credentials
     */
    private function assertRequiredCredentials(string $type, array $credentials): void
    {
        $schema = PaymentMethodSchema::for($type);
        $missing = [];

        foreach ($schema['keys'] as $key => $meta) {
            if (!empty($meta['required']) && blank($credentials[$key] ?? null)) {
                $missing["credentials.{$key}"] = "{$meta['label']} is required.";
            }
        }

        if (!empty($missing)) {
            throw ValidationException::withMessages($missing);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function formOptions(): array
    {
        return [
            'types' => PaymentMethodSchema::options(),
        ];
    }
}