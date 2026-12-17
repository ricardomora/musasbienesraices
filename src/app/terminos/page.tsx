import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Términos de uso",
  description: "Condiciones para usar Musas, la plataforma de inmuebles en Venezuela.",
};

export const instant = false;

export default function TerminosPage() {
  return (
    <LegalPage
      title="Términos de uso"
      intro={
        <p>
          Estos términos regulan el uso de Musas (musasre.com), una plataforma
          para publicar y buscar inmuebles en Venezuela. Al crear una cuenta o
          usar el sitio aceptas estas condiciones. Si no estás de acuerdo, no
          uses Musas.
        </p>
      }
      sections={[
        {
          title: "Qué es Musas",
          body: (
            <p>
              Musas es un espacio donde propietarios, agentes inmobiliarios
              (Musas o Realtors) y compradores o inquilinos se encuentran. Musas
              no es parte de las compraventas ni de los alquileres: no cobra
              comisiones por las operaciones, no recibe depósitos y no garantiza
              que un inmueble se venda o alquile.
            </p>
          ),
        },
        {
          title: "Tu cuenta",
          body: (
            <>
              <p>
                Debes ser mayor de edad y dar datos reales. Eres responsable de
                lo que se haga con tu cuenta y de mantener seguro tu acceso. Si
                notas un uso indebido, escríbenos desde la sección de{" "}
                <Link href="/ayuda" className="text-neon hover:underline">Ayuda</Link>.
              </p>
              <p>
                Podemos suspender o cerrar cuentas que incumplan estos términos,
                publiquen información falsa o se usen para fraudes.
              </p>
            </>
          ),
        },
        {
          title: "Publicaciones",
          body: (
            <>
              <p>
                Quien publica un inmueble declara que tiene derecho a ofrecerlo
                (es el propietario o tiene su autorización) y que el precio, las
                fotos, la ubicación y las características son reales y están
                vigentes. Debes retirar o marcar la ficha cuando el inmueble ya
                no esté disponible.
              </p>
              <p>
                No está permitido publicar inmuebles inexistentes, duplicados,
                con fotos ajenas sin permiso, contenido ofensivo o datos de
                terceros sin su consentimiento.
              </p>
              <p>
                Al subir fotos y textos nos das permiso para mostrarlos en Musas
                y para compartirlos al difundir tu ficha (por ejemplo, en vistas
                previas de WhatsApp o redes sociales). Sigues siendo el dueño de
                tu contenido.
              </p>
            </>
          ),
        },
        {
          title: "Revisado por Musas y agentes verificados",
          body: (
            <p>
              La marca «Revisado por Musas» indica que el equipo revisó la
              ficha; no es una tasación, un estudio legal ni una garantía sobre
              el inmueble. La verificación de agentes confirma datos básicos de
              identidad y actividad, no la calidad de su servicio. Antes de
              pagar o firmar, revisa documentos, visita el inmueble y, si hace
              falta, consulta a un abogado.
            </p>
          ),
        },
        {
          title: "Planes y servicios pagos",
          body: (
            <p>
              Algunos planes para agentes y los servicios Preferencial tienen
              costo. El precio y lo que incluye cada uno se muestran antes de
              solicitarlos. Los pagos se hacen fuera de la app (por ejemplo,
              Pago Móvil) y Musas activa el servicio al confirmarlos. Salvo que
              se indique otra cosa, los pagos de servicios ya prestados no son
              reembolsables.
            </p>
          ),
        },
        {
          title: "Trato entre usuarios",
          body: (
            <p>
              Las conversaciones, visitas, negociaciones y pagos entre
              compradores, inquilinos, propietarios y agentes son
              responsabilidad de ellos. Nunca envíes dinero sin haber visto el
              inmueble y verificado a la contraparte. Si algo no cuadra, usa el
              botón de reporte en la ficha.
            </p>
          ),
        },
        {
          title: "Responsabilidad",
          body: (
            <p>
              Musas se ofrece «tal cual». Hacemos lo razonable para que funcione
              bien, pero no garantizamos que esté libre de errores o
              interrupciones. En la medida que lo permita la ley, Musas no
              responde por pérdidas derivadas de operaciones entre usuarios ni
              por información publicada por terceros.
            </p>
          ),
        },
        {
          title: "Cambios y ley aplicable",
          body: (
            <p>
              Podemos actualizar estos términos; publicaremos la fecha del
              cambio en esta página y, si es importante, te avisaremos en la
              app. Estos términos se rigen por las leyes de la República
              Bolivariana de Venezuela.
            </p>
          ),
        },
      ]}
    />
  );
}
