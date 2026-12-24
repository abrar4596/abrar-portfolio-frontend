import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PROJECTS, REMOVED_PROJECT_SLUGS, getProjectBySlug } from "@/data/projects";

export function generateStaticParams() {
  return PROJECTS.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found — Mohammad Abrar Khan",
    };
  }

  return {
    title: `${project.title} — Case Study | Mohammad Abrar Khan`,
    description: project.summary,
  };
}

export default async function ProjectCaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (REMOVED_PROJECT_SLUGS.has(slug)) {
    redirect("/#projects");
  }

  const project = getProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  const currentIndex = PROJECTS.findIndex((item) => item.slug === project.slug);
  const nextProject = PROJECTS[(currentIndex + 1) % PROJECTS.length];

  return (
    <>
      <Header />
      <main className="flex-1 w-full bg-[#050505] text-white pt-28 pb-24">
        <article className="max-w-5xl mx-auto px-6 md:px-12">
          <Link
            href="/#projects"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-neutral-400 hover:text-white transition-colors mb-12"
          >
            <ArrowLeft size={14} />
            Back to Featured Projects
          </Link>

          <header className="mb-12">
            <div className="flex items-center gap-4 mb-4">
              <span className="font-mono text-sm text-neutral-500">{project.num}</span>
              <span className="text-xs uppercase tracking-[0.2em] text-neutral-500">
                Case Study
              </span>
            </div>

            <h1 className="font-syne font-extrabold text-4xl sm:text-5xl md:text-6xl uppercase tracking-tight leading-none mb-4">
              {project.title}
            </h1>

            <p className="text-lg md:text-xl text-neutral-300 font-light max-w-3xl">
              {project.subtitle}
            </p>

            {project.liveUrl && (
              <div className="mt-8">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-white text-black text-xs uppercase tracking-[0.18em] font-semibold hover:bg-neutral-200 transition-colors"
                >
                  Visit Live Site
                  <ArrowUpRight size={16} />
                </a>
              </div>
            )}
          </header>

          <div className="w-full aspect-[16/9] relative overflow-hidden rounded-lg border border-neutral-800 bg-[#0d0d0d] mb-14">
            <Image
              src={project.image}
              alt={project.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 960px"
              className="object-cover"
            />
          </div>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-12 border-t border-neutral-900 pt-12">
            <div className="md:col-span-2 space-y-10">
              <div>
                <h2 className="text-xs uppercase tracking-[0.2em] text-neutral-500 mb-4">
                  Overview
                </h2>
                <p className="text-neutral-300 leading-relaxed text-base md:text-lg font-light">
                  {project.summary}
                </p>
              </div>

              <div>
                <h2 className="text-xs uppercase tracking-[0.2em] text-neutral-500 mb-4">
                  Key Highlights & Architecture
                </h2>
                <ul className="space-y-4">
                  {project.highlights.map((highlight, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-neutral-300 text-sm md:text-base leading-relaxed"
                    >
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-white shrink-0" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <aside className="space-y-6">
              <div>
                <h2 className="text-xs uppercase tracking-[0.2em] text-neutral-500 mb-4">
                  Tech Stack
                </h2>
                <div className="flex flex-wrap gap-2">
                  {project.stack.map((item) => (
                    <span
                      key={item}
                      className="px-3 py-1.5 text-xs text-neutral-300 border border-neutral-800 rounded-full bg-[#0a0a0a]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </aside>
          </section>

          {nextProject && nextProject.slug !== project.slug && (
            <div className="mt-20 pt-10 border-t border-neutral-900 flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.2em] text-neutral-500">
                Next Project
              </span>
              <Link
                href={`/projects/${nextProject.slug}`}
                className="group inline-flex items-center gap-3 font-syne font-bold text-xl md:text-2xl uppercase text-neutral-300 hover:text-white transition-colors"
              >
                <span>{nextProject.title}</span>
                <ArrowUpRight
                  size={20}
                  className="text-neutral-500 group-hover:text-white transition-colors"
                />
              </Link>
            </div>
          )}
        </article>
      </main>
      <Footer />
    </>
  );
}
