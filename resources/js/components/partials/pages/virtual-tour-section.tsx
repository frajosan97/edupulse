import useAppData from "@/hooks/use-app-data";
import Section from "@/components/section";
import { motion } from "framer-motion";
import { Play } from "lucide-react";

interface VirtualTourSectionProps {
    heading?: string;
    description?: string;
    youtubeId?: string;
    embedUrl?: string;
}

/** Map tenant institution_type → the noun used in copy. */
function typeLabel(type?: string | null): string {
    if (!type) return "Campus";

    const t = type.toLowerCase();

    if (t.includes("university")) return "University";
    if (t.includes("college")) return "College";
    if (t.includes("polytechnic")) return "Polytechnic";
    if (t.includes("institute")) return "Institute";
    if (t.includes("school")) return "School";

    return "Campus";
}

/** Tailor the description per institution type. */
function defaultDescription(
    type?: string | null,
    name?: string | null,
): string {
    const who = name ? `${name}` : "our campus";
    const t = (type ?? "").toLowerCase();

    if (t.includes("university")) {
        return `Step inside ${who} from anywhere in the world. Explore lecture halls, libraries, research labs, and student spaces — all in stunning 4K.`;
    }

    if (t.includes("college")) {
        return `Take a closer look at ${who}. Wander through classrooms, workshops, the library, and the spaces where our students learn and connect.`;
    }

    if (t.includes("polytechnic")) {
        return `Explore ${who} virtually — from hands-on workshops and labs to studios and student commons, all in stunning 4K.`;
    }

    if (t.includes("school")) {
        return `Get a feel for ${who}. Tour our classrooms, grounds, and learning spaces from the comfort of your screen.`;
    }

    return `Step inside ${who} from anywhere in the world. Explore the spaces where our community learns, works, and connects — all in stunning 4K.`;
}

export default function VirtualTourSection({
    heading,
    description,
    youtubeId = "dQw4w9WgXcQ",
    embedUrl,
}: VirtualTourSectionProps) {
    const { tenant } = useAppData();

    const label = typeLabel(tenant?.institution_type);

    const resolvedHeading =
        heading ?? `Take a Virtual Tour of ${tenant?.name ?? "Our Campus"}`;

    const resolvedDescription =
        description ??
        defaultDescription(tenant?.institution_type, tenant?.name);

    const src =
        embedUrl ??
        `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1`;

    return (
        <Section
            eyebrow={`${label} Experience`}
            title={resolvedHeading}
            description={resolvedDescription}
            icon={Play}
            align="center"
            size="lg"
            margin="mb-8"
            padding="px-4"
            titleClassName="text-primary-foreground"
            descriptionClassName="text-primary-foreground/80"
            eyebrowClassName="text-primary-foreground/70"
            columns={1}
            className="bg-primary px-0 pt-10 sm:pt-14"
            contentClassName="block"
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{
                    duration: 0.7,
                    ease: [0.22, 1, 0.36, 1],
                    delay: 0.1,
                }}
                className="w-full"
            >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                    <iframe
                        src={src}
                        title={resolvedHeading}
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="absolute inset-0 h-full w-full"
                    />
                </div>
            </motion.div>
        </Section>
    );
}
