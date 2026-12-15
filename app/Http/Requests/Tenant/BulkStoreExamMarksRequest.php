<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Exam;
use Illuminate\Foundation\Http\FormRequest;

class BulkStoreExamMarksRequest extends FormRequest
{
    public function authorize(): bool
    {
        $exam = $this->route('exam');

        return $exam instanceof Exam
            && ($this->user()?->can('update', $exam) ?? false);
    }

    /**
     * Payload shape:
     *   {
     *     "marks": [
     *       {
     *         "student_id": 12,
     *         "items": [
     *           { "markable_type": "subject", "markable_id": 4, "score": 78, "maximum_score": 100 },
     *           { "markable_type": "subject", "markable_id": 5, "score": 82, "maximum_score": 100 }
     *         ]
     *       },
     *       …
     *     ]
     *   }
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'marks' => ['required', 'array', 'min:1'],
            'marks.*.student_id' => ['required', 'integer', 'exists:students,id'],
            'marks.*.items' => ['required', 'array'],
            'marks.*.items.*.markable_type' => ['required', 'string', 'in:subject,unit,course,paper'],
            'marks.*.items.*.markable_id' => ['required', 'integer'],
            'marks.*.items.*.score' => ['nullable', 'numeric', 'min:0'],
            'marks.*.items.*.maximum_score' => ['nullable', 'numeric', 'min:0'],
            'marks.*.items.*.status' => ['nullable', 'string', 'in:pending,marked,absent,exempt,withheld,irregularity,cancelled'],
            'marks.*.items.*.remarks' => ['nullable', 'string', 'max:500'],
        ];
    }
}