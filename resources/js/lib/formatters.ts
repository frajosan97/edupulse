import type { OutstandingBreakdownProp } from '../types/dashboard';

/**
 * Pure formatting and normalization helpers safe for production Inertia builds.
 * Contains zero mock data or fixture dependencies.
 */

export const EMPTY_OUTSTANDING_BREAKDOWN: OutstandingBreakdownProp = {
    total_outstanding: 0,
    overdue_amount: 0,
    overdue_count: 0,
    partially_paid: 0,
    partially_paid_count: 0,
    unpaid_issued: 0,
    unpaid_issued_count: 0,
};

export function normalizeOutstandingBreakdown(
    raw: OutstandingBreakdownProp | [] | null | undefined,
): OutstandingBreakdownProp {
    if (!raw || Array.isArray(raw)) {
        return EMPTY_OUTSTANDING_BREAKDOWN;
    }
    return raw;
}

export function formatMoney(amount: number, symbol = ''): string {
    const safe = Number.isFinite(amount) ? amount : 0;
    return `${symbol}${safe.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function formatPaymentMethod(method: string): string {
    return method
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .replace(/\bMpesa\b/, 'M-Pesa');
}

export function formatIsoDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

export function formatGenderLabel(key: string): string {
    if (key === 'female') return 'Female';
    if (key === 'male') return 'Male';
    if (key === 'unknown') return 'Unspecified';
    return key.charAt(0).toUpperCase() + key.slice(1);
}

export function getTimeGreeting(date: Date = new Date()): string {
    const hour = date.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}

export function resolveDashboardComponent(
    institutionFolder: 'school' | 'tertiary',
    role: string,
): string {
    return `${institutionFolder}/dashboards/${role}`;
}

export function computeLetterGrade(score: number): string {
    if (score >= 90) return 'A';
    if (score >= 85) return 'A-';
    if (score >= 80) return 'B+';
    if (score >= 75) return 'B';
    if (score >= 70) return 'B-';
    if (score >= 65) return 'C+';
    if (score >= 60) return 'C';
    if (score >= 50) return 'D';
    return 'F';
}

export function downloadCsv(
    filename: string,
    headers: string[],
    rows: Array<Array<string | number>>,
): void {
    const escape = (val: string | number) => {
        const str = String(val);
        if (/[",\n]/.test(str)) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };
    const csv = [
        headers.map(escape).join(','),
        ...rows.map((r) => r.map(escape).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
