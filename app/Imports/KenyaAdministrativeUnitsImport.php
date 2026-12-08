<?php

declare(strict_types=1);

namespace App\Imports;

use App\Models\County;
use App\Models\Constituency;
use App\Models\Ward;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;

class KenyaAdministrativeUnitsImport implements
    ToCollection,
    WithHeadingRow,
    WithChunkReading,
    WithValidation
{
    public function collection(Collection $rows): void
    {
        DB::transaction(function () use ($rows): void {
            foreach ($rows as $row) {
                $countyName = $this->normalizeName($row['county_name'] ?? null);
                $constituencyName = $this->normalizeName(
                    $row['constituency_name'] ?? null
                );
                $wardName = $this->normalizeName($row['ward_name'] ?? null);

                if (!$countyName) {
                    continue;
                }

                $county = County::updateOrCreate(
                    ['code' => (string) $row['county_id']],
                    ['name' => $countyName]
                );

                if (!$constituencyName) {
                    continue;
                }

                $constituency = Constituency::updateOrCreate(
                    ['code' => (string) $row['constituency_id']],
                    [
                        'name' => $constituencyName,
                        'county_id' => $county->id,
                    ]
                );

                if (!$wardName) {
                    continue;
                }

                Ward::updateOrCreate(
                    ['code' => (string) $row['ward_id']],
                    [
                        'name' => $wardName,
                        'constituency_id' => $constituency->id,
                    ]
                );
            }
        });
    }

    private function normalizeName(mixed $name): ?string
    {
        if (!is_string($name) || trim($name) === '') {
            return null;
        }

        return Str::upper(trim($name));
    }

    public function chunkSize(): int
    {
        return 500;
    }

    public function rules(): array
    {
        return [
            '*.county_id' => ['required', 'integer', 'min:1'],
            '*.county_name' => ['required', 'string', 'max:255'],

            '*.constituency_id' => ['required', 'integer', 'min:1'],
            '*.constituency_name' => ['required', 'string', 'max:255'],

            '*.ward_id' => ['required', 'integer', 'min:1'],
            '*.ward_name' => ['required', 'string', 'max:255'],
        ];
    }

    public function customValidationMessages(): array
    {
        return [
            '*.county_id.required' => 'County ID is required.',
            '*.county_name.required' => 'County name is required.',
            '*.constituency_id.required' => 'Constituency ID is required.',
            '*.constituency_name.required' => 'Constituency name is required.',
            '*.ward_id.required' => 'Ward ID is required.',
            '*.ward_name.required' => 'Ward name is required.',
        ];
    }

    public function prepareForValidation($data, $index): array
    {
        foreach ($data as $key => $value) {
            if (is_string($value)) {
                $data[$key] = trim($value);
            }
        }

        return $data;
    }
}
