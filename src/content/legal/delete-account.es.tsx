import { Link } from "@/i18n/navigation";
import { LEGAL } from "@/lib/legal";

export default function DeleteAccountEs() {
  return (
    <>
      <p>
        Puedes borrar tu cuenta de <strong>Akashia</strong> y sus datos cuando
        quieras, sin costo. No necesitas instalar la aplicación.
      </p>

      <h2>Opción 1: tú mismo, al instante</h2>
      <ol className="list-decimal pl-5">
        <li>
          Entra en <Link href="/login">akashia.app</Link> con tu cuenta.
        </li>
        <li>
          Abre <Link href="/dashboard/profile">tu perfil</Link> (tu foto, arriba
          a la derecha).
        </li>
        <li>Al final de la página, abre “Eliminar mi cuenta”.</li>
        <li>Escribe la palabra que se pide y confirma.</li>
      </ol>

      <h2>Opción 2: pídelo por correo</h2>
      <p>
        Si no puedes entrar, escribe a{" "}
        <a
          href={`mailto:${LEGAL.contact}?subject=${encodeURIComponent("Eliminar mi cuenta")}`}
        >
          {LEGAL.contact}
        </a>{" "}
        desde el correo de tu cuenta, con el asunto “Eliminar mi cuenta”. La
        borramos en máximo 15 días hábiles y te confirmamos.
      </p>

      <h2>Qué se borra</h2>
      <ul>
        <li>
          Tus datos de cuenta y perfil, fotos de perfil y portada.
        </li>
        <li>
          Tus cápsulas que no se hayan entregado, tus guardianes, historias,
          páginas de mascotas, fechas especiales, reacciones, comentarios,
          seguimientos y avisos.
        </li>
        <li>Tu página personal y los mensajes que había en ella.</li>
        <li>Tus conversaciones del chat, también para la otra persona.</li>
      </ul>

      <h2>Qué se conserva</h2>
      <ul>
        <li>
          Las cápsulas ya entregadas: siguen en poder de quien las recibió.
        </li>
        <li>
          Los mensajes que dejaste en páginas de otras personas, que quedan sin
          vínculo con tu cuenta. Si quieres que también se borren, pídelo por
          correo.
        </li>
        <li>
          El nombre y correo que otras personas hayan guardado para designarte
          guardián o destinatario de sus cápsulas.
        </li>
        <li>
          Los reportes de seguridad en los que apareces, sin vínculo con tu
          cuenta, hasta un año después de atenderlos, o más si la ley lo exige.
        </li>
        <li>
          Las copias de seguridad, que se eliminan solas en unos tres meses.
        </li>
      </ul>

      <h2>Borrar solo una parte</h2>
      <p>
        Sin cerrar la cuenta puedes borrar tus cápsulas, historias,
        publicaciones, comentarios, mascotas y fechas desde la propia app, o
        pedirlo por correo.
      </p>
    </>
  );
}
