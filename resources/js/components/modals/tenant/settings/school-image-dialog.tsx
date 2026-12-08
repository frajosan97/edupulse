import { useEffect, type FormEvent } from "react";
import { useForm, usePage } from "@inertiajs/react";
import { Save } from "lucide-react";

import { Field } from "@/components/input-form-field";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import Section from "@/components/section";

import {
    store as storeSchoolImage,
    update as updateSchoolImage,
} from "@/routes/school-images";

import type {
    SelectOption,
    SchoolImage,
    SchoolImageFormData,
} from "@/types/school-image";
import type { SharedProps } from "@/types/shared";

/*
|--------------------------------------------------------------------------
| Styles
|--------------------------------------------------------------------------
*/

const inputClass =
    "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60";

/*
|--------------------------------------------------------------------------
| Owner types
|--------------------------------------------------------------------------
*/

export type OwnerType =
    | "faculties"
    | "schools"
    | "departments"
    | "programmes"
    | "courses";

type Owner = {
    type: OwnerType;
    id: number;
};

/*
|--------------------------------------------------------------------------
| Props
|--------------------------------------------------------------------------
*/

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    image?: SchoolImage | null;
    nextOrder: number;

    /**
     * Optional overrides. When omitted the dialog reads
     * `schoolImageOptions` from shared Inertia props.
     */
    typeOptions?: SelectOption[];
    diskOptions?: SelectOption[];
    providerOptions?: SelectOption[];

    /**
     * Owner to attach the image to.
     * Ignored on edit (the image is already attached; the update
     * route is scoped by the owner in the URL).
     */
    owner?: Owner;

    /**
     * Explicit URL overrides. When provided they take precedence over
     * `owner` and the default school-images routes.
     */
    storeUrl?: string;
    updateUrl?: (id: number) => string;
};

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

const toDateTimeLocal = (value: string | null): string => {
    if (!value) return "";

    return value.replace(" ", "T").slice(0, 16);
};

const emptyForm = (nextOrder: number): SchoolImageFormData => ({
    image_type: "gallery",

    image: null,
    image_path: "",

    disk: "public",
    provider: "local",

    alt_text: "",
    caption: "",

    title: "",
    subtitle: "",
    description: "",

    button_text: "",
    button_url: "",
    open_in_new_tab: false,

    background_overlay: 0,

    display_order: nextOrder,
    is_public: true,
    is_active: true,

    start_date: "",
    end_date: "",
});

const imageToForm = (image: SchoolImage): SchoolImageFormData => ({
    image_type: image.image_type,

    image: null,

    // External images use an editable URL.
    // Local storage paths are preserved by the backend.
    image_path: image.provider === "external" ? (image.image_path ?? "") : "",

    disk: image.disk,
    provider: image.provider ?? "local",

    alt_text: image.alt_text ?? "",
    caption: image.caption ?? "",

    title: image.title ?? "",
    subtitle: image.subtitle ?? "",
    description: image.description ?? "",

    button_text: image.button_text ?? "",
    button_url: image.button_url ?? "",
    open_in_new_tab: image.open_in_new_tab ?? false,

    background_overlay: image.background_overlay ?? 0,

    display_order: image.display_order ?? 0,
    is_public: image.is_public,
    is_active: image.is_active,

    start_date: toDateTimeLocal(image.start_date),
    end_date: toDateTimeLocal(image.end_date),
});

/**
 * Build the store/update URLs from an owner, or fall back to the
 * default school-images routes.
 */
const resolveUrls = (
    owner: Owner | undefined,
    storeUrl: string | undefined,
    updateUrl: ((id: number) => string) | undefined,
): { store: string; update: (id: number) => string } => {
    if (storeUrl && updateUrl) {
        return { store: storeUrl, update: updateUrl };
    }

    if (owner) {
        const base = `/${owner.type}/${owner.id}/images`;

        return {
            store: base,
            update: (id) => `${base}/${id}`,
        };
    }

    // Legacy: top-level school-images routes (unattached images).
    return {
        store: storeSchoolImage().url,
        update: (id) => updateSchoolImage(id).url,
    };
};

/*
|--------------------------------------------------------------------------
| Component
|--------------------------------------------------------------------------
*/

