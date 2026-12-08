<?php

declare(strict_types=1);

namespace App\Http\Requests\Landlord\Tenant;

use App\Models\Landlord\Domain;
use App\Models\Landlord\Tenant;
use App\Models\Landlord\TenantModule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTenantRequest extends FormRequest
{
    private const DOMAIN_REGEX = '/^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/';

    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize domain names up-front so the `unique` rule compares the
     * same lower-cased value that TenantService::syncDomains() will persist.
     */
    protected function prepareForValidation(): void
    {
        $domains = $this->input('domains');

        if (!is_array($domains)) {
            return;
        }

        foreach ($domains as $index => $domain) {
            if (!is_array($domain) || !isset($domain['domain'])) {
                continue;
            }

            $domains[$index]['domain'] = strtolower(trim((string) $domain['domain']));
        }

        $this->merge(['domains' => $domains]);
    }

    public function rules(): array
    {
        $tenant = $this->route('tenant');

        $tenantId = $tenant instanceof Tenant
            ? $tenant->getKey()
            : $tenant;

        $rules = [
            'name' => ['sometimes', 'required', 'string', 'max:255'],

            'institution_type' => [
                'sometimes',
                'required',
                Rule::in(['primary', 'secondary', 'college', 'university']),
            ],

            'contact_name' => ['sometimes', 'required', 'string', 'max:255'],

            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('tenants', 'email')->ignore($tenantId),
            ],

            'billing_email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'address' => ['sometimes', 'nullable', 'string', 'max:1000'],

            'county_id' => ['sometimes', 'nullable', 'integer', Rule::exists('counties', 'id')],
            'constituency_id' => ['sometimes', 'nullable', 'integer', Rule::exists('constituencies', 'id')],
            'ward_id' => ['sometimes', 'nullable', 'integer', Rule::exists('wards', 'id')],

            'domains' => ['sometimes', 'array'],
            'domains.*' => ['required', 'array'],

            'domains.*.id' => [
                'sometimes',
                'nullable',
                'integer',
                // Must belong to this tenant. Soft-deleted rows are allowed
                // because syncDomains() restores them.
                Rule::exists('domains', 'id')->where(function ($query) use ($tenantId) {
                    $query->where('tenant_id', $tenantId);
                }),
            ],

            'domains.*.domain' => [
                'required',
                'string',
                'max:253',
                'regex:' . self::DOMAIN_REGEX,
            ],

            'domains.*.is_primary' => ['sometimes', 'boolean'],

            'modules' => ['sometimes', 'array'],
            'modules.*' => ['required', 'array'],

            'modules.*.module_id' => [
                'required',
                'integer',
                Rule::exists('modules', 'id')->where('is_active', true),
            ],

            'modules.*.student_count' => ['required', 'integer', 'min:0'],
            'modules.*.billing_cycle' => ['required', Rule::in(TenantModule::BILLING_CYCLES)],
            'modules.*.custom_amount' => ['required', 'numeric', 'min:0'],
            'modules.*.custom_per_student_price' => ['required', 'numeric', 'min:0'],
        ];

        foreach ($this->input('domains', []) as $index => $domain) {
            $domainId = $domain['id'] ?? null;

            $rules["domains.{$index}.domain"][] = Rule::unique('domains', 'domain')
                ->whereNull('deleted_at')
                ->when(
                    $domainId !== null,
                    // Existing row: ignore by primary key.
                    fn($rule) => $rule->ignore($domainId),
                    // New row without an id: still ignore this tenant's own
                    // row that has the same domain string, so a sync that
                    // omits `id` does not collide with itself.
                    fn($rule) => $rule->where(
                        fn($query) => $query->where('tenant_id', '!=', $tenantId)
                    )
                );
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'institution_type.in' => 'Select a valid institution type.',

            'domains.*.id.exists' => 'The selected domain does not belong to this tenant.',
            'domains.*.domain.required' => 'Enter a domain name.',
            'domains.*.domain.regex' => 'Enter a valid domain name.',
            'domains.*.domain.unique' => 'This domain is already registered.',

            'modules.*.module_id.required' => 'Select a module.',
            'modules.*.module_id.exists' => 'The selected module is unavailable.',

            'modules.*.student_count.required' => 'Enter the student count.',
            'modules.*.student_count.min' => 'Student count cannot be negative.',

            'modules.*.billing_cycle.required' => 'Select a billing cycle.',
            'modules.*.billing_cycle.in' => 'The selected billing cycle is invalid.',

            'modules.*.custom_amount.required' => 'Enter the agreed module price.',
            'modules.*.custom_amount.numeric' => 'The agreed module price must be numeric.',
            'modules.*.custom_amount.min' => 'The agreed module price cannot be negative.',

            'modules.*.custom_per_student_price.required' => 'Enter the agreed additional student price.',
            'modules.*.custom_per_student_price.numeric' => 'The additional student price must be numeric.',
            'modules.*.custom_per_student_price.min' => 'The additional student price cannot be negative.',
        ];
    }
}