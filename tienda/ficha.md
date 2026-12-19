# Ficha de Akashia para Play Store

Para copiar y pegar en Google Play Console. Google cambia a veces los nombres
de las preguntas: si alguna no coincide, mándame una captura.

## 1. Datos básicos

| Campo | Valor |
|---|---|
| Nombre de la app | `Akashia: deja tu huella` |
| Idioma predeterminado | Español (Latinoamérica) |
| App o juego | App |
| Gratis o de pago | Gratis |
| Categoría | Social |
| Correo de contacto (público) | `contacto@akashia.app` |
| Sitio web | `https://akashia.app` |
| Política de privacidad | `https://akashia.app/privacidad` |
| Identificador del paquete | `app.akashia` (no se puede cambiar) |

## 2. Textos en español

**Descripción breve** (máximo 80 caracteres)

```
Cápsulas para el futuro y recuerdos para quienes amas.
```

**Descripción completa**

```
Akashia es un lugar íntimo para dejar tu huella en las personas que quieres.

CÁPSULAS PARA EL MOMENTO JUSTO
Escribe un mensaje, graba un audio o un video y elige a quién le llega.
• En una fecha: un cumpleaños, un grado, una boda, un aniversario.
• Cuando tú faltes: las personas de confianza que elijas como guardianes lo confirman y, tras un periodo de espera, se entrega.
Llegan por correo, así que quien las recibe no necesita tener la app.

TU PÁGINA DE RECUERDOS
Familia y amigos pueden dejarte mensajes y fotos, hoy o después. Tú decides qué se queda.

HUELLITAS
Una página para tu mascota, en vida o en su memoria.

CHAT
Escríbele a quien quieras, con texto y fotos. Si aún no se siguen, tu mensaje llega como solicitud y la otra persona decide si la acepta.

HISTORIAS Y FECHAS ESPECIALES
Comparte fotos y videos cortos con quienes te siguen, durante 24 horas. Guarda los cumpleaños y aniversarios para no olvidarlos.

TÚ DECIDES
Apruebas quién te sigue. Puedes reportar contenido, bloquear personas y eliminar tu cuenta cuando quieras.

Akashia es gratuita y está disponible en español e inglés. Es para mayores de 18 años. No reemplaza un testamento ni tiene efectos legales.
```

## 3. Textos en inglés

En Play Console: *Agregar traducciones* → Inglés (Estados Unidos).

**Nombre**: `Akashia: leave your mark`

**Descripción breve**

```
Time capsules and keepsakes for the people you love.
```

**Descripción completa**

```
Akashia is a quiet place to leave your mark on the people you love.

CAPSULES FOR THE RIGHT MOMENT
Write a message, record audio or video, and choose who receives it.
• On a date: a birthday, a graduation, a wedding, an anniversary.
• When you are gone: the trusted people you name as guardians confirm it and, after a waiting period, it is delivered.
Capsules arrive by email, so recipients don’t need the app.

YOUR MEMORY PAGE
Family and friends can leave you messages and photos, today or later. You decide what stays.

PAW PRINTS
A page for your pet, in life or in their memory.

CHAT
Message anyone, with text and photos. If you don’t follow each other yet, your message arrives as a request and the other person decides whether to accept it.

STORIES AND SPECIAL DATES
Share photos and short videos with your followers for 24 hours. Keep birthdays and anniversaries so you never forget them.

YOU ARE IN CONTROL
You approve who follows you. You can report content, block people and delete your account at any time.

Akashia is free and available in Spanish and English. For adults 18 and over. It does not replace a will and has no legal effect.
```

## 4. Imágenes

| Qué pide | Archivo de esta carpeta |
|---|---|
| Ícono (512×512) | `icono-512.png` |
| Gráfico de funciones (1024×500) | `imagen-destacada.png` |
| Capturas de teléfono | `capturas/` (8 imágenes, en orden; Google permite de 2 a 8) |

Las capturas usan personas inventadas.

## 5. Contenido de la app

