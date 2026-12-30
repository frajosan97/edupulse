<?php

namespace App\Exports;

use App\Models\Subject;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;

class SubjectExport implements FromCollection
{
    public function collection(): Collection
    {
        return Subject::all();
    }
}
