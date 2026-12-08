import { motion } from "framer-motion";
import { shell } from "@/lib/tokens";
import { useAppData } from "@/hooks/use-app-data";
import Counter from "@/lib/counter";

export default function Stats() {
    const { statsData } = useAppData();

    if (!statsData.length) return null;

    return (
        <section
            id="stats"
            className="relative overflow-hidden bg-primary text-primary-foreground"
        >
            <div
                className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay"
                aria-hidden="true"
            />

            <div className={`${shell} relative z-10`}>
                <motion.ul
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, margin: "-60px" }}
                    variants={{
                        hidden: {},
                        show: { transition: { staggerChildren: 0.1 } },
                    }}
                    className="grid grid-cols-2 divide-y divide-primary-foreground/10 sm:divide-y-0 sm:divide-x lg:grid-cols-4"
                >
                    {statsData.map(({ title, to, suffix, icon }, i) => (
                        <motion.li
                            key={title}
                            variants={{
                                hidden: { opacity: 0, y: 20 },
                                show: {
                                    opacity: 1,
                                    y: 0,
                                    transition: {
                                        duration: 0.6,
                                        ease: [0.22, 1, 0.36, 1],
                                    },
                                },
                            }}
                            className="group flex flex-col items-center justify-center text-center px-4 py-6 sm:px-6 sm:py-4"
                        >
                            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-foreground/10 text-primary-foreground transition-transform duration-300 group-hover:scale-110 group-hover:bg-primary-foreground/20">
                                <i
                                    className={`${icon} text-xl`}
                                    aria-hidden="true"
                                />
                            </span>

                            <div className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[40px]">
                                <Counter
                                    to={
                                        typeof to === "number" ? to : Number(to)
                                    }
                                    suffix={suffix}
                                />
                            </div>

                            <div className="mt-2 text-xs font-medium uppercase tracking-widest text-primary-foreground/70 sm:text-sm">
                                {title}
                            </div>
                        </motion.li>
                    ))}
                </motion.ul>
            </div>
        </section>
    );
}
