import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { ContactForm } from "@/components/ContactForm";

export const metadata: Metadata = {
  title: "Let's Build Something — Mohammad Abrar Khan",
  description:
    "Tell me about your project — budget, scope, and requirements — and let's build something worth remembering.",
};

export default function ContactPage() {
  return (
    <>
      <Header />
      <main className="flex-1 w-full bg-[#050505] text-white pt-32 pb-24">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-neutral-400 hover:text-white transition-colors mb-12"
          >
            <ArrowLeft size={14} />
            Back to Home
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <h1 className="font-syne font-extrabold text-4xl sm:text-5xl uppercase tracking-tight leading-none mb-6">
                Let&apos;s Build Something
              </h1>
              <p className="text-neutral-400 font-light leading-relaxed max-w-md">
                Share a few details about your project and I&apos;ll come back to you with next
                steps.
              </p>
            </div>

            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
