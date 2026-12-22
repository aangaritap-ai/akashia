import { Link } from "@/i18n/navigation";
import { LEGAL } from "@/lib/legal";

export default function PrivacyEs() {
  return (
    <>
      <p>
        Esta política explica qué datos personales trata Akashia
        (akashia.app), para qué y qué puedes hacer con ellos, conforme a la Ley
        1581 de 2012 y sus normas reglamentarias en Colombia.
      </p>

      <h2>1. Responsable</h2>
      <p>
        {LEGAL.owner}, {LEGAL.city}. Contacto para todo lo relacionado con tus
        datos: {LEGAL.contact}.
      </p>

      <h2>2. Qué datos tratamos</h2>
      <ul>
        <li>
          <strong>Tu cuenta:</strong> nombre, apellido, teléfono, ciudad y
          correo (obligatorios); foto de perfil si la subes, idioma preferido,
          fecha de registro y de último ingreso. La contraseña se guarda cifrada
          de forma irreversible. Si los completas, también la foto de portada,
          el texto sobre ti, tu frase y el día y mes de tu cumpleaños (no
          guardamos el año). El teléfono lo usamos solo para contactarte por
          temas de tu cuenta, su seguridad y las entregas: no se muestra a otros
          usuarios ni se usa para publicidad.
        </li>
        <li>
          <strong>Lo que creas:</strong> cápsulas (texto, audio o video),
          mensajes y fotos en páginas memoriales, historias, fechas especiales,
          reacciones, comentarios, los mensajes y fotos del chat y las
          publicaciones que ocultas con «No me interesa».
        </li>
        <li>
          <strong>Edad:</strong> al crear la cuenta pedimos tu fecha de
          nacimiento solo para comprobar que eres mayor de 18 años. No la
          guardamos: guardamos cuándo se comprobó.
        </li>
        <li>
          <strong>Cámara y micrófono:</strong> si grabas un video desde Akashia,
          tu navegador te pide permiso. Solo se usan mientras la cámara está
          abierta y nada se sube hasta que publiques o guardes.
        </li>
        <li>
          <strong>Datos de otras personas que tú registras:</strong> nombre,
          correo e idioma elegido para escribirles de guardianes y
          destinatarios, y los nombres y fechas de tus fechas especiales. Al registrarlos confirmas que puedes hacerlo.
        </li>
        <li>
          <strong>Relaciones y avisos:</strong> a quién sigues, quién te sigue,
          qué historias has visto, cuáles marcas con “me gusta” y tus notificaciones.
        </li>
        <li>
          <strong>Seguridad:</strong> a quién bloqueas, los reportes que envías
          (con el motivo, tu comentario y una copia de lo reportado), qué cuenta
          escribió cada mensaje dejado con sesión y si una cuenta está
          suspendida.
        </li>
        <li>
          <strong>Avisos en tu celular:</strong> si los activas, guardamos la
          dirección y las claves que entrega tu navegador para enviártelos.
          Pasan por el servicio de avisos de Google, Apple, Mozilla o Microsoft,
          según tu aparato. Puedes desactivarlos cuando quieras.
        </li>
        <li>
          <strong>Datos técnicos:</strong> nuestros proveedores registran datos
          como la dirección IP y el navegador para operar y proteger el
          servicio. Para frenar abusos guardamos por poco tiempo un código
          derivado de la IP.
        </li>
      </ul>

      <h2>3. Si entras con Google</h2>
      <p>
        Recibimos de Google tu nombre, tu correo verificado y un identificador
        de tu cuenta. Los usamos únicamente para crear tu cuenta de Akashia y
        permitirte ingresar. No accedemos a tus correos, contactos ni archivos,
        no vendemos esos datos y no los usamos para publicidad. El uso de la
        información recibida de las API de Google cumple la{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">
          Política de Datos de Usuario de los Servicios API de Google
        </a>
        , incluidos sus requisitos de uso limitado.
      </p>

      <h2>4. Para qué usamos los datos</h2>
      <ul>
        <li>Crear y proteger tu cuenta.</li>
        <li>
          Guardar tus contenidos y entregarlos a los destinatarios en la fecha
          que elijas o tras la confirmación de tus guardianes.
        </li>
        <li>
          Enviar correos y avisos propios del servicio: invitaciones,
          entregas, recuperación de contraseña y recordatorios.
        </li>
        <li>Mostrar tus publicaciones a quienes corresponda.</li>
        <li>Prevenir abusos y cumplir obligaciones legales.</li>
      </ul>
      <p>
        No mostramos publicidad, no usamos herramientas de analítica de
        terceros y no vendemos datos personales.
      </p>

      <h2>5. Quién puede ver tu contenido</h2>
      <ul>
        <li>
          <strong>Perfil:</strong> tu nombre, foto, portada, texto y frase los
          ve quien tenga cuenta en Akashia. Sin cuenta, quien abra el enlace de
          tu página solo ve tu nombre y tu foto. Tu ciudad solo se muestra si lo
          activas, y tu cumpleaños solo a tus seguidores aprobados si lo
          activas.
        </li>
        <li>
          <strong>Cápsulas:</strong> tú y, cuando se entreguen, sus
          destinatarios. Si eliges a alguien que te sigue, guardamos su nombre y
          correo en la cápsula para entregársela; tú no ves ese correo.
        </li>
        <li>
          <strong>Historias</strong> (fotos y videos): tú y los seguidores que
          apruebes, durante 24 horas. Luego se ocultan y se borran en la siguiente limpieza
          diaria. Una publicación pública se puede compartir en historias con el
          nombre de quien la escribió; si se borra, sale también de ellas.
        </li>
        <li>
          <strong>Nuevos en Akashia:</strong> quienes tienen cuenta pueden ver
          el nombre y la foto de las personas que se registraron en los últimos
          30 días.
        </li>
        <li>
          <strong>Personas en común:</strong> en las solicitudes y sugerencias
          para seguir, otras personas con cuenta pueden ver cuántos conocidos
          comparten contigo, y la foto de algunos de ellos.
        </li>
        <li>
          <strong>Páginas memoriales y feed:</strong> los ven quienes tienen
          cuenta, salvo los mensajes marcados como privados, que solo ve la
          persona dueña de la página.
        </li>
        <li>
          <strong>Huellitas (páginas de mascotas):</strong> siguen las mismas
          reglas de las páginas memoriales; sin cuenta solo se ve el nombre y la
          foto.
        </li>
        <li>
          <strong>Reacciones y comentarios:</strong> los comentarios, con tu
          nombre y foto, el número de reacciones y quién reaccionó (nombre y foto)
          los ve quien pueda ver la publicación. Desde esa lista puedes invitar a
          alguien a seguirte: recibe un aviso con tu nombre.
        </li>
        <li>
          <strong>Fechas especiales:</strong> solo tú.
        </li>
        <li>
          <strong>Chat:</strong> solo las dos personas de la conversación. Si
          reportas un mensaje, quien modera ve ese mensaje. No está cifrado de
          extremo a extremo. Al borrar un mensaje desaparece para ambas; al
          eliminar una cuenta se borran sus conversaciones.
        </li>
        <li>
          <strong>En línea:</strong> guardamos cuándo tienes la app abierta para
          mostrar un punto verde a quienes tienen una conversación aceptada
          contigo. Puedes ocultarlo en tu perfil.
        </li>
        <li>
          <strong>Bloqueos y reportes:</strong> solo tú ves a quién bloqueaste.
          Los reportes los ve quien modera Akashia; a la persona reportada no se
          le dice quién fue. Los compartimos con las autoridades si la ley lo
          exige.
        </li>
        <li>
          <strong>Fotos, audios y videos:</strong> se guardan con enlaces
          difíciles de adivinar. Quien tenga el enlace puede abrir el archivo.
        </li>
        <li>
          <strong>Administración:</strong> el responsable tiene acceso técnico a
          la base de datos para operar el servicio y solo lo usa cuando es
          necesario. El contenido no está cifrado de extremo a extremo.
        </li>
      </ul>

      <h2>6. Proveedores y transferencia internacional</h2>
      <p>
        Para funcionar usamos proveedores que tratan datos por encargo nuestro,
        principalmente en Estados Unidos: Vercel (alojamiento y archivos), Neon
        (base de datos), Resend (correos), Cloudflare (dominio) y Google (solo
        si entras con Google). Al usar Akashia autorizas esa transmisión y
        transferencia internacional.
      </p>

      <h2>7. Cuánto tiempo los conservamos</h2>
      <p>
        Mientras tu cuenta exista o sea necesario para cumplir las entregas que
        programaste y las obligaciones legales. Puedes eliminar tu cuenta y
        sus contenidos desde tu perfil; las cápsulas ya entregadas siguen en
        poder de quien las recibió. Las copias técnicas de los proveedores se
        eliminan según sus propios plazos. Hacemos además copias de seguridad
        propias que conservamos alrededor de tres meses. Los reportes ya
        atendidos se borran al año, salvo que la ley exija conservarlos. Cómo
        borrar tu cuenta está en{" "}
        <Link href="/eliminar-cuenta">Eliminar cuenta</Link>.
      </p>

      <h2>8. Cookies</h2>
      <p>
        Usamos solo las cookies necesarias para iniciar y mantener tu sesión de
        forma segura y para recordar el idioma que elegiste; y, si la fecha de
        nacimiento indica que no se cumple la edad, una que impide reintentar
        durante un día. Tu navegador también guarda localmente las sugerencias
        de personas que ocultas y si cierras la invitación a instalar la
        aplicación.
      </p>

      <h2>9. Tus derechos</h2>
      <p>
        Puedes conocer, actualizar y rectificar tus datos; pedir prueba de la
        autorización; saber cómo los usamos; revocar la autorización o pedir que
        se eliminen cuando sea procedente; y acceder a ellos gratuitamente.
        Escribe a {LEGAL.contact}. Las consultas se responden en máximo 10 días
        hábiles (prorrogables 5) y los reclamos en máximo 15 días hábiles
        (prorrogables 8). Si no quedas conforme, puedes acudir a la
        Superintendencia de Industria y Comercio.
      </p>

      <h2>10. Menores de edad</h2>
      <p>
        Las cuentas son para mayores de 18 años. Si publicas contenido en el que
        aparecen menores, confirmas que tienes autorización de quien los
        representa y que respetas sus derechos.
      </p>

      <h2>11. Cambios</h2>
      <p>
        Si cambiamos esta política publicaremos la nueva versión aquí y, si el
        cambio es importante, te avisaremos.
      </p>
    </>
  );
}
