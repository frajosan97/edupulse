<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\ClassStream */
class ClassStreamResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'class_id' => $this->class_id,
            'stream_id' => $this->stream_id,
            'capacity' => $this->capacity,
            'is_active' => (bool) $this->is_active,
            'enrolled_count' => $this->enrolled_count,
            'is_full' => $this->is_full,
            'available_slots' => $this->available_slots,
            'class' => $this->whenLoaded('class', fn() => [
                'id' => $this->class->id,
                'name' => $this->class->name,
                'code' => $this->class->code,
            ]),
            'stream' => $this->whenLoaded('stream', fn() => [
                'id' => $this->stream->id,
                'name' => $this->stream->name,
                'code' => $this->stream->code,
            ]),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}