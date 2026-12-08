const PORTAL_LABELS: Record<string, string> = {
    admin: 'Admin',
    analytics: 'Analytics',
    finance: 'Finance',
    attendance: 'Attendance',
    staff: 'Staff',
    student: 'Student',
    application: 'Application',
};

export function portalLabel(module: string | null): string | null {
    if (!module) return null;

    return (
        PORTAL_LABELS[module] ??
        module.charAt(0).toUpperCase() + module.slice(1)
    );
}