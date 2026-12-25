// resources/js/Pages/tenant/finance/period-close/index.tsx
import { Head, router } from "@inertiajs/react";
import { AlertTriangle, CheckCircle2, FileText, Lock } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { index as periodCloseIndex } from "@/routes/period-close";

interface Props {
    status: {
        draft_entries: number;
        posted_entries: number;
        last_posted_date: string | null;
        ready_to_close: boolean;
    };
}

export default function PeriodCloseIndex({ status }: Props) {
    const stats = [
        {
            id: "draft",
            title: "Draft entries",
            icon: FileText,
            value: String(status.draft_entries),
            hint: "Unposted journal entries",
            tone:
                status.draft_entries === 0
                    ? ("success" as const)
                    : ("warning" as const),
        },
        {
            id: "posted",
            title: "Posted entries",
            icon: CheckCircle2,
            value: String(status.posted_entries),
            hint: "Entries in the ledger",
        },
        {
            id: "last",
            title: "Last posted",
            icon: FileText,
            value: status.last_posted_date ?? "—",
            hint: "Most recent posting",
        },
        {
            id: "ready",
            title: "Ready to close",
            icon: status.ready_to_close ? CheckCircle2 : AlertTriangle,
            value: status.ready_to_close ? "Yes" : "No",
            hint: status.ready_to_close
                ? "No draft entries pending"
                : `${status.draft_entries} draft(s) to resolve`,
            tone: status.ready_to_close
                ? ("success" as const)
                : ("danger" as const),
            accent: true,
        },
    ];

    return (
        <>
            <Head title="Period Close" />
            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Period Close"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Lock className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Review draft entries and finalise the current
                            accounting period.
                        </p>
                    }
                />

                <StatsCards data={stats} cols={4} />

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Close the period
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                            Closing the period locks all posted journal entries
                            from the selected date range and prevents new
                            postings. All draft entries must be posted or
                            deleted before closing.
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Button disabled={!status.ready_to_close}>
                                <Lock className="mr-2 h-4 w-4" />
                                Close period
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() =>
                                    router.get(periodCloseIndex().url)
                                }
                            >
                                Refresh status
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

PeriodCloseIndex.layout = {
    breadcrumbs: [{ title: "Period Close", href: "/period-close" }],
};
