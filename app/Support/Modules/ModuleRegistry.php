<?php

declare(strict_types=1);

namespace App\Support\Modules;

/**
 * Single source of truth for module keys and their capability map.
 * Extend this as new modules ship.
 */
final class ModuleRegistry
{
    public const FINANCE = 'finance';
    public const ACADEMICS = 'academics';
    public const EXAMS = 'exams';
    public const ANALYTICS = 'analytics';
    public const LIBRARY = 'library';
    public const HR = 'hr';
    public const TRANSPORT = 'transport';
    public const HOSTEL = 'hostel';
    public const ADMISSIONS = 'admissions';

    /**
     * Module => table prefix(es). Used purely as a defensive guard so a
     * controller never queries a table belonging to an inactive module.
     */
    public const TABLES = [
        self::FINANCE => ['invoices', 'invoice_items', 'payments', 'payment_allocations', 'fee_structure_items'],
        self::ACADEMICS => ['classes', 'class_streams', 'curricula', 'subjects', 'programmes', 'departments', 'faculties', 'schools', 'academic_years', 'academic_periods'],
        self::EXAMS => ['exams', 'exam_marks', 'exam_mark_items', 'exam_scopes'],
        self::LIBRARY => ['library_books', 'library_loans'],
        self::HR => ['teachers', 'staff'],
        self::TRANSPORT => ['transport_routes', 'vehicles', 'student_transport_assignments'],
        self::HOSTEL => ['hostels', 'hostel_rooms', 'hostel_allocations'],
        self::ADMISSIONS => ['admissions', 'applications'],
    ];

    /** @return list<string> */
    public static function all(): array
    {
        return [
            self::FINANCE,
            self::ACADEMICS,
            self::EXAMS,
            self::ANALYTICS,
            self::LIBRARY,
            self::HR,
            self::TRANSPORT,
            self::HOSTEL,
            self::ADMISSIONS,
        ];
    }
}