<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Stream */
class StreamResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'is_active' => (bool) $this->is_active,
            'classes_count' => $this->whenCounted('classes'),
            'class_streams_count' => $this->whenCounted('classStreams'),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}