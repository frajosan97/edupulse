// resources/js/components/forms/student-form/tabs/guardians-tab.tsx
import { Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/input-form-field";
import {
    FormSelect,
    findOption,
    type RSOption,
} from "@/components/ui/form-select";
import type {
    GuardianFormRow,
    GuardianOption,
    RelationshipType,
} from "@/types/student";
import { RELATIONSHIP_TYPES } from "@/types/student";
import { humanize } from "@/lib/student-form";
import type { TabProps } from "../types";

/* -------------------------------------------------------------------------- */
/*                              Inlined row                                   */
/* -------------------------------------------------------------------------- */

interface GuardianRowProps {
    index: number;
    guardian: GuardianFormRow;
    guardianOptions: GuardianOption[];
    errors: Record<string, string>;
    busy: boolean;
    onChange: (index: number, patch: Partial<GuardianFormRow>) => void;
    onRemove: (index: number) => void;
}

const relationshipOptions: RSOption<RelationshipType>[] =
    RELATIONSHIP_TYPES.map((r) => ({
        value: r,
        label: humanize(r),
    }));

function GuardianRow({
    index,
    guardian: g,
    guardianOptions,
    errors,
    busy,
    onChange,
    onRemove,
}: GuardianRowProps) {
    const isNew = g.mode === "new";

    const guardianOptionsRS: RSOption<number>[] = guardianOptions.map((o) => ({
        value: o.value,
        label: o.label,
    }));

    const err = (key: string) => errors[`guardians.${index}.${key}`];

    return (
        <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
            {/* Mode toggle + primary + remove */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-md border bg-background p-1">
                    <Button
                        type="button"
                        size="sm"
                        variant={!isNew ? "default" : "ghost"}
                        className="h-7 px-3 text-xs"
                        onClick={() => onChange(index, { mode: "existing" })}
                        disabled={busy}
                    >
                        Existing parent
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={isNew ? "default" : "ghost"}
                        className="h-7 px-3 text-xs"
                        onClick={() => onChange(index, { mode: "new" })}
                        disabled={busy}
                    >
                        New parent
                    </Button>
                </div>

                <div className="flex items-center gap-3">
                    <label className="flex cursor-pointer items-center gap-2 text-xs">
                        <Checkbox
                            checked={g.is_primary}
                            onCheckedChange={(c) =>
                                onChange(index, { is_primary: c === true })
                            }
                        />
                        Primary
                    </label>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onRemove(index)}
                        disabled={busy}
                        aria-label="Remove guardian"
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Fields */}
            {isNew ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="First Name *" error={err("first_name")}>
                        <Input
                            value={g.first_name}
                            onChange={(e) =>
                                onChange(index, {
                                    first_name: e.target.value,
                                })
                            }
                            placeholder="e.g. Jane"
                            aria-invalid={!!err("first_name")}
                        />
                    </Field>

                    <Field label="Last Name *" error={err("last_name")}>
                        <Input
                            value={g.last_name}
                            onChange={(e) =>
                                onChange(index, { last_name: e.target.value })
                            }
                            placeholder="e.g. Doe"
                            aria-invalid={!!err("last_name")}
                        />
                    </Field>

                    <Field label="Email *" error={err("email")}>
                        <Input
                            type="email"
                            value={g.email}
                            onChange={(e) =>
                                onChange(index, { email: e.target.value })
                            }
                            placeholder="parent@example.com"
                            aria-invalid={!!err("email")}
                        />
                    </Field>

                    <Field label="Phone *" error={err("phone")}>
                        <Input
                            type="tel"
                            value={g.phone}
                            onChange={(e) =>
                                onChange(index, { phone: e.target.value })
                            }
                            placeholder="254712345678"
                            inputMode="tel"
                            aria-invalid={!!err("phone")}
                        />
                    </Field>

                    <div className="sm:col-span-2">
                        <FormSelect
                            label="Relationship"
                            options={relationshipOptions}
                            value={findOption(
                                g.relationship_type as RelationshipType,
                                relationshipOptions,
                            )}
                            onChange={(opt) =>
                                onChange(index, {
                                    relationship_type: (opt?.value ??
                                        "guardian") as string,
                                })
                            }
                            error={err("relationship_type")}
                            usePortal
                        />
                    </div>
                </div>
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                    <FormSelect
                        label="Existing Parent"
                        placeholder={
                            guardianOptionsRS.length === 0
                                ? "No parent accounts found"
                                : "Select parent"
                        }
                        options={guardianOptionsRS}
                        value={findOption(
                            g.user_id ? Number(g.user_id) : undefined,
                            guardianOptionsRS,
                        )}
                        onChange={(opt) =>
                            onChange(index, {
                                user_id:
                                    opt?.value != null ? String(opt.value) : "",
                            })
                        }
                        error={err("user_id")}
                        usePortal
                    />

                    <FormSelect
                        label="Relationship"
                        options={relationshipOptions}
                        value={findOption(
                            g.relationship_type as RelationshipType,
                            relationshipOptions,
                        )}
                        onChange={(opt) =>
                            onChange(index, {
                                relationship_type: (opt?.value ??
                                    "guardian") as string,
                            })
                        }
                        error={err("relationship_type")}
                        usePortal
                    />
                </div>
            )}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*                                  Tab                                       */
/* -------------------------------------------------------------------------- */

interface Props extends TabProps {
    guardianOptions: GuardianOption[];
    onAdd: () => void;
    onChange: (index: number, patch: Partial<GuardianFormRow>) => void;
    onRemove: (index: number) => void;
}

export function GuardiansTab({
    data,
    errors,
    busy,
    guardianOptions,
    onAdd,
    onChange,
    onRemove,
}: Props) {
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-base font-semibold text-emerald-600 dark:text-emerald-500">
                    <Users className="h-4 w-4" />
                    Parents / Guardians
                </h3>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onAdd}
                    disabled={busy}
                >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add guardian
                </Button>
            </div>

            {data.guardians.length === 0 ? (
                <p className="rounded-md border border-dashed bg-muted/40 px-3 py-4 text-center text-xs text-muted-foreground">
                    No guardians linked yet. Click <strong>Add guardian</strong>{" "}
                    to attach an existing parent or create a new one.
                </p>
            ) : (
                <div className="space-y-3">
                    {data.guardians.map((g, i) => (
                        <GuardianRow
                            key={i}
                            index={i}
                            guardian={g}
                            guardianOptions={guardianOptions}
                            errors={errors}
                            busy={busy}
                            onChange={onChange}
                            onRemove={onRemove}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
