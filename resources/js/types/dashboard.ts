/**
 * Canonical Inertia prop contracts matching
 * App\Http\Controllers\Tenant\DashboardController@index.
 *
 * Single source of truth — every dashboard page imports from here.
 */

/* -----------------------------------------------------------------
 | Roles & shared
 |-----------------------------------------------------------------*/

export type ControllerRole =
    | 'admin'
    | 'finance'
    | 'student'
    | 'parent'
    | 'teacher'
    | 'lecturer'
    | 'professor'
    | 'registrar'
    | 'admissions_officer'
    | 'hod'
    | 'librarian'
    | 'hr_manager'
    | 'transport_manager'
    | 'hostel_manager'
    | 'boarding_master';

export type InstitutionLevel = 'school' | 'tertiary';

export interface NamedEntityRef {
    id: number;
    name: string;
    code: string | null;
}

export interface SharedDashboardProps {
    role: ControllerRole;
    institution_level: InstitutionLevel;
    institution_folder: InstitutionLevel;
    is_school_level: boolean;
    is_tertiary_level: boolean;
    modules: Record<string, boolean>;
    institution: {
        name: string;
        type: string;
        logo_url: string | null;
        banner_url: string | null;
    };
    user: {
        name: string;
        email: string;
        avatar_url: string | null;
        role_label: string;
    };
}

/* -----------------------------------------------------------------
 | Admin
 |-----------------------------------------------------------------*/

export interface AdminStatsProp {
    students: number;
    active_students: number;
    staff: number;
    teaching: number;
    active: number;
    exams: number;
    new_this_month: number;
    // School level
    classes?: number;
    streams?: number;
    subjects?: number;
    // Tertiary level
    programmes?: number;
    courses?: number;
    units?: number;
}

export interface LevelStatProp {
    label: string;
    value: number;
}

export interface AdminFinanceProp {
    invoiced: number;
    collected: number;
    outstanding: number;
    available: boolean;
}

export interface OutstandingBreakdownProp {
    total_outstanding: number;
    overdue_amount: number;
    overdue_count: number;
    partially_paid: number;
    partially_paid_count: number;
    unpaid_issued: number;
    unpaid_issued_count: number;
}

export interface FeeTrendItemProp {
    label: string;
    collected: number;
    invoiced: number;
}

export interface EnrolmentTrendItemProp {
    label: string;
    value: number;
}

export interface RecentPaymentProp {
    id: number;
    receipt_number: string;
    student: string;
    amount: number;
    method: string;
    paid_at: string;
}

export interface AlertItemProp {
    type: 'warning' | 'info' | 'danger';
    title: string;
    message: string;
    href: string;
}

export interface AdminDashboardPropsPayload extends SharedDashboardProps {
    stats: AdminStatsProp;
    levelStats: LevelStatProp[];
    finance: AdminFinanceProp;
    currentYear: NamedEntityRef | null;
    currentPeriod: NamedEntityRef | null;
    enrolmentTrend: EnrolmentTrendItemProp[];
    feeTrend: FeeTrendItemProp[];
    recentPayments: RecentPaymentProp[];
    genderBreakdown: Record<string, number>;
    outstandingBreakdown: OutstandingBreakdownProp | [];
    alerts: AlertItemProp[];
}

/* -----------------------------------------------------------------
 | Teaching (teacher / lecturer / professor)
 |-----------------------------------------------------------------*/

export interface TeachingAssignmentProp {
    id: number;
    subject: NamedEntityRef | null;
    class: NamedEntityRef | null;
}

export interface UpcomingExamProp {
    id: number;
    name: string;
    code: string;
    exam_type: string;
    status: string;
    start_date: string | null;
    end_date: string | null;
}

export interface TeachingDashboardPropsPayload extends SharedDashboardProps {
    teacher: {
        id: number;
        employee_number: string | null;
    } | null;
    assignments: TeachingAssignmentProp[];
    assignments_count: number;
    upcomingExams: UpcomingExamProp[];
    upcoming_exams_count: number;
    pendingMarks: number;
}

/* -----------------------------------------------------------------
 | Student
 |-----------------------------------------------------------------*/

export interface StudentMarkProp {
    id: number;
    exam: string | null;
    exam_type: string | null;
    percentage: number | null;
    grade: string | null;
    position: number | null;
    class_size: number | null;
    status: string | null;
}

export interface StudentDashboardPropsPayload extends SharedDashboardProps {
    student: {
        id: number;
        admission_number: string;
        student_status: string;
        class: NamedEntityRef | null;
        programme: NamedEntityRef | null;
        /**
         * Tertiary only — count of units the student is currently enrolled in.
         * `null` at school level, when the academics module is off, or when
         * the relation isn't available yet.
         */
        units_taken: number | null;
    } | null;
    finance: {
        invoiced: number;
        paid: number;
        balance: number;
        available: boolean;
    };
    recentMarks: StudentMarkProp[];
    currentYear: NamedEntityRef | null;
}

/* -----------------------------------------------------------------
 | Parent
 |-----------------------------------------------------------------*/

export interface ParentWardProp {
    id: number;
    name: string;
    admission_number: string;
    balance: number | null;
    average_score: number | null;
}

export interface ParentDashboardPropsPayload extends SharedDashboardProps {
    wards: ParentWardProp[];
    total_ward_balance: number;
    average_score: number | null;
}

/* -----------------------------------------------------------------
 | Finance
 |-----------------------------------------------------------------*/

export interface FinanceDashboardFinanceProp {
    invoiced: number;
    collected: number;
    outstanding: number;
    overdue: number;
    today_collections: number;
    this_month: number;
}

