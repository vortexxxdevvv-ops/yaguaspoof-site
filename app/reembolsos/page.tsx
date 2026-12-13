import type { Metadata } from "next";
import { PageShell, Card } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Política de reembolsos",
  description: "Cuándo se devuelve el dinero de una licencia de YaguaSpoof.",
};

export default function ReembolsosPage() {
  return (
    <PageShell
      kicker="legal"
      title="Reembolsos."
      intro="Producto digital con entrega inmediata. Estas son las reglas, sin letra chica."
    >
      <Card title="Se devuelve completo">
        <p>
          Si transferiste y la clave nunca se emitió por un error nuestro, o si el pago se acreditó dos
          veces, se devuelve el monto exacto por el mismo medio.
        </p>
        <p>
          Si el comprobante fue rechazado y el dinero ya salió de tu cuenta, se coordina la devolución por
          ticket.
        </p>
      </Card>

      <Card title="No se devuelve">
        <p>
          Una vez emitida la clave, el acceso es inmediato e irreversible: la clave ya está firmada y
          atada a tu equipo. Por eso no hay devolución por arrepentimiento después de la emisión.
        </p>
        <p>
          Tampoco corresponde devolución si el software no funciona por causas ajenas: sistema operativo
          modificado, antivirus que bloquea el ejecutable, equipo sin WebView2, o un anticheat que cambió
          su detección después de la compra.
        </p>
      </Card>

      <Card title="Casos especiales">
        <p>
          Si compraste y no pudiste activar por un problema del producto, abrí un ticket dentro de las 48
          horas con capturas del error. Se diagnostica y, si es un fallo nuestro sin solución, se devuelve
          el dinero.
        </p>
        <p>
          Los contracargos sin reclamo previo dan de baja la cuenta y la licencia.
        </p>
      </Card>

      <Card title="Cómo pedirlo">
        <p>
          Desde la cuenta, en Tickets, indicá el código de pedido y el motivo. La respuesta llega por el
          mismo ticket y al Gmail registrado.
        </p>
      </Card>
    </PageShell>
  );
}
