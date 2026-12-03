import { LEGAL } from "@/lib/legal";

export default function ChildSafetyEs() {
  return (
    <>
      <p>
        Estas son las normas de <strong>Akashia</strong> (akashia.app), operada
        por {LEGAL.owner}, contra el abuso y la explotación sexual de niñas,
        niños y adolescentes.
      </p>

      <h2>1. Tolerancia cero</h2>
      <p>En Akashia está prohibido:</p>
      <ul>
        <li>
          Cualquier material de abuso o explotación sexual de menores, real,
          dibujado o generado por computador o inteligencia artificial.
        </li>
        <li>
          Contactar, seducir o manipular a un menor con fines sexuales
          (<em>grooming</em>).
        </li>
        <li>
          Amenazar o chantajear con imágenes íntimas (<em>sextorsión</em>).
        </li>
        <li>
          Ofrecer, pedir, enlazar o promover cualquiera de esas conductas, o la
          trata de menores.
        </li>
        <li>
          Presentar a menores de forma sexual, también en fotos de recuerdo o
          mensajes.
        </li>
      </ul>

      <h2>2. Solo para mayores de edad</h2>
      <p>
        Las cuentas son para personas de 18 años o más. Al registrarse se pide
        la fecha de nacimiento para comprobarlo. Si sabemos que una cuenta es de
        un menor, la cerramos.
      </p>

      <h2>3. Cómo reportar</h2>
      <ul>
        <li>
          <strong>Dentro de la app:</strong> toca “Reportar” en una publicación,
          comentario, historia, mensaje del chat, perfil o página de mascota y elige “Pone en
          riesgo a un menor”. Estos reportes se revisan antes que los demás.
        </li>
        <li>
          <strong>Por correo:</strong> escribe a{" "}
          <a href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</a>. No hace falta
          tener cuenta. No adjuntes ni reenvíes las imágenes: indica dónde están.
        </li>
        <li>
          <strong>A las autoridades en Colombia:</strong> línea 141 del ICBF,{" "}
          <a href="https://www.teprotejo.org">Te Protejo</a>, el{" "}
          <a href="https://caivirtual.policia.gov.co">CAI Virtual</a> de la
          Policía Nacional o, si hay peligro inmediato, la línea 123. En otros
          países, las autoridades locales.
        </li>
      </ul>

      <h2>4. Qué hacemos</h2>
      <ul>
        <li>Retiramos el contenido y suspendemos la cuenta responsable.</li>
        <li>
          Informamos a las autoridades competentes y les entregamos la
          información que la ley exija, que conservamos para ese fin.
        </li>
        <li>
          Cumplimos las leyes de protección de la niñez, entre ellas la Ley 679
          de 2001 y el Código de la Infancia y la Adolescencia (Ley 1098 de
          2006) de Colombia.
        </li>
      </ul>

      <h2>5. Persona de contacto</h2>
      <p>
        {LEGAL.owner}, responsable de la seguridad infantil en Akashia,{" "}
        {LEGAL.city}.{" "}
        <a href={`mailto:${LEGAL.contact}`}>{LEGAL.contact}</a>
      </p>
    </>
  );
}