export interface PaymentMethodBucketProp {
    method: string;
    total: number;
    count: number;
}

export interface RecentInvoiceProp {
    id: number;
    invoice_number: string;
    student: string;
    total: number;
    balance: number;
    status: string;
    due_date: string | null;
}

export interface FinanceDashboardPropsPayload extends SharedDashboardProps {
    moduleDisabled: boolean;
    finance: FinanceDashboardFinanceProp | null;
    byMethod: PaymentMethodBucketProp[];
    feeTrend: FeeTrendItemProp[];
    outstandingBreakdown: OutstandingBreakdownProp | [];
    recentInvoices: RecentInvoiceProp[];
    recentPayments: RecentPaymentProp[];
}

/* -----------------------------------------------------------------
 | Registrar / Admissions
 |-----------------------------------------------------------------*/

export interface RegistrarStudentRefProp {
    id: number;
    admission_number: string;
    name: string;
    created_at: string | null;
}

export interface RegistrarDashboardPropsPayload extends SharedDashboardProps {
    stats: {
        students: number;
        new_this_month: number;
        active_students: number;
        classes?: number;
        streams?: number;
        programmes?: number;
        courses?: number;
    };
    recentStudents: RegistrarStudentRefProp[];
}

/* -----------------------------------------------------------------
 | HOD
 |-----------------------------------------------------------------*/

export interface HodDashboardPropsPayload extends SharedDashboardProps {
    stats: {
        teachers: number;
        subjects?: number;
        classes?: number;
        units?: number;
        programmes?: number;
    };
    department_id: number | null;
}

/* -----------------------------------------------------------------
 | Module-scoped roles (librarian / hr / transport / hostel)
 |-----------------------------------------------------------------*/

export interface ModuleScopedPropsPayload extends SharedDashboardProps {
    moduleDisabled: boolean;
    stats: Record<string, number> | null;
}

/* -----------------------------------------------------------------
 | Calendar event (optional — not emitted by controller yet)
 |-----------------------------------------------------------------*/

export interface CalendarEventItem {
    id: number;
    title: string;
    isoDate: string; // YYYY-MM-DD
    location?: string;
}

/* -----------------------------------------------------------------
 | Quick action unions (used by dashboard components)
 |-----------------------------------------------------------------*/

export type AdminQuickAction = 'enroll' | 'payment' | 'staff' | 'add-staff' | 'export';
export type TeachingQuickAction = 'register' | 'gradebook' | 'exams' | 'leave';
export type StudentQuickAction = 'timetable' | 'grades' | 'assignments' | 'fees';

/* -----------------------------------------------------------------
 | Legacy aliases — kept so existing imports don't break.
 | Prefer the *Payload names in new code.
 |-----------------------------------------------------------------*/

export type AdminDashboardProps = AdminDashboardPropsPayload;
export type StudentDashboardProps = StudentDashboardPropsPayload;
export type TeachingDashboardProps = TeachingDashboardPropsPayload;

/* -----------------------------------------------------------------
 | Factories — used only for tests / storybook / fallback shapes.
 | Production pages receive props from the controller.
 |-----------------------------------------------------------------*/

function sharedDefaults(
    level: InstitutionLevel,
    role: ControllerRole,
): SharedDashboardProps {
    const isTertiary = level === 'tertiary';
    return {
        role,
        institution_level: level,
        institution_folder: level,
        is_school_level: !isTertiary,
        is_tertiary_level: isTertiary,
        modules: {},
        institution: {
            name: 'Institution',
            type: isTertiary ? 'college' : 'school',
            logo_url: null,
            banner_url: null,
        },
        user: {
            name: 'User',
            email: '',
            avatar_url: null,
            role_label: role,
        },
    };
}

export function createEmptyAdminProps(
    level: InstitutionLevel = 'school',
): AdminDashboardPropsPayload {
    const isTertiary = level === 'tertiary';
    return {
        ...sharedDefaults(level, 'admin'),
        stats: {
            students: 0,
            active_students: 0,
            staff: 0,
            teaching: 0,
            active: 0,
            exams: 0,
            new_this_month: 0,
            ...(isTertiary
                ? { programmes: 0, courses: 0, units: 0 }
                : { classes: 0, streams: 0, subjects: 0 }),
        },
        levelStats: [],
        finance: { invoiced: 0, collected: 0, outstanding: 0, available: false },
        currentYear: null,
        currentPeriod: null,
        enrolmentTrend: [],
        feeTrend: [],
        recentPayments: [],
        genderBreakdown: {},
        outstandingBreakdown: [],
        alerts: [],
    };
}

export function createEmptyTeachingProps(
    level: InstitutionLevel = 'school',
): TeachingDashboardPropsPayload {
    return {
        ...sharedDefaults(level, level === 'tertiary' ? 'lecturer' : 'teacher'),
        teacher: null,
        assignments: [],
        assignments_count: 0,
        upcomingExams: [],
        upcoming_exams_count: 0,
        pendingMarks: 0,
    };
}

export function createEmptyStudentProps(
    level: InstitutionLevel = 'school',
): StudentDashboardPropsPayload {
    return {
        ...sharedDefaults(level, 'student'),
        student: null,
        finance: { invoiced: 0, paid: 0, balance: 0, available: false },
        recentMarks: [],
        currentYear: null,
    };
}

export function createEmptyParentProps(
    level: InstitutionLevel = 'school',
): ParentDashboardPropsPayload {
    return {
        ...sharedDefaults(level, 'parent'),
        wards: [],
        total_ward_balance: 0,
        average_score: null,
    };
}