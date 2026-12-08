import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { getSiteSettings } from "@/lib/db";
import { buildBreadcrumbSchema, buildOpenGraphMeta } from "@/lib/seo";
import { ShieldCheck } from "lucide-react";

const pageTitle = "Privacy Policy";
const pageDescription =
  "How Pak Adenium Nursery collects, uses, and protects your order and contact information in Pakistan.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/privacy",
  },
  openGraph: buildOpenGraphMeta({
    title: `${pageTitle} | Pak Adenium`,
    description: pageDescription,
    url: "/privacy",
  }),
};

export const dynamic = "force-dynamic";

export default async function PrivacyPolicyPage() {
  const settings = await getSiteSettings();
  const nurseryName = settings.general.nursery_name || "Pak Adenium";
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Privacy Policy", path: "/privacy" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Navbar
        announcement={settings.announcement}
        whatsappNumber={settings.general.whatsapp}
        phone={settings.general.phone}
        address={settings.general.address}
        nurseryName={nurseryName}
      />

      <main className="flex-1 bg-ivory py-12 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-3 text-center max-w-2xl mx-auto">
            <span className="text-xs uppercase tracking-widest text-clay font-medium flex items-center justify-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              Customer Privacy
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-botanical-950">
              Privacy Policy
            </h1>
            <p className="text-xs sm:text-sm text-charcoal-muted">
              Applies to orders and inquiries placed through {nurseryName}.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-botanical-200/80 p-6 sm:p-10 shadow-subtle space-y-6 text-sm text-charcoal-light leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                1. Information We Collect
              </h2>
              <p>
                When you place an order or submit an inquiry, we collect only the details needed to fulfill your request: your name, phone and WhatsApp numbers, optional email address, delivery city/province, shipping address, and order notes.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                2. How We Use Your Information
              </h2>
              <p>
                Your contact and delivery details are used strictly to confirm orders, coordinate dispatch with Pakistani courier partners, share tracking updates via WhatsApp or phone, and respond to plant-care inquiries. We do not sell, rent, or trade customer contact lists to third parties.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                3. Cookies &amp; Order Access
              </h2>
              <p>
                We use essential browser storage for your shopping bag and a secure, HTTP-only order access cookie after checkout so you can view your order confirmation safely.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                4. Data Updates &amp; Contact
              </h2>
              <p>
                If you would like to update or remove your contact details from an inquiry or past order record, please contact us at{" "}
                <span className="font-medium text-botanical-950">{settings.general.email}</span> or call{" "}
                <span className="font-medium text-botanical-950">{settings.general.phone}</span>.
              </p>
            </section>

            <div className="pt-4 border-t border-botanical-100 flex flex-wrap gap-4 text-xs font-medium text-botanical-800">
              <Link href="/return-policy" className="hover:text-clay underline underline-offset-4">
                Shipping &amp; Return Policy
              </Link>
              <Link href="/terms" className="hover:text-clay underline underline-offset-4">
                Terms &amp; Conditions
              </Link>
              <Link href="/contact" className="hover:text-clay underline underline-offset-4">
                Contact Nursery
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer
        nurseryName={nurseryName}
        tagline={settings.general.tagline}
        phone={settings.general.phone}
        email={settings.general.email}
        address={settings.general.address}
        whatsappNumber={settings.general.whatsapp}
        social={settings.social}
      />
    </>
  );
}
