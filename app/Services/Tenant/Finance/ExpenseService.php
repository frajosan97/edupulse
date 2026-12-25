<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\ExpenseFilters;
use App\Enums\Currency;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\FinanceVendor;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class ExpenseService
{
    public function paginate(ExpenseFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with(['category:id,name', 'vendor:id,name'])
            ->orderBy($filters->sort, $filters->dir)
            ->orderByDesc('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function create(array $data): Expense
    {
        return DB::transaction(function () use ($data): Expense {
            $subtotal = (float) ($data['subtotal'] ?? 0);
            $tax = (float) ($data['tax'] ?? 0);
            $total = $subtotal + $tax;

            return Expense::query()->create([
                'expense_number' => $data['expense_number'] ?? $this->generateExpenseNumber(),
                'description' => $data['description'],
                'reference_number' => $data['reference_number'] ?? null,
                'expense_date' => $data['expense_date'] ?? now()->toDateString(),
                'subtotal' => $subtotal,
                'tax' => $tax,
                'total' => $total,
                'amount_paid' => 0,
                'balance' => $total,
                'currency' => Currency::defaultCode(),
                'status' => 'draft',
                'expense_category_id' => (int) $data['expense_category_id'],
                'finance_vendor_id' => !empty($data['vendor_id'])
                    ? (int) $data['vendor_id'] : null,
                'notes' => $data['notes'] ?? null,
                'created_by' => auth()->id(),
            ])->load(['category:id,name', 'vendor:id,name']);
        });
    }

    public function update(Expense $expense, array $data): Expense
    {
        if (!in_array($expense->status, ['draft', 'pending'], true)) {
            throw new \DomainException('Only draft or pending expenses can be edited.');
        }

        return DB::transaction(function () use ($expense, $data): Expense {
            $subtotal = (float) ($data['subtotal'] ?? $expense->subtotal);
            $tax = (float) ($data['tax'] ?? $expense->tax);
            $total = $subtotal + $tax;

            $expense->update([
                'description' => $data['description'],
                'reference_number' => $data['reference_number'] ?? $expense->reference_number,
                'expense_date' => $data['expense_date'] ?? $expense->expense_date,
                'subtotal' => $subtotal,
                'tax' => $tax,
                'total' => $total,
                'balance' => max(0, $total - (float) $expense->amount_paid),
                'expense_category_id' => (int) $data['expense_category_id'],
                'finance_vendor_id' => !empty($data['vendor_id'])
                    ? (int) $data['vendor_id'] : null,
                'notes' => $data['notes'] ?? $expense->notes,
            ]);

            return $expense->fresh()->load(['category:id,name', 'vendor:id,name']);
        });
    }

    public function submit(Expense $expense): Expense
    {
        if ($expense->status !== 'draft') {
            throw new \DomainException('Only draft expenses can be submitted.');
        }

        $expense->update(['status' => 'pending']);

        return $expense->fresh();
    }

    public function approve(Expense $expense): Expense
    {
        if (!in_array($expense->status, ['draft', 'pending'], true)) {
            throw new \DomainException('Only draft or pending expenses can be approved.');
        }

        $expense->update(['status' => 'approved']);

        return $expense->fresh();
    }

    public function reject(Expense $expense, ?string $notes = null): Expense
    {
        if (!in_array($expense->status, ['draft', 'pending'], true)) {
            throw new \DomainException('Only draft or pending expenses can be rejected.');
        }

        $expense->update([
            'status' => 'draft',
            'notes' => $notes ?? $expense->notes,
        ]);

        return $expense->fresh();
    }

    public function cancel(Expense $expense): Expense
    {
        if (in_array($expense->status, ['paid', 'cancelled'], true)) {
            throw new \DomainException('Paid or already-cancelled expenses cannot be cancelled.');
        }

        $expense->update(['status' => 'cancelled']);

        return $expense->fresh();
    }

    public function delete(Expense $expense): void
    {
        if (!in_array($expense->status, ['draft', 'pending'], true)) {
            throw new \DomainException('Only draft or pending expenses can be deleted.');
        }

        if ($expense->payments()->exists()) {
            throw new \DomainException('Expenses with payments cannot be deleted.');
        }

        $expense->delete();
    }

    public function loadForShow(Expense $expense): Expense
    {
        return $expense->load([
            'category:id,name',
            'vendor:id,name',
            'payments',
        ]);
    }

    /** @return array<string, mixed> */
    public function formOptions(): array
    {
        return [
            'expense_categories' => ExpenseCategory::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(fn($c): array => ['value' => $c->id, 'label' => $c->name])
                ->all(),
            'vendors' => FinanceVendor::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(fn($v): array => ['value' => $v->id, 'label' => $v->name])
                ->all(),
        ];
    }

    private function filteredQuery(ExpenseFilters $filters): Builder
    {
        return Expense::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('expense_number', 'like', $term)
                        ->orWhere('description', 'like', $term)
                        ->orWhere('reference_number', 'like', $term);
                });
            })
            ->when($filters->status !== null, fn(Builder $q) => $q->where('status', $filters->status))
            ->when($filters->expenseCategoryId !== null, fn(Builder $q) => $q->where('expense_category_id', $filters->expenseCategoryId))
            ->when($filters->vendorId !== null, fn(Builder $q) => $q->where('finance_vendor_id', $filters->vendorId));
    }

    private function generateExpenseNumber(): string
    {
        $prefix = 'EXP-' . now()->format('Ymd') . '-';
        $last = Expense::query()
            ->where('expense_number', 'like', $prefix . '%')
            ->orderByDesc('expense_number')
            ->lockForUpdate()
            ->value('expense_number');

        $seq = 1;
        if ($last && preg_match('/(\d+)$/', (string) $last, $m)) {
            $seq = ((int) $m[1]) + 1;
        }

        return $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }
}