// resources/js/Pages/tenant/finance/year-end-close/index.tsx
import { Head } from "@inertiajs/react";
import { AlertTriangle, CalendarCheck, CheckCircle2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Props {
    status: {
        current_year: number;
        unclosed_years: number[];
        ready_to_close: boolean;
    };
}

export default function YearEndCloseIndex({ status }: Props) {
    const stats = [
        {
            id: "current",
            title: "Current year",
            icon: CalendarCheck,
            value: String(status.current_year),
        },
        {
            id: "unclosed",
            title: "Unclosed years",
            icon: AlertTriangle,
            value: String(status.unclosed_years.length),
            hint: status.unclosed_years.length
                ? status.unclosed_years.join(", ")
                : "None",
            tone:
                status.unclosed_years.length === 0
                    ? ("success" as const)
                    : ("danger" as const),
            accent: true,
        },
        {
            id: "ready",
            title: "Ready to close",
            icon: status.ready_to_close ? CheckCircle2 : AlertTriangle,
            value: status.ready_to_close ? "Yes" : "No",
            tone: status.ready_to_close
                ? ("success" as const)
                : ("danger" as const),
        },
    ];

    return (
        <>
            <Head title="Year-End Close" />
            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Year-End Close"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <CalendarCheck className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Close prior accounting years and roll balances into
                            the new year.
                        </p>
                    }
                />

                <StatsCards data={stats} cols={3} />

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Close the year
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                            Year-end close posts closing entries to transfer
                            income and expense accounts into retained earnings.
                            Only prior years with no open periods can be closed.
                        </p>
                        {status.unclosed_years.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {status.unclosed_years.map((y) => (
                                    <Badge key={y} variant="outline">
                                        FY {y}
                                    </Badge>
                                ))}
                            </div>
                        )}
                        <Button disabled={!status.ready_to_close}>
                            <CalendarCheck className="mr-2 h-4 w-4" />
                            Close year
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

YearEndCloseIndex.layout = {
    breadcrumbs: [{ title: "Year-End Close", href: "/year-end-close" }],
};
