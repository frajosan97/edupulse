import { Form, Head } from "@inertiajs/react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { store } from "@/routes/login";
import { request } from "@/routes/password";
import { LogIn } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";

import PasskeyVerify from "@/components/passkey-verify";
import InputError from "@/components/input-error";
import PasswordInput from "@/components/password-input";
import TextLink from "@/components/text-link";
import SectionHeading from "@/components/section-heading";
import { portalLabel } from "@/lib/portal-label";

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Props) {
    const { currentModule } = useAppData();
    const label = portalLabel(currentModule);
    const isStudent = currentModule === "student";

    const pageTitle = label ? `${label} Login` : "Log in";
    const heading = label ? `${label} Login` : "Log in to your account";
    const description = isStudent
        ? "Sign in to the student portal with your admission or registration number and password."
        : label
          ? `Sign in to the ${label.toLowerCase()} portal with your email and password.`
          : "Enter your email and password below to log in";

    const identifierField = isStudent ? "admission_number" : "email";

    return (
        <>
            <Head title={pageTitle} />

            {/* <PasskeyVerify /> */}

            <SectionHeading
                title={heading}
                description={description}
                align="center"
                size="sm"
            />

            <Form
                {...store.form()}
                resetOnSuccess={["password"]}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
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
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="username"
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
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="email"
                                            placeholder="email@example.com"
                                        />
                                        <InputError message={errors.email} />
                                    </>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <div className="flex items-center">
                                    <Label htmlFor="password">Password</Label>
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="ml-auto text-sm"
                                            tabIndex={5}
                                        >
                                            Forgot your password?
                                        </TextLink>
                                    )}
                                </div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="Password"
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center space-x-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label htmlFor="remember">Remember me</Label>
                            </div>

                            <Button
                                type="submit"
                                className="mt-4 w-full"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing ? <Spinner /> : <LogIn />}
                                Log in
                            </Button>
                        </div>
                    </>
                )}
            </Form>

            {status && (
                <div className="mt-4 text-center text-sm font-medium text-green-600">
                    {status}
                </div>
            )}
        </>
    );
}

Login.layout = {
    title: "Log in to your account",
    description: "Enter your email and password below to log in",
};
