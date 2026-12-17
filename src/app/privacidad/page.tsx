import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Qué datos recoge Musas, para qué los usa y cómo puedes controlarlos.",
};

export const instant = false;

export default function PrivacidadPage() {
  return (
    <LegalPage
      title="Política de privacidad"
      intro={
        <p>
          Aquí explicamos qué datos personales recoge Musas (musasre.com), para
          qué los usamos y qué puedes hacer con ellos. Solo pedimos lo necesario
          para que la plataforma funcione.
        </p>
      }
      sections={[
        {
          title: "Datos que recogemos",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong className="text-foreground">Cuenta:</strong> nombre,
                correo y foto de perfil. Si entras con Google, recibimos esos
                mismos datos de tu cuenta de Google; nunca tu contraseña.
              </li>
              <li>
                <strong className="text-foreground">Perfil público</strong>{" "}
                (si eres agente): usuario, biografía, foto, zonas y los enlaces o
                números de contacto que decidas mostrar.
              </li>
              <li>
                <strong className="text-foreground">Publicaciones:</strong>{" "}
                fotos, descripción, precio y ubicación aproximada del inmueble.
              </li>
              <li>
                <strong className="text-foreground">Actividad:</strong>{" "}
                favoritos, preguntas y respuestas, reportes y solicitudes de
                planes o servicios Preferencial.
              </li>
              <li>
                <strong className="text-foreground">Datos técnicos:</strong>{" "}
                cookies necesarias para mantener tu sesión abierta y registros
                básicos de seguridad.
              </li>
            </ul>
          ),
        },
        {
          title: "Para qué los usamos",
          body: (
            <ul className="list-disc space-y-1 pl-5">
              <li>Crear y proteger tu cuenta.</li>
              <li>Mostrar tus publicaciones y tu perfil a los visitantes.</li>
              <li>Avisarte de preguntas, cambios de precio y notificaciones de la app.</li>
              <li>Revisar fichas, prevenir fraudes y atender reportes.</li>
              <li>Gestionar planes y servicios que solicites.</li>
            </ul>
          ),
        },
        {
          title: "Qué es público",
          body: (
            <p>
              Las fichas publicadas y los perfiles de agentes son públicos y
              pueden aparecer en buscadores o al compartirse en redes. Tu correo
              no se muestra. En el mapa usamos una ubicación aproximada por
              sector, no la dirección exacta.
            </p>
          ),
        },
        {
          title: "Con quién los compartimos",
          body: (
            <>
              <p>
                No vendemos tus datos. Usamos proveedores que los procesan en
                nuestro nombre, principalmente fuera de Venezuela:
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Clerk, para el inicio de sesión.</li>
                <li>Convex, como base de datos.</li>
                <li>UploadThing, para guardar las fotos.</li>
                <li>Vercel, para alojar el sitio.</li>
                <li>Google, si eliges entrar con tu cuenta de Google.</li>
              </ul>
              <p>
                También podemos entregar datos si una autoridad competente lo
                exige conforme a la ley.
              </p>
            </>
          ),
        },
        {
          title: "Cuánto tiempo los guardamos",
          body: (
            <p>
              Mientras tu cuenta esté activa. Si la cierras, borramos o
              anonimizamos tus datos en un plazo razonable, salvo lo que
              debamos conservar por obligaciones legales o para resolver
              reportes de fraude.
            </p>
          ),
        },
        {
          title: "Tus derechos",
          body: (
            <p>
              Puedes ver y editar tus datos desde tu panel, retirar tus
              publicaciones cuando quieras y pedirnos una copia de tus datos o
              el cierre de tu cuenta escribiéndonos desde{" "}
              <Link href="/ayuda" className="text-neon hover:underline">Ayuda</Link>.
              Respondemos en un plazo razonable.
            </p>
          ),
        },
        {
          title: "Seguridad y cambios",
          body: (
            <p>
              Usamos conexiones cifradas y proveedores con buenas prácticas de
              seguridad, aunque ningún sistema es infalible. Si cambiamos esta
              política, actualizaremos la fecha de arriba y te avisaremos en la
              app cuando el cambio sea importante.
            </p>
          ),
        },
      ]}
    />
  );
}
