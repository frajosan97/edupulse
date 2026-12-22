<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\StudentSubject;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StudentSubject
 */
class StudentSubjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $subject = $this->relationLoaded('subject') ? $this->subject : null;

        return [
            'id' => $this->id,
            'subject_id' => $this->subject_id,
            'subject_code' => $subject?->code,
            'subject_name' => $subject?->name,
            'subject_short_name' => $subject?->short_name,
            'subject_type' => $subject?->type,
            'subject_display_name' => $subject?->display_name,
            'status' => $this->status,
            'selected_at' => $this->selected_at,
            'remarks' => $this->remarks,
            'is_active' => $this->is_active,
            'display_label' => $this->display_label,
        ];
    }
}