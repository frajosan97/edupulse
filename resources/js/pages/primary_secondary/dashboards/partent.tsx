import { Head } from "@inertiajs/react";
import { Users, Wallet, Award } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { Section } from "@/components/dashboard/section";
import { formatCurrency } from "@/components/dashboard/currency";

interface Props {
    modules: Record<string, boolean>;
    wards: Array<{
        id: number;
        name: string;
        admission_number: string;
        balance: number | null;
        average_score: number | null;
    }>;
}

export default function ParentDashboard({ modules, wards }: Props) {
    return (
        <>
            <Head title="Parent Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-6 overflow-x-auto rounded-xl p-4">
                <header>
                    <h1 className="text-2xl font-semibold">Welcome</h1>
                    <p className="text-sm text-muted-foreground">
                        {wards.length} ward{wards.length === 1 ? "" : "s"} under
                        your care
                    </p>
                </header>

                <div className="grid gap-4 md:grid-cols-3">
                    <StatCard title="Wards" value={wards.length} icon={Users} />
                    {modules.finance && (
                        <StatCard
                            title="Total Balance"
                            value={formatCurrency(
                                wards.reduce((s, w) => s + (w.balance ?? 0), 0),
                            )}
                            icon={Wallet}
                        />
                    )}
                    {modules.exams && (
                        <StatCard
                            title="Average Score"
                            value={
                                wards.length
                                    ? `${(
                                          wards.reduce(
                                              (s, w) =>
                                                  s + (w.average_score ?? 0),
                                              0,
                                          ) / wards.length
                                      ).toFixed(1)}%`
                                    : "—"
                            }
                            icon={Award}
                        />
                    )}
                </div>

                <Section title="My Wards">
                    {wards.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            No wards linked to your account.
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="text-left text-xs uppercase text-muted-foreground">
                                    <tr>
                                        <th className="pb-2">Name</th>
                                        <th className="pb-2">Admission #</th>
                                        {modules.finance && (
                                            <th className="pb-2 text-right">
                                                Balance
                                            </th>
                                        )}
                                        {modules.exams && (
                                            <th className="pb-2 text-right">
                                                Avg Score
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {wards.map((w) => (
                                        <tr key={w.id}>
                                            <td className="py-2 font-medium">
                                                {w.name}
                                            </td>
                                            <td className="py-2 text-muted-foreground">
                                                {w.admission_number}
                                            </td>
                                            {modules.finance && (
                                                <td className="py-2 text-right tabular-nums">
                                                    {w.balance !== null
                                                        ? formatCurrency(
                                                              w.balance,
                                                          )
                                                        : "—"}
                                                </td>
                                            )}
                                            {modules.exams && (
                                                <td className="py-2 text-right tabular-nums">
                                                    {w.average_score !== null
                                                        ? `${w.average_score}%`
                                                        : "—"}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Section>
            </div>
        </>
    );
}

ParentDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
