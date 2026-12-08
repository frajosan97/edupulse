<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AcademicRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'academic_year_id',
        'examination_session_id',
        'record_type',
        'document_number',
        'version',
        'total_marks',
        'average_marks',
        'overall_grade',
        'gpa',
        'position',
        'class_size',
        'record_data',
        'status',
        'generated_at',
        'published_at',
        'published_by',
        'voided_at',
        'void_reason',
    ];

    protected $casts = [
        'version' => 'integer',
        'total_marks' => 'float',
        'average_marks' => 'float',
        'gpa' => 'float',
        'position' => 'integer',
        'class_size' => 'integer',
        'record_data' => 'array',
        'generated_at' => 'datetime',
        'published_at' => 'datetime',
        'voided_at' => 'datetime',
    ];

    // ---------------------------------------------------------------------
    // Relationships
    // ---------------------------------------------------------------------

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function examinationSession(): BelongsTo
    {
        return $this->belongsTo(ExaminationSession::class);
    }

    public function publishedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    // ---------------------------------------------------------------------
    // Scopes
    // ---------------------------------------------------------------------

    public function scopeOfType($query, string $recordType)
    {
        return $query->where('record_type', $recordType);
    }

    public function scopeReportCards($query)
    {
        return $query->where('record_type', 'report_card');
    }

    public function scopeTranscripts($query)
    {
        return $query->where('record_type', 'transcript');
    }

    public function scopeDraft($query)
    {
        return $query->where('status', 'draft');
    }

    public function scopeGenerated($query)
    {
        return $query->where('status', 'generated');
    }

    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    public function scopeVoid($query)
    {
        return $query->where('status', 'void');
    }

    public function scopeForStudent($query, int $studentId)
    {
        return $query->where('student_id', $studentId);
    }

    public function scopeForYear($query, int $academicYearId)
    {
        return $query->where('academic_year_id', $academicYearId);
    }

    public function scopeForSession($query, int $examinationSessionId)
    {
        return $query->where('examination_session_id', $examinationSessionId);
    }

    public function scopeLatestVersion($query)
    {
        return $query->orderByDesc('version');
    }

    // ---------------------------------------------------------------------
    // Accessors
    // ---------------------------------------------------------------------

    public function getIsPublishedAttribute(): bool
    {
        return $this->status === 'published' && $this->published_at !== null;
    }

    public function getIsVoidAttribute(): bool
    {
        return $this->status === 'void';
    }

    public function getDisplayLabelAttribute(): string
    {
        return "{$this->record_type} #{$this->document_number} (v{$this->version})";
    }

    /**
     * Formatted position, e.g. "3 / 45".
     */
    public function getPositionLabelAttribute(): ?string
    {
        if ($this->position === null) {
            return null;
        }

        return $this->class_size
            ? "{$this->position} / {$this->class_size}"
            : (string) $this->position;
    }

    // ---------------------------------------------------------------------
    // Helpers
    // ---------------------------------------------------------------------
    public static function generateDocumentNumber(string $recordType, ?string $prefix = null): string
    {
        $prefix = $prefix ?? match ($recordType) {
            'report_card' => 'RC',
            'transcript' => 'TR',
            default => 'AR',
        };

        return $prefix . '-' . now()->format('Ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));
    }

    public function markGenerated(): bool
    {
        return $this->update([
            'status' => 'generated',
            'generated_at' => now(),
        ]);
    }

    public function publish(?int $userId = null): bool
    {
        return $this->update([
            'status' => 'published',
            'published_at' => now(),
            'published_by' => $userId ?? auth()->id(),
        ]);
    }

    public function void(?string $reason = null): bool
    {
        return $this->update([
            'status' => 'void',
            'voided_at' => now(),
            'void_reason' => $reason,
        ]);
    }

    /**
     * Create a new version of this record (e.g. after re-generation).
     */
    public function newVersion(): self
    {
        return static::create(
            array_merge(
                $this->only([
                    'student_id',
                    'academic_year_id',
                    'examination_session_id',
                    'record_type',
                    'total_marks',
                    'average_marks',
                    'overall_grade',
                    'gpa',
                    'position',
                    'class_size',
                    'record_data',
                ]),
                [
                    'document_number' => self::generateDocumentNumber($this->record_type),
                    'version' => $this->version + 1,
                    'status' => 'draft',
                ]
            )
        );
    }
}