/**
 * Responsible AI & Privacy-by-Design Utilities
 * Masks Sri Lankan Personal Identifiable Information (PII) before any logging or display preview:
 * - Old NIC: 9 digits + V/X (e.g., 951234567V -> *****4567V)
 * - New NIC: 12 digits (e.g., 199512345678 -> ********5678)
 * - Sri Lankan mobile numbers: 07X-XXXXXXX -> 07X-****567
 * - Passport numbers: N/M + 7 digits -> N****567
 */

const OLD_NIC_REGEX = /\b(\d{5})(\d{4}[VvXx])\b/g;
const NEW_NIC_REGEX = /\b(\d{8})(\d{4})\b/g;
const SL_PHONE_REGEX = /\b(07\d[-\s]?)(\d{4})(\d{3})\b/g;
const PASSPORT_REGEX = /\b([NMnm])(\d{4})(\d{3})\b/g;

export function maskPiiText(input: string): { masked: string; count: number } {
  let count = 0;
  let result = input;

  result = result.replace(OLD_NIC_REGEX, (_m, _prefix, suffix) => {
    count++;
    return `*****${suffix}`;
  });
  result = result.replace(NEW_NIC_REGEX, (_m, _prefix, suffix) => {
    count++;
    return `********${suffix}`;
  });
  result = result.replace(SL_PHONE_REGEX, (_m, prefix, _mid, suffix) => {
    count++;
    return `${prefix}****${suffix}`;
  });
  result = result.replace(PASSPORT_REGEX, (_m, prefix, _mid, suffix) => {
    count++;
    return `${prefix}****${suffix}`;
  });

  return { masked: result, count };
}

export function maskExtractedFields(fields: Record<string, string>): {
  maskedFields: Record<string, string>;
  totalMasked: number;
} {
  const maskedFields: Record<string, string> = {};
  let totalMasked = 0;

  for (const [key, value] of Object.entries(fields)) {
    const { masked, count } = maskPiiText(value || "");
    if (count > 0) {
      maskedFields[key] = masked;
      totalMasked += count;
    } else if (/address/i.test(key) && value.length > 10) {
      maskedFields[key] = `${value.slice(0, 6)}•••••${value.slice(-6)}`;
      totalMasked += 1;
    } else {
      maskedFields[key] = value;
    }
  }

  return { maskedFields, totalMasked };
}
