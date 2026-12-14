import { useForm } from "@inertiajs/react";
import { useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ScrollableFormDialog } from "@/components/ui/scrollable-form-dialog";

import streams from "@/routes/streams";
import type { Stream } from "@/types/stream";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    stream: Stream | null;
    onSuccess?: () => void;
}

interface FormData {
    name: string;
    code: string;
    is_active: boolean;
}

type FormErrors = Partial<Record<keyof FormData, string>>;

const EMPTY_FORM: FormData = {
    name: "",
    code: "",
    is_active: true,
};

function getInitialData(s: Stream | null): FormData {
    if (!s) return { ...EMPTY_FORM };
    return {
        name: s.name ?? "",
        code: s.code ?? "",
        is_active: Boolean(s.is_active),
    };
}

export default function StreamDialog({
    open,
    onOpenChange,
    stream,
    onSuccess,
}: Props) {
    const { data, setData, post, put, processing, errors, reset, clearErrors } =
        useForm<FormData>({ ...EMPTY_FORM });

    const isEditing = stream !== null;

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            return;
        }
        clearErrors();
        setData(getInitialData(stream));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, stream?.id]);

    const updateField = useCallback(
        <K extends keyof FormData>(field: K, value: FormData[K]) => {
            setData(field, value);
            clearErrors(field);
        },
        [setData, clearErrors],
    );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (processing) return;

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                onSuccess?.();
            },
        };

        if (stream) {
            put(streams.update.url(stream.id), options);
            return;
        }
        post(streams.store.url(), options);
    };

    const formErrors = errors as FormErrors;

    return (
        <ScrollableFormDialog
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Edit Stream" : "Create Stream"}
            description={
                isEditing
                    ? "Update the stream details below."
                    : "Add a new stream."
            }
            onSubmit={submit}
            processing={processing}
            submitLabel={isEditing ? "Update Stream" : "Create Stream"}
            processingLabel={isEditing ? "Updating..." : "Creating..."}
            maxWidthClass="sm:max-w-lg"
        >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="name">
                        Name<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="name"
                        value={data.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        placeholder="e.g. North"
                        disabled={processing}
                        required
                        maxLength={120}
                        aria-invalid={Boolean(formErrors.name)}
                    />
                    {formErrors.name && (
                        <p className="text-xs text-destructive">
                            {formErrors.name}
                        </p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="code">
                        Code<span className="ml-1 text-destructive">*</span>
                    </Label>
                    <Input
                        id="code"
                        value={data.code}
                        onChange={(e) => updateField("code", e.target.value)}
                        placeholder="e.g. NTH"
                        disabled={processing}
                        required
                        maxLength={50}
                        aria-invalid={Boolean(formErrors.code)}
                    />
                    {formErrors.code && (
                        <p className="text-xs text-destructive">
                            {formErrors.code}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
                <div>
                    <Label htmlFor="is_active">Active</Label>
                    <p className="text-xs text-muted-foreground">
                        Inactive streams cannot be assigned to classes.
                    </p>
                </div>
                <Switch
                    id="is_active"
                    checked={data.is_active}
                    onCheckedChange={(v) => updateField("is_active", v)}
                    disabled={processing}
                />
            </div>
        </ScrollableFormDialog>
    );
}
