// resources/js/components/modules/form-tabs/features-tab.tsx
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Sparkles, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSection } from "@/components/forms/components";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    features: string[];
    errors: Record<string, string | undefined>;
    setFeatures: (features: string[]) => void;
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function FeaturesTab({ features, errors, setFeatures }: Props) {
    const addFeature = () => setFeatures([...features, ""]);

    const updateFeature = (i: number, value: string) => {
        const next = [...features];
        next[i] = value;
        setFeatures(next);
    };

    const removeFeature = (i: number) => {
        setFeatures(features.filter((_, idx) => idx !== i));
    };

    return (
        <>
            <FormSection
                icon={Sparkles}
                title="Features"
                description="Bullet points shown on the module card and catalogue."
            >
                {features.length === 0 ? (
                    <div className="rounded-lg border border-dashed bg-muted/20 p-6 text-center sm:col-span-2">
                        <Sparkles className="mx-auto h-6 w-6 text-muted-foreground" />
                        <p className="mt-2 text-sm text-muted-foreground">
                            No features yet.
                        </p>
                    </div>
                ) : (
                    <AnimatePresence initial={false}>
                        {features.map((feature, i) => {
                            const perItemErr = errors[`features.${i}`];

                            return (
                                <motion.div
                                    key={i}
                                    layout
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    className="flex items-start gap-2 sm:col-span-2"
                                >
                                    <div className="min-w-0 flex-1">
                                        <Input
                                            value={feature}
                                            onChange={(e) =>
                                                updateFeature(i, e.target.value)
                                            }
                                            placeholder={`Feature ${i + 1}`}
                                            aria-invalid={!!perItemErr}
                                            className={cn(
                                                perItemErr &&
                                                    "border-destructive focus-visible:ring-destructive",
                                            )}
                                        />
                                        {perItemErr && (
                                            <p className="mt-1 text-xs font-medium text-destructive">
                                                {perItemErr}
                                            </p>
                                        )}
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeFeature(i)}
                                        className="h-9 w-9 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        aria-label="Remove feature"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                )}

                {errors.features && (
                    <p className="text-xs font-medium text-destructive sm:col-span-2">
                        {errors.features}
                    </p>
                )}

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addFeature}
                    className="w-full sm:col-span-2"
                >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add feature
                </Button>
            </FormSection>
        </>
    );
}
