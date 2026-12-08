import { Globe, Plus, Star, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/input-form-field";
import { Input } from "@/components/ui/input";

import type { TenantDomain } from "@/types/tenant";

interface Props {
    domains: TenantDomain[];
    domainErrors?: Array<{ domain?: string }>;
    setDomains: (rows: TenantDomain[]) => void;
}

export function DomainsTab({ domains, domainErrors, setDomains }: Props) {
    const addDomain = () => {
        setDomains([
            ...domains,
            {
                domain: "",
                is_primary: domains.length === 0,
                status: "active",
            },
        ]);
    };

    const updateDomain = (index: number, value: string) => {
        setDomains(
            domains.map((domain, i) =>
                i === index ? { ...domain, domain: value } : domain,
            ),
        );
    };

    const setPrimary = (index: number) => {
        setDomains(
            domains.map((domain, i) => ({
                ...domain,
                is_primary: i === index,
            })),
        );
    };

    const removeDomain = (index: number) => {
        const remaining = domains.filter((_, i) => i !== index);

        // Keep one primary domain whenever domains remain.
        if (remaining.length > 0 && !remaining.some((d) => d.is_primary)) {
            remaining[0] = {
                ...remaining[0],
                is_primary: true,
            };
        }

        setDomains(remaining);
    };

    return (
        <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Globe className="h-5 w-5 text-primary" />

                    <div>
                        <h2 className="font-semibold">Domains</h2>
                        <p className="text-xs text-muted-foreground">
                            Add tenant domains and choose the primary domain.
                        </p>
                    </div>
                </div>

                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addDomain}
                >
                    <Plus className="mr-1.5 h-4 w-4" />
                    Add domain
                </Button>
            </div>

            {domains.length === 0 ? (
                <div className="rounded-lg border border-dashed p-8 text-center">
                    <Globe className="mx-auto h-7 w-7 text-muted-foreground" />

                    <p className="mt-2 text-sm font-medium">No domains added</p>

                    <p className="text-xs text-muted-foreground">
                        Add at least one domain for this tenant.
                    </p>

                    <Button
                        type="button"
                        size="sm"
                        className="mt-3"
                        onClick={addDomain}
                    >
                        <Plus className="mr-1.5 h-4 w-4" />
                        Add domain
                    </Button>
                </div>
            ) : (
                <div className="space-y-3">
                    {domains.map((domain, index) => (
                        <div
                            key={domain.id ?? `domain-${index}`}
                            className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row sm:items-end"
                        >
                            <div className="min-w-0 flex-1">
                                <Field
                                    label={`Domain ${index + 1}`}
                                    error={domainErrors?.[index]?.domain}
                                >
                                    <Input
                                        value={domain.domain}
                                        onChange={(event) =>
                                            updateDomain(
                                                index,
                                                event.target.value,
                                            )
                                        }
                                        placeholder="school.example.com"
                                        autoComplete="off"
                                    />
                                </Field>
                            </div>

                            <Button
                                type="button"
                                size="sm"
                                variant={
                                    domain.is_primary ? "default" : "outline"
                                }
                                onClick={() => setPrimary(index)}
                                disabled={domain.is_primary}
                                className="shrink-0"
                            >
                                <Star className="mr-1.5 h-3.5 w-3.5" />
                                {domain.is_primary ? "Primary" : "Set primary"}
                            </Button>

                            <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                onClick={() => removeDomain(index)}
                                aria-label={`Remove domain ${index + 1}`}
                                className="shrink-0 text-muted-foreground hover:text-destructive"
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}

            {domains.length > 0 && (
                <p className="text-xs text-muted-foreground">
                    {domains.length} domain{domains.length !== 1 ? "s" : ""}{" "}
                    configured. One domain must be primary.
                </p>
            )}
        </section>
    );
}
