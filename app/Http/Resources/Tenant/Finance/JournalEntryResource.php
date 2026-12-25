<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Finance;

use App\Models\JournalEntry;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin JournalEntry */
class JournalEntryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'entry_number' => $this->entry_number,
            'entry_date' => $this->entry_date?->toDateString(),
            'description' => $this->description,
            'status' => $this->status,
            'source_type' => $this->source_type,
            'source_id' => $this->source_id,
            'remarks' => $this->remarks,
            'academic_year_id' => $this->academic_year_id,
            'academic_period_id' => $this->academic_period_id,
            'posted_by' => $this->posted_by,
            'posted_at' => $this->posted_at?->toIso8601String(),
            'reversed_by' => $this->reversed_by,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),

            'poster' => $this->whenLoaded('poster', fn() => [
                'id' => $this->poster->id,
                'name' => $this->poster->name,
            ]),

            'lines' => JournalEntryLineResource::collection(
                $this->whenLoaded('lines')
            ),

            'totals' => [
                'debit' => (float) $this->lines->sum('debit'),
                'credit' => (float) $this->lines->sum('credit'),
                'is_balanced' => $this->isBalanced(),
            ],

            'abilities' => $this->when($user !== null, fn(): array => [
                'update' => $this->status === 'draft' && $user->can('update', $this->resource),
                'delete' => $this->status === 'draft' && $user->can('delete', $this->resource),
                'post' => $this->status === 'draft' && $user->can('post', $this->resource),
                'reverse' => $this->status === 'posted' && $user->can('reverse', $this->resource),
            ]),
        ];
    }
}