<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Exam;
use App\Models\SchoolProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class BulkStoreExamMarksRequest extends FormRequest
{
    public function authorize(): bool
    {
        $exam = $this->route('exam');

        return $exam instanceof Exam
            && ($this->user()?->can('update', $exam) ?? false);
    }

    public function rules(): array
    {
        $markableType = SchoolProfile::institutionType()->markableType();

        return [
            'marks' => ['required', 'array', 'min:1'],
            'marks.*.student_id' => ['required', 'integer', 'exists:students,id'],
            'marks.*.items' => ['required', 'array', 'min:1'],

            'marks.*.items.*.markable_type' => [
                'required',
                'string',
                Rule::in([$markableType]),
            ],
            'marks.*.items.*.markable_id' => ['required', 'integer', 'min:1'],

            'marks.*.items.*.component' => [
                'nullable',
                'string',
                'max:64',
                'regex:/^[a-z0-9_]+$/',
            ],

            'marks.*.items.*.score' => ['nullable', 'numeric', 'min:0'],
            'marks.*.items.*.maximum_score' => ['required', 'numeric', 'min:1'],
            'marks.*.items.*.status' => [
                'nullable',
                'string',
                Rule::in(['pending', 'marked', 'absent', 'exempt', 'withheld', 'irregularity', 'cancelled']),
            ],
            'marks.*.items.*.remarks' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $marks = $this->input('marks', []);

            foreach ($marks as $mi => $mark) {
                foreach (($mark['items'] ?? []) as $ii => $item) {
                    $score = $item['score'] ?? null;
                    $max = $item['maximum_score'] ?? null;

                    if ($score === null || $max === null)
                        continue;

                    if ((float) $score > (float) $max) {
                        $validator->errors()->add(
                            "marks.{$mi}.items.{$ii}.score",
                            __('Score cannot exceed maximum score.'),
                        );
                    }
                }
            }
        });
    }

    public function attributes(): array
    {
        return [
            'marks.*.student_id' => 'student',
            'marks.*.items.*.markable_type' => 'markable type',
            'marks.*.items.*.markable_id' => 'markable',
            'marks.*.items.*.component' => 'component',
            'marks.*.items.*.score' => 'score',
            'marks.*.items.*.maximum_score' => 'maximum score',
            'marks.*.items.*.status' => 'status',
            'marks.*.items.*.remarks' => 'remarks',
        ];
    }
}