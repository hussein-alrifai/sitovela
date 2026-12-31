import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
export const metadata:Metadata={title:"Pagina non trovata / Page not found | SitoConTe",robots:{index:false,follow:false}};
/** No supported locale in this URL. A neutral bilingual fallback is intentional. */
export default function GlobalNotFound(){
 return <html lang="it"><body><main className="shell error-page"><div className="error-number">404</div><h1>Pagina non trovata. <span lang="en">Page not found.</span></h1><p>L’indirizzo non corrisponde a una pagina disponibile. <span lang="en">This address does not match an available page.</span></p><div className="actions"><Link className="button button-primary button-lg" href="/it" lang="it" hrefLang="it">Italiano</Link><Link className="button button-secondary button-lg" href="/en" lang="en" hrefLang="en">English</Link></div></main></body></html>;
}
