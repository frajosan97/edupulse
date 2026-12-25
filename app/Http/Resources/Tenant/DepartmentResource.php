<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DepartmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'faculty_id' => $this->faculty_id,
            'school_id' => $this->school_id,
            'head_of_department_id' => $this->head_of_department_id,
            'name' => $this->name,
            'code' => $this->code,
            'description' => $this->description,
            'email' => $this->email,
            'phone' => $this->phone,
            'is_active' => (bool) $this->is_active,
            'display_name' => $this->display_name,
            'full_label' => $this->full_label,

            'faculty' => $this->whenLoaded('faculty', fn() => [
                'id' => $this->faculty->id,
                'name' => $this->faculty->name,
                'code' => $this->faculty->code,
            ]),

            'school' => $this->whenLoaded('school', fn() => [
                'id' => $this->school->id,
                'faculty_id' => $this->school->faculty_id,
                'name' => $this->school->name,
                'code' => $this->school->code,
            ]),

            'head_of_department' => $this->whenLoaded('headOfDepartment', fn() => [
                'id' => $this->headOfDepartment->id,
                'name' => $this->headOfDepartment->name,
                'email' => $this->headOfDepartment->email,
            ]),

            'programmes_count' => $this->whenCounted('programmes'),
            'subjects_count' => $this->whenCounted('subjects'),

            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'deleted_at' => $this->deleted_at?->toISOString(),
        ];
    }
}