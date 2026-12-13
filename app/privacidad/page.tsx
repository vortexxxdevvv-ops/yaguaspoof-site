import type { Metadata } from "next";
import { PageShell, Card } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Privacidad",
  description: "Qué datos guarda YaguaSpoof, para qué y cómo se eliminan.",
};

export default function PrivacidadPage() {
  return (
    <PageShell
      kicker="legal"
      title="Privacidad."
      intro="Se guarda lo mínimo para vender y soportar una licencia. Nada más."
    >
      <Card title="Qué se guarda">
        <p>
          Correo y contraseña (guardada como hash bcrypt, nunca en texto plano). Fecha de alta, pedidos,
          tickets y los comprobantes que subas.
        </p>
        <p>
          El HWID del equipo, que es un hash de CPU, memoria y tamaño del disco del sistema. No es un
          número de serie ni identifica el equipo ante terceros.
        </p>
        <p>
          Los datos de pago no se guardan: la transferencia ocurre fuera del sitio y el comprobante es una
          imagen que subís vos.
        </p>
      </Card>

      <Card title="Para qué se usa">
        <p>
          Para emitir y validar la licencia, atarla a un equipo, responderte tickets y mandarte la clave
          al correo. Nada de publicidad ni de venta de datos.
        </p>
        <p>
          Los tickets con comprobante se publican en un canal privado de Discord para que un
          administrador los revise. Ese canal es de acceso restringido.
        </p>
      </Card>

      <Card title="Con quién se comparte">
        <p>
          Solo con los proveedores necesarios para que el servicio funcione: Vercel (hosting), Neon
          (base de datos), Google (envío de correo) y Discord (revisión de pagos y soporte). No se comparte
          con nadie más.
        </p>
      </Card>

      <Card title="Cuánto se conserva">
        <p>
          Mientras la cuenta exista. Si pedís la baja, se borran la cuenta, las licencias, los pedidos y
          los tickets asociados.
        </p>
      </Card>

      <Card title="Tus derechos">
        <p>
          Podés pedir acceso, corrección o eliminación de tus datos por ticket o por el Discord oficial.
          La baja de la cuenta implica perder las licencias activas.
        </p>
        <p>
          Se aplica la Ley 25.326 de Protección de Datos Personales de la República Argentina.
        </p>
      </Card>
    </PageShell>
  );
}
