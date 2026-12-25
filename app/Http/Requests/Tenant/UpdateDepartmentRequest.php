<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Department;
use App\Models\User;
use App\Services\Tenant\DepartmentService;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDepartmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Department $department */
        $department = $this->route('department');

        return $this->user()->can('update', $department);
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        /** @var Department $department */
        $department = $this->route('department');

        /** @var DepartmentService $service */
        $service = app(DepartmentService::class);

        $usesFaculties = $service->usesFaculties();
        $usesSchools = $service->usesSchools();

        return [
            'faculty_id' => $usesFaculties
                ? ['nullable', 'integer', Rule::exists('faculties', 'id')->whereNull('deleted_at')]
                : ['prohibited'],

            'school_id' => $usesSchools
                ? ['nullable', 'integer', Rule::exists('schools', 'id')->whereNull('deleted_at')]
                : ['prohibited'],

            'head_of_department_id' => [
                'nullable',
                'integer',
                'exists:users,id',
                $this->headOfDepartmentRule(),
            ],

            'name' => ['required', 'string', 'max:180'],
            'code' => [
                'required',
                'string',
                'max:60',
                Rule::unique('departments', 'code')
                    ->ignore($department->id)
                    ->whereNull('deleted_at'),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'is_active' => ['boolean'],
        ];
    }

    /**
     * The selected head of department must be an active staff member.
     * Assumes Spatie-style `roles` relation with a `name` column.
     */
    private function headOfDepartmentRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if ($value === null || $value === '') {
                return;
            }

            $user = User::query()->find($value);

            if (!$user) {
                return; // `exists:users,id` already covers this
            }

            if ($user->status !== User::STATUS_ACTIVE) {
                $fail(__('The selected head of department must be an active staff member.'));
                return;
            }

            if (!$user->hasAnyRole(User::STAFF_ROLES)) {
                $fail(__('The selected head of department must have a staff role.'));
            }
        };
    }
}