### Acceso a la app
Elige que **algunas funciones requieren iniciar sesión**. Antes, crea tú una
cuenta para quien revise: en `akashia.app/signup`, con un correo que no uses y
una contraseña nueva, y completa sus datos. Pega el correo y la contraseña en
Play Console (no me los mandes) con estas instrucciones:

```
Sign in with email and password (not with Google). Open https://akashia.app/en/login if the app shows Spanish. Report and block buttons appear on every post, comment, story, chat message, profile and pet page. Blocked users and account deletion are in Profile (your photo, bottom bar).
```

### Anuncios
**No** contiene anuncios. (Si algún día pones publicidad hay que cambiarlo,
actualizar la política de privacidad y pasar a Vercel Pro.)

### Público objetivo
Solo **18 años en adelante**. No está dirigida a niños.

### Clasificación de contenido
Categoría del cuestionario: **redes sociales o comunicación**.

| Pregunta | Respuesta |
|---|---|
| ¿Los usuarios pueden interactuar o intercambiar contenido? | Sí |
| ¿Comparte la ubicación física actual del usuario con otros? | No |
| ¿Permite comprar artículos digitales? | No |
| ¿Se puede bloquear usuarios y reportar contenido? | Sí |
| ¿El contenido se modera? | Sí, a partir de reportes |
| Violencia, sexo, drogas, apuestas o lenguaje fuerte propios de la app | No |

### Estándares de seguridad infantil
- Normas publicadas: `https://akashia.app/seguridad-infantil`
- Mecanismo dentro de la app para reportar: **Sí**
- Persona de contacto: Anderson Angarita Parra, `contacto@akashia.app`
- Cumples las leyes de seguridad infantil y reportas a las autoridades: **Sí**

### Eliminación de datos
- La app permite crear cuenta: **Sí** (correo y contraseña, y Google)
- Dirección para pedir la eliminación: `https://akashia.app/eliminar-cuenta`
- ¿Se puede borrar parte de los datos sin borrar la cuenta?: **Sí**, misma dirección

### Otras declaraciones
App de noticias: no. Gubernamental: no. Funciones financieras: no. Salud: no.

## 6. Seguridad de los datos

Preguntas generales:

| Pregunta | Respuesta |
|---|---|
| ¿Recopila datos? | Sí |
| ¿Comparte datos con terceros? | No (Vercel, Neon, Resend y Google actúan como proveedores del servicio) |
| ¿Se cifran en tránsito? | Sí |
| ¿Se puede pedir que se eliminen? | Sí |

Datos que se recopilan (marca *recopilados*, no *compartidos*):

| Tipo en Google | Qué es en Akashia | ¿Obligatorio? | Para qué |
|---|---|---|---|
| Nombre | Nombre y apellido | Sí | Funciones, cuenta |
| Correo electrónico | Cuenta; guardianes y destinatarios | Sí | Funciones, cuenta, comunicaciones |
| IDs de usuario | Identificador de la cuenta y de Google | Sí | Funciones, cuenta |
| Número de teléfono | Solo para temas de la cuenta | Sí | Cuenta |
| Dirección | Ciudad | Sí | Cuenta, funciones |
| Otra información personal | Fecha de nacimiento (solo comprobar edad, **no se guarda**: marca procesamiento efímero), cumpleaños opcional, frase y texto del perfil | Sí la edad; lo demás no | Cuenta, seguridad |
| Fotos | Perfil, portada, publicaciones, historias, mascotas, chat | No | Funciones |
| Videos | Historias y cápsulas | No | Funciones |
| Grabaciones de voz o sonido | Cápsulas de audio | No | Funciones |
| Otros mensajes en la app | Cápsulas, mensajes en páginas y chat | No | Funciones |
| Otro contenido generado por el usuario | Publicaciones, comentarios, historias, reportes | No | Funciones, seguridad |
| Interacciones en la app | Seguimientos, reacciones, historias vistas, último ingreso | Sí | Funciones |
| IDs de dispositivo u otros | Dirección para enviar avisos al celular, solo si se activan | No | Funciones, comunicaciones |

No marques: ubicación, datos financieros, salud, contactos del teléfono,
archivos, calendario, historial web ni diagnósticos.
