<?php

namespace App\Http\Resources\Landlord\Module;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ModuleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'code' => $this->code,

            'order_number' => $this->order_number,
            'icon' => $this->icon,
            'description' => $this->description,

            'base_price' => $this->base_price,
            'included_students' => $this->included_students,
            'per_student_price' => $this->per_student_price,
            'max_bill_amount' => $this->max_bill_amount,

            'featured' => $this->featured,
            'is_active' => $this->is_active,
            'features' => $this->features ?? [],

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
