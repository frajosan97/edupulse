<?php

declare(strict_types=1);

namespace Database\Seeders\Landlord;

use App\Models\Landlord\Module;
use Illuminate\Database\Seeder;

class ModuleSeeder extends Seeder
{
    public function run(): void
    {
        $includedStudents = 200;
        $maximumBill = 500000.00;

        $modules = [
            [
                'order_number' => 1,
                'icon' => 'bi-graph-up-arrow',
                'name' => 'Analytics',
                'slug' => 'analytics',
                'code' => 'ANALYTICS',
                'description' => 'Dashboards and reports across students, staff, academics and finance.',
                'base_price' => 8000.00,
                'per_student_price' => 5.00,
                'features' => [
                    'Students — performance, enrollment, retention',
                    'Teachers, tutors & lecturers — workload and performance',
                    'Academic years & terms',
                    'Classes / year of study',
                    'Curricula & pathways (CBC, 8-4-4, CBET, university)',
                    'Grading systems',
                    'Examinations & assessments analysis',
                    'Financial analytics',
                    'Custom reports & scheduled exports',
                ],
            ],
            [
                'order_number' => 2,
                'icon' => 'bi-cash-stack',
                'name' => 'Finance',
                'slug' => 'finance',
                'code' => 'FINANCE',
                'description' => 'Fees, invoicing, accounting, budgeting, procurement, inventory and assets.',
                'base_price' => 22000.00,
                'per_student_price' => 25.00,
                'features' => [
                    'Students — billing records',
                    'Finance officers (staff) — roles: clerk, bursar, accountant, approver',
                    'Classes / year of study',
                    'Academic years & terms',
                    'Fee structures, invoicing & statements',
                    'Fee collection — M-Pesa, bank, online',
                    'Scholarships, bursaries & waivers',
                    'Accounting — ledger, receivables, payables, reconciliation',
                    'Budget & financial reports',
                    'Inventory, procurement & assets',
                ],
            ],
            [
                'order_number' => 3,
                'icon' => 'bi-calendar-check',
                'name' => 'Attendance',
                'slug' => 'attendance',
                'code' => 'ATTENDANCE',
                'description' => 'Attendance tracking and timetables for students and staff.',
                'base_price' => 9000.00,
                'per_student_price' => 10.00,
                'features' => [
                    'Students — attendance register',
                    'Staff / teachers / tutors / lecturers — attendance register',
                    'Classes / year of study',
                    'Academic years & terms',
                    'Attendance logs — daily, per session, QR code, offline',
                    'Absenteeism & late arrival reports',
                    'Class / lecture timetables',
                    'Timetable conflict detection',
                ],
            ],
            [
                'order_number' => 4,
                'icon' => 'bi-book',
                'name' => 'Library',
                'slug' => 'library',
                'code' => 'LIBRARY',
                'description' => 'Library cataloguing, issuing and returns for students and staff.',
                'base_price' => 6000.00,
                'per_student_price' => 4.00,
                'features' => [
                    'Book cataloguing & classification',
                    'Issuing, returns & reservations',
                    'Overdue tracking & fines',
                    'Digital library & e-books',
                    'Membership — students and staff',
                    'Barcode management',
                    'Library inventory & reports',
                ],
            ],
            [
                'order_number' => 5,
                'icon' => 'bi-laptop',
                'name' => 'E-Learning',
                'slug' => 'e-learning',
                'code' => 'ELEARNING',
                'description' => 'Online lessons, virtual classrooms, assignments, quizzes and learning progress.',
                'base_price' => 16500.00,
                'per_student_price' => 25.00,
                'features' => [
                    'Digital learning content & video lessons',
                    'Virtual classrooms',
                    'Assignments & submissions',
                    'Quizzes & online tests',
                    'Learning resource library',
                    'Discussion forums',
                    'Student learning progress',
                    'Teacher content management',
                ],
            ],
            [
                'order_number' => 6,
                'icon' => 'bi-house-door',
                'name' => 'Accommodation',
                'slug' => 'accommodation',
                'code' => 'ACCOMMODATION',
                'description' => 'Hostel and room management for students — bed allocation, transfers and hostel fees.',
                'base_price' => 8000.00,
                'per_student_price' => 10.00,
                'features' => [
                    'Students — accommodation records',
                    'Hostels & dormitories',
                    'Rooms & bed space allocation',
                    'Accommodation applications & room transfers',
                    'Room occupancy tracking',
                    'Hostel fees',
                    'Maintenance requests',
                ],
            ],
            [
                'order_number' => 7,
                'icon' => 'bi-person-workspace',
                'name' => 'Payroll',
                'slug' => 'payroll',
                'code' => 'PAYROLL',
                'description' => 'Staff payroll with Kenyan statutory deductions — for staff only.',
                'base_price' => 12000.00,
                'per_student_price' => 8.00,
                'features' => [
                    'Staff — employee records & contracts',
                    'Salary structures',
                    'Monthly payroll processing',
                    'Staff allowances & deductions',
                    'PAYE, NSSF, SHA & Housing Levy',
                    'Payslips & P9A',
                    'Bank salary payments',
                    'Payroll approval workflow',
                ],
            ],
        ];

        foreach ($modules as $module) {
            $module['included_students'] = $includedStudents;
            $module['max_bill_amount'] = $maximumBill;
            $module['featured'] = false;
            $module['is_active'] = true;

            Module::updateOrCreate(
                ['slug' => $module['slug']],
                $module
            );
        }
    }
}
