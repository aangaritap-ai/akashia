import { heartPrintSvg } from "@/components/heartPrint";

// Corre antes de pintar: la animación sale una sola vez cada que se abre la
// aplicación, no en cada recarga.
const ONCE = `try{var k="akashia:intro";if(sessionStorage.getItem(k))document.documentElement.dataset.intro="seen";else sessionStorage.setItem(k,"1")}catch(e){}`;

/**
 * Al abrir la aplicación instalada, la huella del logo se dibuja y da un
 * latido. En el navegador no se muestra (ver .app-intro en globals.css).
 */
export default function AppIntro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ONCE }} />
      <div className="app-intro" aria-hidden="true">
        <div className="intro-heart">
          {heartPrintSvg({
            clipId: "intro",
            ridge: "var(--accent)",
            core: "var(--gold)",
            variant: "detail",
            draw: true,
            className: "h-40 w-40",
          })}
        </div>
        <span className="intro-name font-display text-4xl tracking-tight text-foreground">
          Akashia
        </span>
      </div>
    </>
  );
}
