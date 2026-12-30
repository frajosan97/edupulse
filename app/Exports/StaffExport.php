<?php

namespace App\Exports;

use App\Models\User;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;

class StaffExport implements FromCollection
{
    public function collection(): Collection
    {
        return User::all();
    }
}
