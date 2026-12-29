import { Plus, Star, Trash2, UserRound, Users, Phone } from "lucide-react";
import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSelect, selectValue } from "@/components/ui/form-select";
import type { RSOption } from "@/components/ui/form-select";
import { Field } from "@/components/input-form-field";
import { FormSection } from "@/components/forms/components";

import {
    RELATIONSHIP_OPTIONS,
    createEmptyGuardian,
    guardianFullName,
    type GuardianFormValues,
    type TabSharedProps,
} from "@/types/student-form";

function reqLabel(text: string) {
    return (
        <>
            {text} <span className="text-destructive">*</span>
        </>
    );
}

export function GuardiansTab({ data, errors, setData }: TabSharedProps) {
    const addGuardian = useCallback(() => {
        setData("guardians", [...data.guardians, createEmptyGuardian()]);
    }, [data.guardians, setData]);

    const removeGuardian = useCallback(
        (index: number) => {
            setData(
                "guardians",
                data.guardians.filter((_, i) => i !== index),
            );
        },
        [data.guardians, setData],
    );

    const updateGuardian = useCallback(
        <K extends keyof GuardianFormValues>(
            index: number,
            field: K,
            value: GuardianFormValues[K],
        ) => {
            setData(
                "guardians",
                data.guardians.map((guardian, i) =>
                    i === index ? { ...guardian, [field]: value } : guardian,
                ),
            );
        },
        [data.guardians, setData],
    );

    const setPrimaryGuardian = useCallback(
        (index: number) => {
            setData(
                "guardians",
                data.guardians.map((guardian, i) => ({
                    ...guardian,
                    is_primary_contact: i === index,
                })),
            );
        },
        [data.guardians, setData],
    );

    const guardianErrors = errors as Record<string, string | undefined>;
    const getGuardianError = (index: number, field: keyof GuardianFormValues) =>
        guardianErrors[`guardians.${index}.${field}`];

    return (
        <FormSection
            icon={Users}
            title="Parents & guardians"
            description="Add the people responsible for this student. A student can have multiple parents or guardians."
        >
            <div className="col-span-full flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
                <div>
                    <p className="text-sm font-medium">
                        {data.guardians.length}{" "}
                        {data.guardians.length === 1 ? "guardian" : "guardians"}{" "}
                        added
                    </p>
                    <p className="text-xs text-muted-foreground">
                        At least one guardian is recommended.
                    </p>
                </div>

                <Button
                    type="button"
                    size="sm"
                    onClick={addGuardian}
                    variant="outline"
                    aria-label="Add guardian"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Add guardian
                </Button>
            </div>

            {data.guardians.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center">
                    <Users className="mb-3 h-9 w-9 text-muted-foreground" />

                    <p className="text-sm font-medium">
                        No parents or guardians added
                    </p>

                    <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                        Add a parent or guardian to keep emergency contacts and
                        family information on the student's record.
                    </p>

                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="mt-4"
                        onClick={addGuardian}
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        Add first guardian
                    </Button>
                </div>
            )}

            {data.guardians.map((guardian, index) => {
                const relationshipOption =
                    RELATIONSHIP_OPTIONS.find(
                        (option) => option.value === guardian.relationship,
                    ) ?? null;

                return (
                    <div
                        key={guardian.id ?? `guardian-${index}`}
                        className="col-span-full space-y-5 rounded-xl border bg-card p-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                    <UserRound className="h-5 w-5" />
                                </div>

                                <div>
                                    <p className="text-sm font-semibold">
                                        Guardian {index + 1}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {guardianFullName(guardian) ||
                                            "New guardian"}
                                    </p>
                                </div>
                            </div>

                            <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => removeGuardian(index)}
                                aria-label={`Remove guardian ${index + 1}`}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <Field
                                label={reqLabel("First name")}
                                error={getGuardianError(index, "first_name")}
                            >
                                <Input
                                    value={guardian.first_name}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "first_name",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="John"
                                    required
                                />
                            </Field>

                            <Field
                                label="Middle name"
                                error={getGuardianError(index, "middle_name")}
                            >
                                <Input
                                    value={guardian.middle_name ?? ""}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "middle_name",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Optional"
                                />
                            </Field>

                            <Field
                                label={reqLabel("Last name")}
                                error={getGuardianError(index, "last_name")}
                            >
                                <Input
                                    value={guardian.last_name}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "last_name",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Doe"
                                    required
                                />
                            </Field>

                            <Field
                                label={reqLabel("Relationship")}
                                error={getGuardianError(index, "relationship")}
                            >
                                <FormSelect<RSOption<string>>
                                    usePortal
                                    isSearchable
                                    options={RELATIONSHIP_OPTIONS}
                                    value={relationshipOption}
                                    onChange={(option) => {
                                        const value = selectValue(option);
                                        updateGuardian(
                                            index,
                                            "relationship",
                                            value ?? "",
                                        );
                                    }}
                                />
                            </Field>

                            <Field
                                label={reqLabel("Phone")}
                                error={getGuardianError(index, "phone")}
                            >
                                <Input
                                    type="tel"
                                    value={guardian.phone}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "phone",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="+254 700 000 000"
                                    required
                                />
                            </Field>

                            <Field
                                label="Alternative phone"
                                error={getGuardianError(
                                    index,
                                    "alternative_phone",
                                )}
                            >
                                <Input
                                    type="tel"
                                    value={guardian.alternative_phone ?? ""}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "alternative_phone",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="+254 700 000 000"
                                />
                            </Field>

                            <Field
                                label="Email"
                                error={getGuardianError(index, "email")}
                            >
                                <Input
                                    type="email"
                                    value={guardian.email ?? ""}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "email",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="parent@example.com"
                                />
                            </Field>

                            <Field
                                label="Occupation"
                                error={getGuardianError(index, "occupation")}
                            >
                                <Input
                                    value={guardian.occupation ?? ""}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "occupation",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Teacher"
                                />
                            </Field>

                            <Field
                                label="Residential address"
                                error={getGuardianError(
                                    index,
                                    "residential_address",
                                )}
                            >
                                <Input
                                    value={guardian.residential_address ?? ""}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "residential_address",
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Residential address"
                                />
                            </Field>
                        </div>

                        <div className="space-y-3 border-t pt-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Contact & permissions
                            </p>

                            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                                <input
                                    type="checkbox"
                                    checked={guardian.is_primary_contact}
                                    onChange={() => setPrimaryGuardian(index)}
                                    className="mt-0.5 h-4 w-4 accent-primary"
                                />
                                <span className="min-w-0">
                                    <span className="flex items-center gap-2 text-sm font-medium">
                                        <Star className="h-4 w-4 text-amber-500" />
                                        Primary contact
                                    </span>
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                        Main person the institution should
                                        contact about the student. Selecting
                                        this makes this guardian the only
                                        primary contact.
                                    </span>
                                </span>
                            </label>

                            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                                <input
                                    type="checkbox"
                                    checked={guardian.is_emergency_contact}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "is_emergency_contact",
                                            e.target.checked,
                                        )
                                    }
                                    className="mt-0.5 h-4 w-4 accent-primary"
                                />
                                <span>
                                    <span className="flex items-center gap-2 text-sm font-medium">
                                        <Phone className="h-4 w-4 text-muted-foreground" />
                                        Emergency contact
                                    </span>
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                        Can be contacted in an emergency.
                                        Multiple emergency contacts are allowed.
                                    </span>
                                </span>
                            </label>

                            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                                <input
                                    type="checkbox"
                                    checked={guardian.can_collect}
                                    onChange={(e) =>
                                        updateGuardian(
                                            index,
                                            "can_collect",
                                            e.target.checked,
                                        )
                                    }
                                    className="mt-0.5 h-4 w-4 accent-primary"
                                />
                                <span>
                                    <span className="flex items-center gap-2 text-sm font-medium">
                                        <Users className="h-4 w-4 text-muted-foreground" />
                                        Authorised to collect
                                    </span>
                                    <span className="mt-1 block text-xs text-muted-foreground">
                                        Authorised to collect the student from
                                        the institution.
                                    </span>
                                </span>
                            </label>
                        </div>
                    </div>
                );
            })}

            {data.guardians.length > 0 && (
                <div className="col-span-full">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addGuardian}
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        Add another guardian
                    </Button>
                </div>
            )}

            {errors.guardians && (
                <p className="col-span-full text-sm text-destructive">
                    {errors.guardians}
                </p>
            )}
        </FormSection>
    );
}
