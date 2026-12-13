import type { Metadata } from "next";
import { PageShell, Card } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description: "Cómo comprar, cómo llega la clave, qué pasa si cambio de equipo y cómo funciona el HWID.",
};

const FAQ: [string, string][] = [
  [
    "¿Cómo compro?",
    "Elegís el plan en la web, transferís el monto exacto a los datos que muestra el pedido y subís el comprobante en el ticket. Cuando se acredita, la clave se emite y queda en tu cuenta.",
  ],
  [
    "¿Cuánto tarda la aprobación?",
    "Es manual, la revisa una persona desde el Discord. Normalmente minutos; si el comprobante no coincide con el monto puede demorar más.",
  ],
  [
    "¿Dónde veo mi clave?",
    "En Mi cuenta, en el historial de licencias, con botón para mostrar y copiar. También aparece en el panel del spoofer cuando iniciás sesión.",
  ],
  [
    "¿Qué es el HWID?",
    "Es la huella del equipo. La clave se ata a un solo equipo en la primera activación. En otro devuelve error de HWID y no arranca.",
  ],
  [
    "Cambié de PC, ¿pierdo la licencia?",
    "No. Abrí un ticket desde la cuenta y pedí la liberación del asiento. Se borra el HWID y se vuelve a atar al equipo nuevo en la próxima activación.",
  ],
  [
    "¿Puedo usar la misma clave en dos equipos?",
    "No. Una clave, un asiento. Si necesitás más de uno, va una licencia por equipo.",
  ],
  [
    "¿Funciona con cualquier anticheat?",
    "El spoofer cambia las superficies que el anticheat consulta, pero no hay garantía universal: depende del juego, del anticheat y de cómo lo consulten. Si algo no toma, abrí ticket y se revisa.",
  ],
  [
    "¿Por qué no pide modo de prueba de Windows?",
    "Porque no lo usa. El driver se mapea sin activar testsigning, así el sistema no queda en test mode ni aparece la marca de agua.",
  ],
  [
    "¿La prueba gratuita cuánto dura?",
    "5 horas, una vez por cuenta. Alcanza para probar el flujo completo en tu equipo.",
  ],
  [
    "¿Qué pasa si dejo de pagar?",
    "La licencia vence en la fecha firmada dentro de la clave. El spoofer deja de abrir hasta que renueves.",
  ],
];

export default function FaqPage() {
  return (
    <PageShell
      kicker="ayuda"
      title="Preguntas frecuentes."
      intro="Lo que se pregunta todo el mundo antes de comprar."
    >
      {FAQ.map(([question, answer]) => (
        <Card key={question} title={question}>
          <p>{answer}</p>
        </Card>
      ))}
    </PageShell>
  );
}
