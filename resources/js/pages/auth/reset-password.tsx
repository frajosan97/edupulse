import { Form, Head } from "@inertiajs/react";
import { useAppData } from "@/hooks/use-app-data";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
import SectionHeading from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { update } from "@/routes/password";
import { portalLabel } from "@/lib/portal-label";

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Props) {
    const { currentModule } = useAppData();
    const label = portalLabel(currentModule);
    const isStudent = currentModule === "student";

    const pageTitle = label ? `Reset password` : "Reset password";
    const description = isStudent
        ? "Please enter a new password for your student account below."
        : "Please enter your new password below";

    return (
        <>
            <Head title={pageTitle} />

            <SectionHeading
                title={pageTitle}
                description={description}
                align="center"
                size="sm"
            />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={["password", "password_confirmation"]}
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="email">
                                {isStudent
                                    ? "Admission / Registration Number"
                                    : "Email"}
                            </Label>
                            <Input
                                id="email"
                                type={isStudent ? "text" : "email"}
                                name="email"
                                autoComplete={isStudent ? "username" : "email"}
                                value={email}
                                className="mt-1 block w-full"
                                readOnly
                            />
                            <InputError
                                message={errors.email}
                                className="mt-2"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password">Password</Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                className="mt-1 block w-full"
                                autoFocus
                                placeholder="Password"
                                passwordrules={passwordRules}
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">
                                Confirm password
                            </Label>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                className="mt-1 block w-full"
                                placeholder="Confirm password"
                                passwordrules={passwordRules}
                            />
                            <InputError
                                message={errors.password_confirmation}
                                className="mt-2"
                            />
                        </div>

                        <Button
                            type="submit"
                            className="mt-4 w-full"
                            disabled={processing}
                            data-test="reset-password-button"
                        >
                            {processing && <Spinner />}
                            Reset password
                        </Button>
                    </div>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: "Reset password",
    description: "Please enter your new password below",
};
