import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { getSiteSettings } from "@/lib/db";
import { buildBreadcrumbSchema, buildOpenGraphMeta } from "@/lib/seo";
import { Truck } from "lucide-react";

const pageTitle = "Shipping & Return Policy";
const pageDescription =
  "Live plant dispatch schedule, courier partners, shipping fees, and transit-damage support at Pak Adenium Nursery.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: "/return-policy",
  },
  openGraph: buildOpenGraphMeta({
    title: `${pageTitle} | Pak Adenium`,
    description: pageDescription,
    url: "/return-policy",
  }),
};

export const dynamic = "force-dynamic";

export default async function ReturnPolicyPage() {
  const settings = await getSiteSettings();
  const nurseryName = settings.general.nursery_name || "Pak Adenium";
  const currency = settings.general.currency_symbol || "Rs.";
  const shippingFee = settings.shipping.default_shipping_fee;
  const freeThreshold = settings.shipping.free_shipping_threshold;
  const couriers =
    settings.shipping.courier_partners?.length > 0
      ? settings.shipping.courier_partners.join(", ")
      : "TCS Express, Leopards Courier, Daewoo Cargo";

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Shipping & Return Policy", path: "/return-policy" },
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
              <Truck className="w-3.5 h-3.5" />
              Dispatch &amp; Care Assurance
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-botanical-950">
              Shipping &amp; Return Policy
            </h1>
            <p className="text-xs sm:text-sm text-charcoal-muted">
              How we pack and dispatch living Desert Roses safely across Pakistan.
            </p>
          </div>

          <div className="rounded-3xl bg-white border border-botanical-200/80 p-6 sm:p-10 shadow-subtle space-y-6 text-sm text-charcoal-light leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                1. Dispatch Schedule &amp; Couriers
              </h2>
              <p>
                {settings.shipping.delivery_time_notes ||
                  "Live specimens are dispatched early in the week to minimize weekend courier delays."}{" "}
                Orders ship via {couriers}.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                2. Shipping Charges
              </h2>
              <p>
                Standard nationwide shipping is{" "}
                <span className="font-medium text-botanical-950">
                  {currency} {shippingFee.toLocaleString()}
                </span>
                {freeThreshold > 0
                  ? `, with free shipping on orders of ${currency} ${freeThreshold.toLocaleString()} or above.`
                  : "."}{" "}
                Individual specimens with special packing or city restrictions note those requirements directly on their product page.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                3. Cancellations Before Dispatch
              </h2>
              <p>
                Orders can be modified or cancelled before courier handoff by messaging us on WhatsApp ({settings.general.phone}) with your order number.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-serif text-xl font-medium text-botanical-950">
                4. Transit Damage &amp; Live Plant Support
              </h2>
              <p>
                Because live plants are perishable, general change-of-mind returns after dispatch are not accepted. However, if a plant arrives severely damaged in transit or differs materially from your order, please share clear unboxing photos or a brief unboxing video on WhatsApp within 24 hours of delivery so our team can review and arrange a fair replacement or resolution.
              </p>
            </section>

            <div className="pt-4 border-t border-botanical-100 flex flex-wrap gap-4 text-xs font-medium text-botanical-800">
              <Link href="/privacy" className="hover:text-clay underline underline-offset-4">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-clay underline underline-offset-4">
                Terms &amp; Conditions
              </Link>
              <Link href="/order-lookup" className="hover:text-clay underline underline-offset-4">
                Track Order Status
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
