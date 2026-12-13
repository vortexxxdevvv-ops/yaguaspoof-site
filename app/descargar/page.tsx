import type { Metadata } from "next";
import { PageShell, Card, Steps } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Descargar YaguaSpoof",
  description: "Descarga el spoofer, iniciá sesión con tu cuenta y activá la clave en tu equipo.",
};

export default function DescargarPage() {
  return (
    <PageShell
      kicker="descarga"
      title="Bajá el spoofer y activalo."
      intro="El ejecutable trae el panel, el driver y el filtro adentro. No hay instalador ni archivos sueltos: un .exe, una cuenta, una clave."
    >
      <Card title="Windows 10 u 11 · 64 bits">
        <p>
          Necesita WebView2, que viene con Windows 11 y con las actualizaciones recientes de Windows 10.
          Si el panel abre en blanco, instalá el runtime desde Microsoft.
        </p>
        <a
          href="/YaguaSpoof.exe"
          download
          className="mt-2 inline-flex w-fit items-center gap-2 rounded-xl border border-mint/35 bg-mint/[0.1] px-4 py-2.5 text-[12px] font-medium text-mint transition hover:border-mint/60 hover:bg-mint/[0.18]"
        >
          Descargar YaguaSpoof.exe
        </a>
      </Card>

      <Card title="Cómo se activa">
        <Steps
          items={[
            ["Creá la cuenta en la web", "Registrate con tu Gmail y elegí el plan. Ahí se emite la licencia."],
            ["Abrí el ejecutable", "Pide permisos de administrador una vez. Es normal: carga un driver de kernel."],
            ["Iniciá sesión", "Mismo correo y contraseña de la web. La cuenta se crea solo en yagua.store."],
            ["Pegá la clave y activá", "La clave queda atada al HWID de ese equipo. En otro equipo no arranca."],
          ]}
        />
      </Card>

      <Card title="Antes de abrirlo">
        <p>
          Windows Defender puede marcar el archivo: es un ejecutable sin firma comercial que escribe en el
          kernel. Agregá la carpeta a las exclusiones si te lo bloquea.
        </p>
        <p>
          No hace falta modo de prueba de Windows ni desactivar la integridad de controladores. El driver
          entra por un mapper en cada sesión, sin dejar el sistema en test mode.
        </p>
        <p>
          Cerrá el juego antes de aplicar. Al revertir, el equipo vuelve a su identidad original.
        </p>
      </Card>
    </PageShell>
  );
}
