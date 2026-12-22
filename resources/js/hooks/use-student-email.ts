import { emailLocalPart } from "@/lib/utils";
import { useCallback, useEffect, useRef } from "react";

interface UseStudentEmailOptions {
    /** Current admission number (source of the local part). */
    admissionNumber: string;
    /** Current email value in form state. */
    email: string;
    /** Domain suffix, e.g. "@school.edu". */
    emailSuffix: string;
    /** Setter that writes the email into form state. */
    onEmailChange: (email: string) => void;
    /** Whether the auto-generation effect should run (e.g. only on create). */
    enabled?: boolean;
}

/**
 * Generates a student email from the admission number and keeps it in sync
 * with form state, without clobbering a manually edited email.
 *
 * - Auto-fills when the email is empty or still equals the last auto value.
 * - Stops auto-filling once the user edits the email manually.
 */
export function useStudentEmail({
    admissionNumber,
    email,
    emailSuffix,
    onEmailChange,
    enabled = true,
}: UseStudentEmailOptions) {
    const lastAutoEmail = useRef<string>("");

    // Reset the "last auto value" when the suffix or admission number changes
    // so a fresh auto-email can be generated.
    useEffect(() => {
        if (!enabled) return;
        if (!emailSuffix) return;

        const localPart = emailLocalPart(admissionNumber);
        if (!localPart) return;

        const autoEmail = `${localPart}${emailSuffix}`;

        if (lastAutoEmail.current === autoEmail) return;

        const current = email.trim();
        const shouldOverwrite =
            current === "" || current === lastAutoEmail.current;

        if (!shouldOverwrite) return;

        lastAutoEmail.current = autoEmail;
        onEmailChange(autoEmail);
    }, [admissionNumber, email, emailSuffix, onEmailChange, enabled]);

    /** Call this when the user types in the email field manually. */
    const markManualEdit = useCallback(() => {
        lastAutoEmail.current = "";
    }, []);

    /** Build the email outside of the effect (e.g. for previews). */
    const buildEmail = useCallback(
        (admNo: string = admissionNumber) => {
            const localPart = emailLocalPart(admNo);
            if (!localPart || !emailSuffix) return "";
            return `${localPart}${emailSuffix}`;
        },
        [admissionNumber, emailSuffix],
    );

    return { markManualEdit, buildEmail };
}