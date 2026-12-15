<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\SchoolProfile;
use Illuminate\Foundation\Http\FormRequest;

class LoadMarksGridRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // controller authorizes against the exam
    }

    public function rules(): array
    {
        $usesClasses = SchoolProfile::institutionType()->usesClasses();

        return [
            'exam_id' => ['required', 'integer', 'exists:exams,id'],

            // Primary / secondary — one subject per grid
            'class_id' => [$usesClasses ? 'required' : 'prohibited', 'integer', 'exists:classes,id'],
            'class_stream_id' => ['nullable', 'integer', 'exists:class_streams,id'],
            'subject_id' => [$usesClasses ? 'required' : 'prohibited', 'integer', 'exists:subjects,id'],

            // College / university — one unit per grid
            'programme_id' => [!$usesClasses ? 'required' : 'prohibited', 'integer', 'exists:programmes,id'],
            'course_id' => ['nullable', 'integer', 'exists:courses,id'],
            'unit_id' => [!$usesClasses ? 'required' : 'prohibited', 'integer', 'exists:units,id'],
        ];
    }
}