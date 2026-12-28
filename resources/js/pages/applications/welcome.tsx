// resources/js/pages/applicant/welcome.tsx
import { Head, Link } from "@inertiajs/react";
import { LogIn, UserPlus } from "lucide-react";

import useAppData from "@/hooks/use-app-data";
import ApplicationLayout from "@/layouts/application-layout";

interface FeeRow {
    category: string;
    fee: number;
}

const DEFAULT_FEES: FeeRow[] = [
    { category: "Certificate", fee: 500 },
    // { category: "Diploma", fee: 500 },
    // { category: "Undergraduate", fee: 1500 },
    // { category: "Masters", fee: 2000 },
    // { category: "PHD", fee: 2000 },
];

const DOCUMENTS_REQUIRED = [
    {
        title: "Passport photo",
        detail: "A clear passport-sized photo is required",
    },
    {
        title: "Scanned National ID",
        detail: "Applies to Kenyan applicants above 18 years of age",
    },
    {
        title: "Scanned Birth Certificate",
        detail: "Applies to Kenyan applicants below 18 years of age",
    },
    {
        title: "Scanned Valid Passport",
        detail: "Applies to non-Kenyan applicants",
    },
    {
        title: "Academic certificates",
        detail: "At least 1 academic certificate depending on the programme category",
    },
];

function SectionCard({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="overflow-hidden rounded-none border border-border bg-background shadow-sm">
            <header className="border-b-2 border-accent bg-primary px-6 py-4 text-center">
                <h2 className="text-base font-semibold tracking-[-0.01em] text-primary-foreground">
                    {title}
                </h2>
            </header>
            <div className="px-6 py-6 sm:px-8 sm:py-8">{children}</div>
        </section>
    );
}

function StepList({ steps }: { steps: React.ReactNode[] }) {
    return (
        <ol className="space-y-3.5 text-[15px] leading-relaxed text-muted-foreground">
            {steps.map((step, index) => (
                <li key={index} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-none bg-primary/10 font-mono text-xs font-bold text-primary">
                        {index + 1}
                    </span>
                    <span className="text-foreground/85">{step}</span>
                </li>
            ))}
        </ol>
    );
}

