import { Info, UserRound } from "lucide-react";
import { useEffect, useRef } from "react";

import { Input } from "@/components/ui/input";
import { FormSelect, selectValue } from "@/components/ui/form-select";
import type { RSOption } from "@/components/ui/form-select";
import { Field } from "@/components/input-form-field";
import { FormSection } from "@/components/forms";

import type { Gender, StudentStatus } from "@/types/student";
import { emailLocalPart, type TabSharedProps } from "../types";

export interface IdentityTabProps extends TabSharedProps {
    emailSuffix: string;
    lastAutoEmail: React.MutableRefObject<string>;
}

function reqLabel(text: string) {
    return (
        <>
            {text} <span className="text-destructive">*</span>
        </>
    );
}

export function IdentityTab({
    data,
    errors,
    options,
    setData,
    emailSuffix,
    lastAutoEmail,
}: IdentityTabProps) {
    /* Auto-generated student email */
    useEffect(() => {
        if (!emailSuffix) return;

        const localPart = emailLocalPart(data.admission_number);
        if (!localPart) return;

        const autoEmail = `${localPart}${emailSuffix}`;

        if (lastAutoEmail.current === autoEmail) return;

        const current = data.email.trim();
        const shouldOverwrite =
            current === "" || current === lastAutoEmail.current;

        if (!shouldOverwrite) return;

        lastAutoEmail.current = autoEmail;
        setData("email", autoEmail);
    }, [
        data.admission_number,
        data.email,
        emailSuffix,
        setData,
        lastAutoEmail,
    ]);

    const genderOption =
        options.genders.find((g) => g.value === data.gender) ?? null;

    const statusOption =
        options.statuses.find((s) => s.value === data.student_status) ?? null;

    return (
        <>
            <FormSection
                icon={UserRound}
                title="Personal details"
                description="The student's identity"
            >
                <Field label={reqLabel("First name")} error={errors.first_name}>
                    <Input
                        id="first_name"
                        value={data.first_name}
                        onChange={(e) => setData("first_name", e.target.value)}
                        placeholder="Amina"
                        autoComplete="given-name"
                        autoFocus
                        required
                    />
                </Field>

                <Field label="Middle name" error={errors.middle_name}>
                    <Input
                        id="middle_name"
                        value={data.middle_name}
                        onChange={(e) => setData("middle_name", e.target.value)}
                        placeholder="W."
                        autoComplete="additional-name"
                    />
                </Field>

                <Field label={reqLabel("Last name")} error={errors.last_name}>
                    <Input
                        id="last_name"
                        value={data.last_name}
                        onChange={(e) => setData("last_name", e.target.value)}
                        placeholder="Otieno"
                        autoComplete="family-name"
                        required
                    />
                </Field>

                <Field
                    label={reqLabel("Admission number")}
                    error={errors.admission_number}
                    hint="Used to auto-generate the student email."
                >
                    <Input
                        id="admission_number"
                        value={data.admission_number}
                        onChange={(e) =>
                            setData("admission_number", e.target.value)
                        }
                        placeholder="ADM-2025-001"
                        required
                    />
                </Field>

                <div className="sm:col-span-2">
                    <Field
                        label={reqLabel("Email")}
                        error={errors.email}
                        hint={
                            emailSuffix
                                ? `Auto-generated from the admission number. Ends with ${emailSuffix}.`
                                : undefined
                        }
                    >
                        <Input
                            id="email"
                            type="email"
                            value={data.email}
                            onChange={(e) => {
                                lastAutoEmail.current = "";
                                setData("email", e.target.value);
                            }}
                            placeholder={
                                emailSuffix
                                    ? `adm-2025-001${emailSuffix}`
                                    : "student@school.edu"
                            }
                            autoComplete="email"
                            required
                        />
                    </Field>
                </div>

                <Field label="Phone" error={errors.phone}>
                    <Input
                        id="phone"
                        value={data.phone}
                        onChange={(e) => setData("phone", e.target.value)}
                        placeholder="+254 700 000 000"
                        autoComplete="tel"
                    />
                </Field>

                <Field label="Gender" error={errors.gender}>
                    <FormSelect<RSOption<Gender>>
                        id="gender"
                        usePortal
                        isSearchable={false}
                        options={options.genders}
                        value={genderOption}
                        onChange={(option) => {
                            const value = selectValue(option);
                            if (value != null) setData("gender", value);
                        }}
                    />
                </Field>
            </FormSection>

            <FormSection
                icon={Info}
                title="Profile"
                description="Enrolment dates & demographic details"
            >
                <Field label="Date of birth" error={errors.date_of_birth}>
                    <Input
                        id="date_of_birth"
                        type="date"
                        value={data.date_of_birth}
                        onChange={(e) =>
                            setData("date_of_birth", e.target.value)
                        }
                    />
                </Field>

                <Field label="Admission date" error={errors.admission_date}>
                    <Input
                        id="admission_date"
                        type="date"
                        value={data.admission_date}
                        onChange={(e) =>
                            setData("admission_date", e.target.value)
                        }
                    />
                </Field>

                <Field label="Nationality" error={errors.nationality}>
                    <Input
                        id="nationality"
                        value={data.nationality}
                        onChange={(e) => setData("nationality", e.target.value)}
                        placeholder="Kenyan"
                    />
                </Field>

                <Field label="Citizenship" error={errors.citizenship}>
                    <Input
                        id="citizenship"
                        value={data.citizenship}
                        onChange={(e) => setData("citizenship", e.target.value)}
                    />
                </Field>

                <div className="sm:col-span-2">
                    <Field
                        label="Residential address"
                        error={errors.residential_address}
                    >
                        <Input
                            id="residential_address"
                            value={data.residential_address}
                            onChange={(e) =>
                                setData("residential_address", e.target.value)
                            }
                        />
                    </Field>
                </div>

                <Field
                    label={reqLabel("Student status")}
                    error={errors.student_status}
                >
                    <FormSelect<RSOption<StudentStatus>>
                        id="student_status"
                        usePortal
                        isSearchable={false}
                        options={options.statuses}
                        value={statusOption}
                        onChange={(option) => {
                            const value = selectValue(option);
                            if (value != null) setData("student_status", value);
                        }}
                    />
                </Field>
            </FormSection>
        </>
    );
}
