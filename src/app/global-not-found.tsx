import Link from "next/link";
import "./globals.css";
export default function GlobalNotFound() {
  return <html lang="it"><body><main className="shell section"><h1>Pagina non trovata / Page not found</h1><p><Link className="button primary" href="/it">Italiano</Link> <Link className="button secondary" href="/en">English</Link></p></main></body></html>;
}
