<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ExamScope */
class ExamScopeResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'exam_id' => $this->exam_id,
            'scope_type' => $this->scope_type,
            'scope_id' => $this->scope_id,
            'scope' => $this->whenLoaded('scope', fn() => [
                'id' => $this->scope->id,
                'name' => $this->scope->name ?? null,
                'code' => $this->scope->code ?? null,
            ]),
        ];
    }
}