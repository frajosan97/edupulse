import { Form, Head } from "@inertiajs/react";
import { useAppData } from "@/hooks/use-app-data";
import InputError from "@/components/input-error";
import SectionHeading from "@/components/section-heading";
import TextLink from "@/components/text-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { login } from "@/routes";
import { email } from "@/routes/password";
import { portalLabel } from "@/lib/portal-label";

export default function ForgotPassword({ status }: { status?: string }) {
    const { currentModule } = useAppData();
    const label = portalLabel(currentModule);
    const isStudent = currentModule === "student";

    const pageTitle = label ? `Reset password` : "Forgot password";
    const description = isStudent
        ? "Enter your admission or registration number to receive a password reset link."
        : "Enter your email to receive a password reset link";

    return (
        <>
            <Head title={pageTitle} />

            <SectionHeading
                title={pageTitle}
                description={description}
                align="center"
                size="sm"
            />

            {status && (
                <div className="mb-4 text-center text-sm font-medium text-green-600">
                    {status}
                </div>
            )}

            <div className="space-y-6">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                {isStudent ? (
                                    <>
                                        <Label htmlFor="admission_number">
                                            Admission / Registration Number
                                        </Label>
                                        <Input
                                            id="admission_number"
                                            type="text"
                                            name="admission_number"
                                            autoComplete="username"
                                            autoFocus
                                            placeholder="e.g. ADM/2024/001 or REG-12345"
                                        />
                                        <InputError
                                            message={errors.admission_number}
                                        />
                                    </>
                                ) : (
                                    <>
                                        <Label htmlFor="email">
                                            Email address
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            name="email"
                                            autoComplete="off"
                                            autoFocus
                                            placeholder="email@example.com"
                                        />
                                        <InputError message={errors.email} />
                                    </>
                                )}
                            </div>

                            <div className="my-6 flex items-center justify-start">
                                <Button
                                    className="w-full"
                                    disabled={processing}
                                    data-test="email-password-reset-link-button"
                                >
                                    {processing && <Spinner />}
                                    {isStudent
                                        ? "Send password reset link"
                                        : "Email password reset link"}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 text-center text-sm text-muted-foreground">
                    <span>Or, return to</span>
                    <TextLink href={login()}>log in</TextLink>
                </div>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: "Forgot password",
    description: "Enter your email to receive a password reset link",
};
