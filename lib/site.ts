export const publicUrl = (process.env.PUBLIC_URL ?? "https://yagua.store").replace(/\/$/, "");

export type BankInfo = {
  alias: string;
  cbu: string;
  holder: string;
  notes: string;
  currency: string;
};

export function bankInfo(): BankInfo {
  return {
    // Sin alias real no se muestra uno inventado: el CBU/CVU es el destino.
    alias: (process.env.BANK_ALIAS ?? "").trim(),
    cbu: process.env.BANK_CBU ?? "",
    holder: process.env.BANK_HOLDER ?? "YaguaSpoof",
    notes:
      process.env.BANK_NOTES ??
      "Transferí el monto exacto y subí el comprobante en el ticket. La licencia se emite cuando el pago se acredita.",
    currency: process.env.BANK_CURRENCY ?? "USD",
  };
}

export function makeOrderCode() {
  const stamp = Date.now().toString(36).toUpperCase();
  const tail = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `YGS-${stamp}-${tail}`;
}
