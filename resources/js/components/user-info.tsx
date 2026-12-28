import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useInitials } from "@/hooks/use-initials";
import { cn } from "@/lib/utils";

/**
 * The minimum surface `UserInfo` actually renders.
 *
 * Deliberately NOT `User` — because `Staff` (and later `Student`, `Parent`)
 * expose the avatar as `avatar_url` instead of `avatar`. Typing against the
 * minimum keeps `UserInfo` resource-agnostic without lying about the shape.
 */
export interface UserInfoData {
    name: string;
    email?: string | null;
    avatar?: string | null;
    avatar_url?: string | null;
}

export function UserInfo({
    user,
    showEmail = false,
    size = "md",
    className,
}: {
    user: UserInfoData;
    showEmail?: boolean;
    size?: "sm" | "md" | "lg";
    className?: string;
}) {
    const getInitials = useInitials();

    // Prefer `avatar`, fall back to `avatar_url`. Both may be null.
    const src = user.avatar_url ?? user.avatar ?? undefined;

    const dims =
        size === "lg" ? "h-10 w-10" : size === "sm" ? "h-6 w-6" : "h-8 w-8";

    return (
        <>
            <Avatar
                className={cn(
                    "border-border in-data-[sidebar=sidebar]:border-sidebar-border shrink-0 overflow-hidden rounded-md border",
                    dims,
                    className,
                )}
            >
                <AvatarImage src={src} alt={user.name} />
                <AvatarFallback className="bg-primary/12 text-primary in-data-[sidebar=sidebar]:bg-sidebar-accent in-data-[sidebar=sidebar]:text-sidebar-foreground rounded-none text-xs font-semibold">
                    {getInitials(user.name)}
                </AvatarFallback>
            </Avatar>
            <div className="grid min-w-0 flex-1 text-left text-[13px] leading-tight">
                <span className="truncate font-medium tracking-[-0.005em]">
                    {user.name}
                </span>
                {showEmail && user.email && (
                    <span className="text-muted-foreground in-data-[sidebar=sidebar]:text-sidebar-foreground/75 truncate text-[11px]">
                        {user.email}
                    </span>
                )}
            </div>
        </>
    );
}
