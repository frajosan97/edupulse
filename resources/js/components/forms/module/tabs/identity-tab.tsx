// resources/js/components/modules/form-tabs/identity-tab.tsx
import { Info } from "lucide-react";

import { Field } from "@/components/input-form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormSection } from "@/components/forms/components";
import { cn } from "@/lib/utils";

import type { Module, ModuleForm } from "@/types/module";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

type IdentityTabData = Pick<
    ModuleForm,
    "name" | "code" | "icon" | "description" | "order_number"
>;

interface Props {
    data: IdentityTabData;
    errors: Record<string, string | undefined>;
    setData: <K extends keyof ModuleForm>(key: K, value: ModuleForm[K]) => void;
    module?: Module;
    isEdit: boolean;
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function reqLabel(text: string) {
    return (
        <>
            {text} <span className="text-destructive">*</span>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function IdentityTab({ data, errors, setData, module, isEdit }: Props) {
    const icon = data.icon.trim();
    const normalizedIcon = icon
        ? icon.startsWith("bi-")
            ? icon
            : `bi-${icon}`
        : "bi-question-circle";

    return (
        <>
            <FormSection
                icon={Info}
                title="Identity"
                description="Configure the module name, code and catalogue appearance."
            >
                <Field
                    label={reqLabel("Name")}
                    hint="Display name shown throughout the module catalogue."
                    error={errors.name}
                >
                    <Input
                        id="name"
                        value={data.name}
                        onChange={(event) =>
                            setData("name", event.target.value)
                        }
                        placeholder="e.g. Student Analytics"
                        autoFocus={!isEdit}
                        required
                    />
                </Field>

                <Field
                    label={reqLabel("Code")}
                    hint="Unique identifier, uppercase, without spaces."
                    error={errors.code}
                >
                    <Input
                        id="code"
                        value={data.code}
                        onChange={(event) =>
                            setData("code", event.target.value.toUpperCase())
                        }
                        placeholder="e.g. ANALYTICS"
                        className="font-mono"
                        required
                    />
                </Field>

                <Field
                    label="Sort order"
                    hint="Lower numbers appear first in the catalogue."
                    error={errors.order_number}
                >
                    <Input
                        id="order_number"
                        type="number"
                        min={1}
                        step={1}
                        value={data.order_number ?? ""}
                        onChange={(event) =>
                            setData(
                                "order_number",
                                Math.max(
                                    1,
                                    Number.parseInt(event.target.value, 10) ||
                                        1,
                                ),
                            )
                        }
                    />
                </Field>

                {isEdit && module && (
                    <Field
                        label="Slug"
                        hint="Automatically generated from the module name and cannot be edited."
                    >
                        <Input
                            id="slug"
                            value={module.slug}
                            readOnly
                            className="bg-muted font-mono"
                        />
                    </Field>
                )}

                <Field
                    label="Icon"
                    hint="Bootstrap Icon class, e.g. bi-graph-up or bi-cash-stack."
                    error={errors.icon}
                >
                    <div className="flex items-center gap-2">
                        <div
                            className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground"
                            aria-hidden="true"
                        >
                            <i
                                className={cn(
                                    "bi",
                                    normalizedIcon,
                                    "text-lg leading-none",
                                )}
                            />
                        </div>

                        <Input
                            id="icon"
                            value={data.icon}
                            onChange={(event) =>
                                setData("icon", event.target.value)
                            }
                            onBlur={(event) =>
                                setData("icon", event.target.value.trim())
                            }
                            placeholder="e.g. bi-graph-up"
                            className="font-mono"
                        />
                    </div>
                </Field>

                <Field
                    label="Description"
                    hint="Briefly explain the module's purpose and the features it provides."
                    error={errors.description}
                >
                    <Textarea
                        id="description"
                        value={data.description}
                        onChange={(event) =>
                            setData("description", event.target.value)
                        }
                        rows={3}
                        placeholder="Describe what this module offers..."
                        className="resize-none"
                    />
                </Field>
            </FormSection>

            <p className="mt-1.5 text-xs text-muted-foreground">
                Browse available icons at{" "}
                <a
                    href="https://icons.getbootstrap.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-foreground"
                >
                    Bootstrap Icons
                </a>
                .
            </p>
        </>
    );
}
