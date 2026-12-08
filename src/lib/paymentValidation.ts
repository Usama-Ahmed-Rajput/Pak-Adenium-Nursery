import type { PaymentSettings } from "@/types";

export type OrderPaymentMethod = "Cash on Delivery" | "Bank Transfer" | "EasyPaisa/JazzCash";

export type StrictPaymentSettingsResult =
  | { ok: true; paymentMethods: PaymentSettings }
  | { ok: false; reason: "query_error" | "missing" | "malformed" | "unexpected_error" };

/**
 * Strictly parses a raw site_settings.payment_methods value without permissive fallbacks.
 * Requires all four enablement flags to be explicit booleans so missing or malformed config fails closed.
 */
export function parseStrictPaymentSettings(raw: unknown): StrictPaymentSettingsResult {
  if (raw === null || raw === undefined) {
    return { ok: false, reason: "missing" };
  }

  if (typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "malformed" };
  }

  const record = raw as Record<string, unknown>;
  const hasValidFlags =
    typeof record.cod_enabled === "boolean" &&
    typeof record.bank_transfer_enabled === "boolean" &&
    typeof record.easypaisa_enabled === "boolean" &&
    typeof record.jazzcash_enabled === "boolean";

  if (!hasValidFlags) {
    return { ok: false, reason: "malformed" };
  }

  return {
    ok: true,
    paymentMethods: {
      cod_enabled: record.cod_enabled as boolean,
      bank_transfer_enabled: record.bank_transfer_enabled as boolean,
      bank_title: typeof record.bank_title === "string" ? record.bank_title : "",
      bank_name: typeof record.bank_name === "string" ? record.bank_name : "",
      account_number: typeof record.account_number === "string" ? record.account_number : "",
      iban: typeof record.iban === "string" ? record.iban : "",
      easypaisa_enabled: record.easypaisa_enabled as boolean,
      easypaisa_number: typeof record.easypaisa_number === "string" ? record.easypaisa_number : "",
      jazzcash_enabled: record.jazzcash_enabled as boolean,
      jazzcash_number: typeof record.jazzcash_number === "string" ? record.jazzcash_number : "",
    },
  };
}

/**
 * Checks whether a requested checkout payment method is explicitly enabled in verified settings.
 */
export function isPaymentMethodEnabled(
  method: OrderPaymentMethod,
  pm: PaymentSettings
): boolean {
  if (method === "Cash on Delivery") {
    return pm.cod_enabled === true;
  }
  if (method === "Bank Transfer") {
    return pm.bank_transfer_enabled === true;
  }
  if (method === "EasyPaisa/JazzCash") {
    return pm.easypaisa_enabled === true || pm.jazzcash_enabled === true;
  }
  return false;
}