export default function WelcomePage() {
    const { platformName, tenant, contacts } = useAppData();

    const institutionType = tenant?.institution_type || "";
    const isTertiary = ["college", "university"].includes(institutionType);

    return (
        <>
            <Head title={`Online Applications - ${platformName}`} />

            <div className="bg-muted/40 py-10 sm:py-14">
                <div className="mx-auto w-full max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
                    {/* ── Page Heading ── */}
                    <div className="text-center">
                        <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-foreground sm:text-3xl">
                            Online Application and Registration Guidelines
                        </h1>
                        <p className="mx-auto mt-2 max-w-2xl text-[15px] text-muted-foreground">
                            Follow the steps below to apply for admission to{" "}
                            {platformName}
                            {contacts?.abbreviation
                                ? ` (${contacts.abbreviation})`
                                : ""}
                            .
                        </p>
                    </div>

                    {/* ── Sponsorship Cards ── */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        {/* Self Sponsored */}
                        <SectionCard title="Self Sponsored Students">
                            <p className="mb-5 text-[15px] leading-relaxed text-muted-foreground">
                                To join the institution as a self-sponsored
                                student, follow the steps below:
                            </p>

                            <StepList
                                steps={[
                                    <>
                                        Decide the programme that you want to
                                        undertake and ensure you meet the
                                        programme qualifications stated in the
                                        &ldquo;Our Programmes&rdquo; menu above.
                                    </>,
                                    <>
                                        Click on &ldquo;Apply&rdquo; at the top
                                        of this page or at the bottom of this
                                        section.
                                    </>,
                                    <>
                                        Fill in the required information in each
                                        step of the application.
                                    </>,
                                    <>
                                        Finish the application process and
                                        submit your application.
                                    </>,
                                    <>
                                        Once your application is submitted
                                        successfully, you will receive an email
                                        from us indicating your application ID.
                                    </>,
                                    <>
                                        Pay the indicated application fee
                                        depending on the programme (find payment
                                        details below).
                                    </>,
                                    <>
                                        To keep track of your application
                                        status, log in with the Application ID
                                        and Password used during creation of
                                        your account.
                                    </>,
                                ]}
                            />

                            <div className="mt-8 flex justify-center">
                                <Link
                                    href="/ssp/register"
                                    className="inline-flex items-center gap-2 rounded-none bg-accent px-7 py-2.5 text-sm font-bold text-accent-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                >
                                    <UserPlus
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    <span>Apply</span>
                                </Link>
                            </div>
                        </SectionCard>

                        {/* Government Sponsored */}
                        <SectionCard title="Government Sponsored Students">
                            <p className="mb-5 text-[15px] leading-relaxed text-muted-foreground">
                                To join the institution as a Government
                                sponsored student, follow the steps below:
                            </p>

                            <StepList
                                steps={[
                                    <>
                                        First ensure you have received an
                                        invitation to our institution from the
                                        relevant placement service.
                                    </>,
                                    <>
                                        Click on login at the top of this page
                                        or at the bottom of this section.
                                    </>,
                                    <>Enter the required login details.</>,
                                    <>
                                        The first time you login, you are
                                        required to accept or reject the
                                        programme you have been offered.
                                        Accepting the offer gives you access to
                                        other services while rejecting denies
                                        you access to any other services.
                                    </>,
                                ]}
                            />

                            <div className="mt-8 flex justify-center">
                                <Link
                                    href="/login/gsp"
                                    className="inline-flex items-center gap-2 rounded-none bg-accent px-7 py-2.5 text-sm font-bold text-accent-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                >
                                    <LogIn
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                    />
                                    <span>Login</span>
                                </Link>
                            </div>
                        </SectionCard>
                    </div>

                    {/* ── Requirements & Payment Details ── */}
                    <SectionCard title="Requirements & Payment Details">
                        <div className="space-y-8">
                            {/* Documents */}
                            <div>
                                <h3 className="text-base font-bold italic text-foreground">
                                    a) Documents Required for Application &
                                    Registration
                                </h3>
                                <p className="mt-2 text-[15px] text-muted-foreground">
                                    To apply or register for a programme, you
                                    are required to attach the following
                                    documents:
                                </p>

                                <ol className="mt-4 space-y-2.5 text-[15px] text-foreground/85">
                                    {DOCUMENTS_REQUIRED.map((doc, index) => (
                                        <li
                                            key={doc.title}
                                            className="flex items-start gap-2.5"
                                        >
                                            <span className="font-mono text-sm font-semibold text-primary">
                                                {index + 1}.
                                            </span>
                                            <span>
                                                <strong className="font-semibold text-foreground">
                                                    {doc.title}
                                                </strong>{" "}
                                                — {doc.detail}
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            </div>

                            <hr className="border-border" />

                            {/* Payment Details */}
                            <div>
                                <h3 className="text-base font-bold italic text-foreground">
                                    b) Payment Details
                                </h3>
                                <p className="mt-2 text-[15px] font-semibold text-foreground">
                                    Application Fees
                                </p>

                                <div className="mt-4 max-w-md overflow-hidden rounded-none border border-border">
                                    <table className="w-full border-collapse text-left text-sm">
                                        <thead>
                                            <tr className="bg-primary text-primary-foreground">
                                                <th className="px-4 py-3 text-xs font-bold uppercase tracking-[0.1em]">
                                                    Programme Category
                                                </th>
                                                <th className="w-36 px-4 py-3 text-xs font-bold uppercase tracking-[0.1em]">
                                                    Fee (KSH)
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border bg-background">
                                            {DEFAULT_FEES.map((row) => (
                                                <tr
                                                    key={row.category}
                                                    className="transition-colors hover:bg-muted/50"
                                                >
                                                    <td className="px-4 py-2.5 text-foreground/85">
                                                        {row.category}
                                                    </td>
                                                    <td className="px-4 py-2.5 font-mono text-foreground/85">
                                                        {row.fee.toLocaleString()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </SectionCard>
                </div>
            </div>
        </>
    );
}

WelcomePage.layout = (page: React.ReactNode) => (
    <ApplicationLayout>{page}</ApplicationLayout>
);
