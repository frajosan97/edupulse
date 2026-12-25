import type { ReactNode } from "react";
import { Link } from "@inertiajs/react";

export interface DashboardShellProps {
    institution: {
        name: string;
        type?: string | null;
        logo_url?: string | null;
        banner_url?: string | null;
    };
    user: {
        name: string;
        email?: string;
        avatar_url?: string | null;
        role_label: string;
    };
    institution_folder: string;
    role: string;
    title?: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
}

export function DashboardShell({
    institution,
    user,
    institution_folder,
    role,
    title,
    subtitle,
    actions,
    children,
}: DashboardShellProps) {
    return (
        <div className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-5 overflow-x-auto p-4 md:p-6">
            {/* <header className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    {institution.logo_url ? (
                        <img
                            src={institution.logo_url}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-border"
                        />
                    ) : (
                        <div className="w-10 h-10 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-semibold">
                            {institution.name.slice(0, 1).toUpperCase()}
                        </div>
                    )}
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold text-foreground truncate">
                            {title ?? institution.name}
                        </h1>
                        <p className="text-xs text-muted-foreground truncate">
                            {subtitle ?? user.role_label}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {actions}
                    <Link
                        href={`/${institution_folder}/profile`}
                        className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-card-foreground hover:border-primary hover:text-primary transition-colors"
                    >
                        {user.avatar_url ? (
                            <img
                                src={user.avatar_url}
                                alt=""
                                className="w-6 h-6 rounded-full object-cover"
                            />
                        ) : (
                            <span className="w-6 h-6 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-[10px] font-semibold">
                                {user.name.slice(0, 2).toUpperCase()}
                            </span>
                        )}
                        <span className="hidden sm:inline">{user.name}</span>
                    </Link>
                </div>
            </header> */}
            {children}
        </div>
    );
}
