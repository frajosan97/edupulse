<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\ClassModel;
use App\Models\SchoolProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

class LoadMarksGridRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $usesClasses = SchoolProfile::institutionType()->usesClasses();

        $rules = [];

        $routeExam = $this->route('exam');
        if ($routeExam !== null) {
            $rules['exam_id'] = ['nullable', 'integer', Rule::in([(int) $routeExam->id])];
        }

        $classTable = (new ClassModel)->getTable();
        $classesAvailable = Schema::hasTable($classTable);

        if ($usesClasses) {
            $rules += [
                'class_id' => $classesAvailable
                    ? ['required', 'integer', 'exists:' . $classTable . ',id']
                    : ['required', 'integer'],
                'class_stream_id' => [
                    'nullable',
                    'integer',
                    Schema::hasTable('class_streams')
                    ? Rule::exists('class_streams', 'id')
                        ->where('class_id', (int) $this->input('class_id'))
                    : 'integer',
                ],
                'subject_id' => Schema::hasTable('subjects')
                    ? [
                        'required',
                        'integer',
                        Rule::exists('subjects', 'id')->where(function ($q) {
                            $classId = (int) $this->input('class_id');
                            $curriculumId = $classId > 0 && Schema::hasTable((new ClassModel)->getTable())
                                ? ClassModel::query()->whereKey($classId)->value('curriculum_id')
                                : null;
                            if ($curriculumId) {
                                $q->where('curriculum_id', $curriculumId);
                            }
                        }),
                    ]
                    : ['required', 'integer'],

                'programme_id' => ['prohibited'],
                'course_id' => ['prohibited'],
                'unit_id' => ['prohibited'],
            ];
        } else {
            $rules += [
                'programme_id' => ['required', 'integer', 'exists:programmes,id'],
                'course_id' => ['nullable', 'integer', 'exists:courses,id'],
                'unit_id' => [
                    'required',
                    'integer',
                    Rule::exists('units', 'id')->where(function ($q) {
                        $programmeId = (int) $this->input('programme_id');
                        $courseId = (int) $this->input('course_id');

                        $q->where(function ($q) use ($programmeId) {
                            $q->where('programme_id', $programmeId)
                                ->orWhereNull('programme_id');
                        });

                        if ($courseId > 0) {
                            $q->where(function ($q) use ($courseId) {
                                $q->where('course_id', $courseId)
                                    ->orWhereNull('course_id');
                            });
                        }
                    }),
                ],

                'class_id' => ['prohibited'],
                'class_stream_id' => ['prohibited'],
                'subject_id' => ['prohibited'],
            ];
        }

        return $rules;
    }

    public function attributes(): array
    {
        return [
            'class_id' => 'class',
            'class_stream_id' => 'class stream',
            'subject_id' => 'subject',
            'programme_id' => 'programme',
            'course_id' => 'course',
            'unit_id' => 'unit',
        ];
    }
}