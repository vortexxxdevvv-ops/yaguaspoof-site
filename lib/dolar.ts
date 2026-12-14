/*
 * Cotización del dólar blue. Se consulta una vez por hora y se cachea; si la
 * API no responde, cae al valor de respaldo para que el sitio nunca quede sin
 * precios en pesos.
 */
const FALLBACK = Number(process.env.BLUE_FALLBACK ?? 1200);

export type BlueRate = { rate: number; source: "live" | "fallback"; updatedAt: number };

export async function blueRate(): Promise<BlueRate> {
  try {
    const res = await fetch("https://dolarapi.com/v1/dolares/blue", {
      next: { revalidate: 3600 },
      headers: { accept: "application/json" },
    });
    if (res.ok) {
      const data = (await res.json()) as { venta?: number; fechaActualizacion?: string };
      const venta = Number(data.venta ?? 0);
      if (venta > 0) {
        return {
          rate: venta,
          source: "live",
          updatedAt: data.fechaActualizacion
            ? Math.floor(new Date(data.fechaActualizacion).getTime() / 1000)
            : Math.floor(Date.now() / 1000),
        };
      }
    }
  } catch {
    /* sin red o API caída: se usa el respaldo */
  }
  return { rate: FALLBACK, source: "fallback", updatedAt: Math.floor(Date.now() / 1000) };
}

export function roundArs(value: number) {
  if (value <= 0) return 0;
  return Math.round(value / 100) * 100;
}