export function SchoolImageDialog({
    open,
    onOpenChange,
    image,
    nextOrder,
    typeOptions,
    diskOptions,
    providerOptions,
    owner,
    storeUrl,
    updateUrl,
}: Props) {
    const sharedOptions = usePage<SharedProps>().props.schoolImageOptions;

    // Fall back to the shared props when a caller doesn't override.
    const resolvedTypeOptions = typeOptions ?? sharedOptions.typeOptions;
    const resolvedDiskOptions = diskOptions ?? sharedOptions.diskOptions;
    const resolvedProviderOptions =
        providerOptions ?? sharedOptions.providerOptions;

    const isEdit = Boolean(image);

    const {
        data,
        setData,
        post,
        transform,
        processing,
        errors,
        setDefaults,
        setError,
        clearErrors,
        isDirty,
    } = useForm<SchoolImageFormData>(
        image ? imageToForm(image) : emptyForm(nextOrder),
    );

    const isHeroImage = data.image_type === "hero";
    const isExternal = data.provider === "external";

    const urls = resolveUrls(owner, storeUrl, updateUrl);

    /*
    |--------------------------------------------------------------------------
    | Initialize Form
    |--------------------------------------------------------------------------
    */

    useEffect(() => {
        if (!open) return;

        const initialData = image ? imageToForm(image) : emptyForm(nextOrder);

        setData(initialData);
        setDefaults(initialData);
        clearErrors();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, image?.id, nextOrder]);

    /*
    |--------------------------------------------------------------------------
    | Handle Provider Change
    |--------------------------------------------------------------------------
    */

    const handleProviderChange = (provider: string) => {
        setData((previous) => ({
            ...previous,
            provider: provider as SchoolImageFormData["provider"],
            image_path: provider === "external" ? previous.image_path : "",
        }));

        clearErrors("provider", "image_path", "image");
    };

    /*
    |--------------------------------------------------------------------------
    | Submit
    |--------------------------------------------------------------------------
    */

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        clearErrors("image", "image_path");

        // An external image must have a URL.
        if (isExternal && !(data.image_path ?? "").trim()) {
            setError("image_path", "Please provide an external image URL.");
            return;
        }

        // A new locally stored image must have an uploaded file.
        // Switching an existing external image to local storage also
        // requires uploading a replacement file.
        const requiresUpload =
            !isExternal && (!isEdit || image?.provider === "external");

        if (requiresUpload && !data.image) {
            setError("image", "Please select an image to upload.");
            return;
        }

        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        transform((form) => {
            const { image_path, ...payload } = form;

            if (form.provider === "external") {
                return {
                    ...payload,
                    image_path: (image_path ?? "").trim() || null,
                    ...(isEdit ? { _method: "PUT" } : {}),
                };
            }

            return {
                ...payload,
                ...(isEdit ? { _method: "PUT" } : {}),
            };
        });

        if (isEdit && image) {
            post(urls.update(image.id), options);
        } else {
            post(urls.store, options);
        }
    };

    /*
    |--------------------------------------------------------------------------
    | Render
    |--------------------------------------------------------------------------
    */

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
                <form
                    onSubmit={submit}
                    encType="multipart/form-data"
                    className="flex min-h-0 flex-1 flex-col"
                >
                    {/* Header */}

                    <DialogHeader className="shrink-0 border-b px-6 py-4">
                        <DialogTitle>
                            {isEdit ? "Edit Image" : "Add Image"}
                        </DialogTitle>

                        <DialogDescription>
                            {isEdit
                                ? "Update image details, content and display settings."
                                : owner
                                  ? "Upload or register an image for this record."
                                  : "Upload or register an image for your school website."}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Scrollable Body */}

                    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
                        <div className="space-y-6">
                            {/* Image Details */}

                            <Section
                                title="Image Details"
                                description="Choose the image type and provide its source and accessibility information."
                                size="xs"
                            >
                                <Field
                                    label="Image type"
                                    error={errors.image_type}
                                >
                                    <select
                                        className={inputClass}
                                        value={data.image_type}
                                        onChange={(event) =>
                                            setData(
                                                "image_type",
                                                event.target
                                                    .value as SchoolImageFormData["image_type"],
                                            )
                                        }
                                    >
                                        {resolvedTypeOptions.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>

                                <Field
                                    label="Storage provider"
                                    error={errors.provider}
                                >
                                    <select
                                        className={inputClass}
                                        value={data.provider}
                                        onChange={(event) =>
                                            handleProviderChange(
                                                event.target.value,
                                            )
                                        }
                                    >
                                        {resolvedProviderOptions.map(
                                            (option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </Field>

                                <Field label="Storage disk" error={errors.disk}>
                                    <select
                                        className={inputClass}
                                        value={data.disk}
                                        disabled={isExternal}
                                        onChange={(event) =>
                                            setData(
                                                "disk",
                                                event.target
                                                    .value as SchoolImageFormData["disk"],
                                            )
                                        }
                                    >
                                        {resolvedDiskOptions.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>

                                {isExternal ? (
                                    <Field
                                        label="External image URL"
                                        error={errors.image_path}
                                        className="md:col-span-2"
                                    >
                                        <input
                                            type="url"
                                            required
                                            className={inputClass}
                                            value={data.image_path ?? ""}
                                            onChange={(event) =>
                                                setData(
                                                    "image_path",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="https://example.com/image.jpg"
                                        />
                                    </Field>
                                ) : (
                                    <Field
                                        label={
                                            isEdit
                                                ? "Replace image (optional)"
                                                : "Upload image"
                                        }
                                        error={errors.image}
                                        className="md:col-span-2"
                                    >
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/gif"
                                            required={
                                                !isEdit ||
                                                image?.provider === "external"
                                            }
                                            className={inputClass}
                                            onChange={(event) => {
                                                setData(
                                                    "image",
                                                    event.target.files?.[0] ??
                                                        null,
                                                );
                                                clearErrors("image");
                                            }}
                                        />

                                        <p className="mt-1 text-xs text-muted-foreground">
                                            JPG, JPEG, PNG, WEBP or GIF. Maximum
                                            5 MB.
                                        </p>

                                        {image?.url && !data.image && (
                                            <div className="mt-3 flex items-center gap-3">
                                                <img
                                                    src={image.url}
                                                    alt={
                                                        image.alt_text ??
                                                        "Current image"
                                                    }
                                                    className="size-16 rounded-lg border object-cover"
                                                />

                                                <span className="text-xs text-muted-foreground">
                                                    Current image. Upload a new
                                                    file to replace it.
                                                </span>
                                            </div>
                                        )}

                                        {data.image && (
                                            <p className="mt-2 text-xs text-muted-foreground">
                                                Selected: {data.image.name}
                                            </p>
                                        )}
                                    </Field>
                                )}

                                <Field
                                    label="Alternative text"
                                    error={errors.alt_text}
                                >
                                    <input
                                        className={inputClass}
                                        value={data.alt_text}
                                        onChange={(event) =>
                                            setData(
                                                "alt_text",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Describe the image for accessibility"
                                    />
                                </Field>

                                <Field label="Caption" error={errors.caption}>
                                    <input
                                        className={inputClass}
                                        value={data.caption}
                                        onChange={(event) =>
                                            setData(
                                                "caption",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Optional image caption"
                                    />
                                </Field>
                            </Section>

                            {/* Hero Slide Content */}

                            {isHeroImage && (
                                <Section
                                    title="Slide Content"
                                    description="Content displayed over the hero image."
                                    size="xs"
                                >
                                    <Field label="Title" error={errors.title}>
                                        <input
                                            className={inputClass}
                                            value={data.title}
                                            onChange={(event) =>
                                                setData(
                                                    "title",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Main slide heading"
                                        />
                                    </Field>

                                    <Field
                                        label="Subtitle"
                                        error={errors.subtitle}
                                    >
                                        <input
                                            className={inputClass}
                                            value={data.subtitle}
                                            onChange={(event) =>
                                                setData(
                                                    "subtitle",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Supporting heading"
                                        />
                                    </Field>

                                    <Field
                                        label="Description"
                                        error={errors.description}
                                        className="md:col-span-2"
                                    >
                                        <textarea
                                            rows={3}
                                            className={inputClass}
                                            value={data.description}
                                            onChange={(event) =>
                                                setData(
                                                    "description",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="Describe the message of this slide"
                                        />
                                    </Field>

                                    <Field
                                        label="Button text"
                                        error={errors.button_text}
                                    >
                                        <input
                                            className={inputClass}
                                            value={data.button_text}
                                            onChange={(event) =>
                                                setData(
                                                    "button_text",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="e.g. Learn More"
                                        />
                                    </Field>

                                    <Field
                                        label="Button URL"
                                        error={errors.button_url}
                                    >
                                        <input
                                            type="url"
                                            className={inputClass}
                                            value={data.button_url}
                                            onChange={(event) =>
                                                setData(
                                                    "button_url",
                                                    event.target.value,
                                                )
                                            }
                                            placeholder="https://example.com/admissions"
                                        />
                                    </Field>

                                    <Field label="Open in new tab">
                                        <label className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={data.open_in_new_tab}
                                                onChange={(event) =>
                                                    setData(
                                                        "open_in_new_tab",
                                                        event.target.checked,
                                                    )
                                                }
                                                className="size-4 rounded border-input"
                                            />

                                            <span className="text-sm">
                                                Open button link in a new tab
                                            </span>
                                        </label>
                                    </Field>

                                    <Field
                                        label="Background overlay (%)"
                                        error={errors.background_overlay}
                                    >
                                        <input
                                            type="number"
                                            min={0}
                                            max={100}
                                            className={inputClass}
                                            value={data.background_overlay}
                                            onChange={(event) =>
                                                setData(
                                                    "background_overlay",
                                                    event.target.value === ""
                                                        ? 0
                                                        : Number(
                                                              event.target
                                                                  .value,
                                                          ),
                                                )
                                            }
                                        />
                                    </Field>
                                </Section>
                            )}

                            {/* Display Settings */}

                            <Section
                                title="Display Settings"
                                description="Control the ordering and visibility of this image."
                                size="xs"
                            >
                                <Field
                                    label="Display order"
                                    error={errors.display_order}
                                >
                                    <input
                                        type="number"
                                        min={0}
                                        className={inputClass}
                                        value={data.display_order}
                                        onChange={(event) =>
                                            setData(
                                                "display_order",
                                                event.target.value === ""
                                                    ? 0
                                                    : Number(
                                                          event.target.value,
                                                      ),
                                            )
                                        }
                                    />
                                </Field>

                                <Field label="Public">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={data.is_public}
                                            onChange={(event) =>
                                                setData(
                                                    "is_public",
                                                    event.target.checked,
                                                )
                                            }
                                            className="size-4 rounded border-input"
                                        />

                                        <span className="text-sm">
                                            Show on the public website
                                        </span>
                                    </label>
                                </Field>

                                <Field label="Active">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={data.is_active}
                                            onChange={(event) =>
                                                setData(
                                                    "is_active",
                                                    event.target.checked,
                                                )
                                            }
                                            className="size-4 rounded border-input"
                                        />

                                        <span className="text-sm">
                                            Image is active
                                        </span>
                                    </label>
                                </Field>
                            </Section>

                            {/* Scheduling */}

                            <Section
                                title="Scheduling"
                                description="Optionally control when this image should be displayed."
                                size="xs"
                            >
                                <Field
                                    label="Start date"
                                    error={errors.start_date}
                                >
                                    <input
                                        type="datetime-local"
                                        className={inputClass}
                                        value={data.start_date}
                                        onChange={(event) =>
                                            setData(
                                                "start_date",
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>

                                <Field label="End date" error={errors.end_date}>
                                    <input
                                        type="datetime-local"
                                        className={inputClass}
                                        value={data.end_date}
                                        onChange={(event) =>
                                            setData(
                                                "end_date",
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </Section>
                        </div>
                    </div>

                    {/* Footer */}

                    <DialogFooter className="shrink-0 border-t px-6 py-4 sm:justify-end">
                        <button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            disabled={processing}
                            className="inline-flex items-center rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={processing || (isEdit && !isDirty)}
                            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Save className="size-4" />

                            {processing
                                ? "Saving..."
                                : isEdit
                                  ? "Save changes"
                                  : "Create image"}
                        </button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
