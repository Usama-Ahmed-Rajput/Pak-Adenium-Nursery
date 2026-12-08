import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { getSiteSettings } from "@/lib/db";
import { buildBreadcrumbSchema, buildOpenGraphMeta } from "@/lib/seo";
import { FileText } from "lucide-react";

const pageTitle = "Terms & Conditions";
const pageDescription =
  "Order, pricing, payment, and live-plant care terms for Pak Adenium Nursery orders across Pakistan.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/terms",
  },
  openGraph: buildOpenGraphMeta({
    title: `${pageTitle} | Pak Adenium`,
    description: pageDescription,
    url: "/terms",
  }),
};

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const settings = await getSiteSettings();
  const nurseryName = settings.general.nursery_name || "Pak Adenium";
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Terms & Conditions", path: "/terms" },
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
              <FileText className="w-3.5 h-3.5" />
              Nursery Guidelines
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-botanical-950">
              Terms &amp; Conditions
            </h1>
            <p className="text-xs sm:text-sm text-charcoal-muted">
              Clear expectations for ordering living Desert Rose specimens from {nurseryName}.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-botanical-200/80 p-6 sm:p-10 shadow-subtle space-y-6 text-sm text-charcoal-light leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                1. Living Botanical Specimens
              </h2>
              <p>
                Adeniums are living plants with natural variation in caudex contour, branching, foliage density, and seasonal bloom cycles. Measurements listed on product pages reflect typical nursery dimensions at the time of listing.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                2. Pricing &amp; Payment Methods
              </h2>
              <p>
                All prices are displayed in Pakistani Rupees ({settings.general.currency_symbol || "Rs."}). Available payment methods (such as Cash on Delivery or verified mobile wallet transfers) are shown at checkout based on active nursery settings. For mobile wallet payments, please share your transaction confirmation on WhatsApp ({settings.general.phone}) so dispatch can be scheduled promptly.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                3. Order Confirmation &amp; Availability
              </h2>
              <p>
                Inventory is reserved upon order submission. In the rare event a specimen shows unexpected stress or damage during pre-dispatch inspection, our nursery team will contact you before shipping to offer a replacement photo or full cancellation.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                4. Post-Delivery Care
              </h2>
              <p>
                Each plant ships with climate-appropriate care guidance. Bare-root plants should be potted in fast-draining mineral substrate and kept out of heavy water until root establishment begins.
              </p>
            </section>

            <div className="pt-4 border-t border-botanical-100 flex flex-wrap gap-4 text-xs font-medium text-botanical-800">
              <Link href="/return-policy" className="hover:text-clay underline underline-offset-4">
                Shipping &amp; Return Policy
              </Link>
              <Link href="/privacy" className="hover:text-clay underline underline-offset-4">
                Privacy Policy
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
