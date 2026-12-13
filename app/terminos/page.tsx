import type { Metadata } from "next";
import { PageShell, Card } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Condiciones de uso y de venta de las licencias de YaguaSpoof.",
};

export default function TerminosPage() {
  return (
    <PageShell
      kicker="legal"
      title="Términos y condiciones."
      intro="Al crear una cuenta o comprar una licencia aceptás estas condiciones. Última actualización: diciembre de 2026."
    >
      <Card title="1. Qué se vende">
        <p>
          YaguaSpoof es un software de rotación de identidad de hardware para equipos con Windows. Se
          vende una licencia de uso personal, limitada, no exclusiva y no transferible, por el plazo que
          indica cada plan.
        </p>
        <p>
          La licencia no transfiere la propiedad del software. El código, el driver y los binarios siguen
          siendo del titular del producto.
        </p>
      </Card>

      <Card title="2. Cuenta y asiento">
        <p>
          Cada licencia se ata a un equipo (HWID) en la primera activación. El uso en un segundo equipo
          requiere liberar el asiento desde un ticket o comprar otra licencia.
        </p>
        <p>
          La cuenta es personal. Compartir credenciales o revender claves puede terminar en la baja de la
          licencia sin reembolso.
        </p>
      </Card>

      <Card title="3. Pago y entrega">
        <p>
          El pago es por transferencia bancaria. El pedido queda reservado con un código y un monto
          exacto; el comprobante se envía por ticket y lo revisa una persona.
        </p>
        <p>
          La clave se emite cuando el pago se acredita y queda disponible en la cuenta. El plazo de
          revisión es manual y puede variar según el horario.
        </p>
      </Card>

      <Card title="4. Uso aceptable">
        <p>
          Está prohibido redistribuir, revender, publicar o sublicenciar las claves o los binarios;
          descompilar el software más allá de lo que permita la ley; y usar el producto para dañar
          sistemas de terceros.
        </p>
        <p>
          El software modifica identificadores del equipo. Es responsabilidad del usuario entender qué
          hace antes de aplicarlo y contar con los respaldos que considere necesarios.
        </p>
      </Card>

      <Card title="5. Garantías y límites">
        <p>
          Se garantiza que la licencia funciona en el equipo donde se activó durante el plazo pagado. No
          se garantiza compatibilidad con un anticheat, juego o versión específica: esos sistemas cambian
          sin aviso.
        </p>
        <p>
          En la medida permitida por la ley, la responsabilidad total se limita al monto pagado por la
          licencia en curso.
        </p>
      </Card>

      <Card title="6. Baja del servicio">
        <p>
          Una licencia puede darse de baja si se detecta fraude, contracargo, reventa de claves o uso que
          rompa estas condiciones. En ese caso el acceso se corta de inmediato y no corresponde reembolso.
        </p>
      </Card>

      <Card title="7. Ley aplicable">
        <p>
          Estas condiciones se rigen por las leyes de la República Argentina, en particular la Ley 24.240
          de Defensa del Consumidor en lo que resulte aplicable. Los datos del vendedor se informan en el
          pedido y en el comprobante de pago.
        </p>
        <p>
          Cualquier consulta o reclamo se canaliza por el sistema de tickets de la cuenta o por el Discord
          oficial.
        </p>
      </Card>
    </PageShell>
  );
}
