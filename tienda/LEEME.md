# Publicar Akashia en Play Store: guía paso a paso

## Ya está hecho

- Reportar y bloquear dentro de la app, y la pantalla de moderación.
- Normas de seguridad infantil: `akashia.app/seguridad-infantil`
- Página para eliminar la cuenta: `akashia.app/eliminar-cuenta`
- Pantalla de "sin conexión".
- Proyecto Android compilado (identificador `app.akashia`; funciona desde
  Android 7 y apunta a Android 16).
- Textos, respuestas de los formularios (`ficha.md`) e imágenes.

## Parte A. Lo que puedes adelantar sin pagar

### A1. Firmar la app y crear tu llave

Abre PowerShell y ejecuta:

```powershell
& "$env:USERPROFILE\Documents\akashia\tienda\android\firmar-app.ps1"
```

Te pide inventar una contraseña (dos veces). No se ve al escribir.

**La llave es importante.** Queda en `Documentos\Akashia-android\llave`.
Guarda una copia de ese archivo y la contraseña en otro lugar (una memoria USB
o tu gestor de contraseñas). No la mandes por chat ni la subas a GitHub.

Al terminar, avísame. Yo agrego a `akashia.app` la huella pública de la llave
para que la app se abra a pantalla completa, sin barra de dirección.

### A2. Probarla en un celular Android

Después de que yo publique la huella:

1. Pasa al celular el archivo `Documentos\Akashia-android\salida\akashia-1.1.0.apk`
   (por cable o por tu Drive).
2. Ábrelo y acepta instalar de esa fuente.
3. Prueba entrar, publicar, subir una foto, grabar un video y abrirla sin internet.

Si ves una barra con la dirección arriba, avísame.

### A3. Conseguir a las 12 personas

Google pide **12 personas inscritas durante 14 días seguidos**. Consigue 15 o
20 por si alguien se sale. Cada una necesita un celular Android y su correo de
Gmail (el de la Play Store del celular). Mensaje para enviarles:

> Hola, voy a publicar mi app Akashia en la Play Store y necesito probadores.
> Solo tienes que mandarme tu correo de Gmail del celular Android, entrar a un
> enlace que te enviaré, instalar la app y dejarla instalada 14 días. Si la
> usas y me cuentas qué te parece, mucho mejor. ¿Me ayudas?

## Parte B. El día que pagues

### B1. Cuenta de desarrollador (25 USD, una sola vez)

1. Entra a <https://play.google.com/console/signup>.
2. Elige cuenta **personal**.
3. Nombre de desarrollador: `Akashia`. Correo público: `contacto@akashia.app`.
4. Paga y verifica tu identidad (documento y teléfono). Puede tardar unos días.
5. Instala la app **Play Console** en un Android y verifica el dispositivo si
   te lo pide.

Antes de terminar, revisa qué datos tuyos dice Google que serán públicos.

### B2. Crear la app

*Crear app* → nombre y demás datos de la sección 1 de `ficha.md`. Acepta las
declaraciones después de leerlas.

### B3. Formularios

En *Contenido de la app*, responde con las secciones 5 y 6 de `ficha.md`.

### B4. Ficha de la tienda

Textos e imágenes de las secciones 2, 3 y 4.

### B5. Prueba cerrada

1. *Pruebas* → *Prueba cerrada* → crea una versión.
2. Sube `Documentos\Akashia-android\salida\akashia-1.1.0.aab`.
3. Acepta **Firma de apps de Play** (Google guarda la llave final; la tuya
   sirve para subir versiones).
4. Agrega la lista de correos de tus probadores y los países.
5. Envía a revisión y, cuando la aprueben, comparte el enlace de participación.

### B6. Muy importante: la segunda huella

En *Integridad de la app* → *Firma de apps*, copia el **certificado de firma de
apps, huella SHA-256**, y mándamelo (no es secreto). Lo agrego a `akashia.app`.
Sin esto, la app instalada desde Play mostrará la barra de dirección.

### B7. Pedir la publicación

Cumplidos los 14 días con 12 o más inscritos, usa *Solicitar acceso a
producción*. Preguntan cómo fue la prueba: anota lo que te digan los
probadores. Después se crea la versión de producción con el mismo archivo.

## Después de publicar

- **Revisa los reportes cada día** en *Perfil → Revisar reportes*. También
  llega un correo a `contacto@akashia.app`. Lo que afecte a menores, de
  inmediato y con reporte a las autoridades.
- Los cambios de la página aparecen solos en la app. Solo hay que subir una
  versión nueva si cambia el ícono o el nombre, o cuando Google exija una
  versión más nueva de Android (suele ser cada agosto).
- Si pones publicidad: decláralo, actualiza la privacidad y pasa a Vercel Pro.

## Versión nueva (para más adelante)

En `tienda/android/generar.mjs` sube `VERSION_CODE` y `VERSION_NAME`, y luego,
desde la carpeta del proyecto:

```powershell
node tienda/android/generar.mjs
```

```powershell
& "$env:USERPROFILE\Documents\akashia\tienda\android\compilar.ps1"
```

```powershell
& "$env:USERPROFILE\Documents\akashia\tienda\android\firmar-app.ps1"
```
