
/* -------------------------------------------------------------------------- */
/*                                Module Types                                */
/* -------------------------------------------------------------------------- */

export interface Module {
    id: number;
    name: string;
    slug: string;
    code: string;
    order_number: number | null;

    icon: string | null;
    description: string | null;

    base_price: string;
    included_students: number;
    per_student_price: string;
    max_bill_amount: string;

    featured: boolean;
    is_active: boolean;
    features: string[] | null;

    created_at: string | null;
    updated_at: string | null;
    deleted_at: string | null;
}

/* -------------------------------------------------------------------------- */
/*                                Module Form                                 */
/* -------------------------------------------------------------------------- */

export type ModuleForm = Omit<
    Module,
    | "id"
    | "slug"
    | "base_price"
    | "per_student_price"
    | "max_bill_amount"
    | "icon"
    | "description"
    | "features"
    | "created_at"
    | "updated_at"
    | "deleted_at"
> & {
    icon: string;
    description: string;

    base_price: number;
    per_student_price: number;
    max_bill_amount: number;

    features: string[];
};

/* -------------------------------------------------------------------------- */
/*                                  Defaults                                  */
/* -------------------------------------------------------------------------- */

export const EMPTY_MODULE_FORM: ModuleForm = {
    name: "",
    code: "",
    order_number: 0,

    icon: "",
    description: "",

    base_price: 0,
    included_students: 200,
    per_student_price: 0,
    max_bill_amount: 500000,

    featured: false,
    is_active: true,
    features: [],
};

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function toNumber(value: unknown, fallback = 0): number {
    if (value === null || value === undefined || value === "") {
        return fallback;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : fallback;
}

/* -------------------------------------------------------------------------- */
/*                                  Mappers                                   */
/* -------------------------------------------------------------------------- */

export function moduleToForm(
    module?: Partial<Module> | null,
): ModuleForm {
    if (!module) {
        return { ...EMPTY_MODULE_FORM };
    }

    return {
        name: module.name ?? "",
        code: module.code ?? "",
        order_number: module.order_number ?? 0,

        icon: module.icon ?? "",
        description: module.description ?? "",

        base_price: toNumber(module.base_price),
        included_students: toNumber(module.included_students, 200),
        per_student_price: toNumber(module.per_student_price),
        max_bill_amount: toNumber(module.max_bill_amount, 500000),

        featured: module.featured ?? false,
        is_active: module.is_active ?? true,

        features: Array.isArray(module.features)
            ? [...module.features]
            : [],
    };
}

export function formToModulePayload(form: ModuleForm) {
    return {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        order_number: form.order_number,

        icon: form.icon.trim() || null,
        description: form.description.trim() || null,

        base_price: form.base_price,
        included_students: form.included_students,
        per_student_price: form.per_student_price,
        max_bill_amount: form.max_bill_amount,

        featured: form.featured,
        is_active: form.is_active,

        features: form.features
            .map((feature) => feature.trim())
            .filter(Boolean),
    };
}
