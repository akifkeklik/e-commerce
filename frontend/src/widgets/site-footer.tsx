import Link from "next/link";
import { site } from "@/shared/config/site";
import { Container } from "@/shared/ui/primitives";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t">
      <Container className="grid gap-10 py-12 text-sm sm:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-sm">
          <p className="font-display text-2xl">{site.name}</p>
          <p className="mt-3 text-muted">
            A portfolio project: a Next.js storefront on a Spring Boot API. Payments are simulated — no card is ever
            charged.
          </p>
        </div>
        <div>
          <p className="font-medium">Shop</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li>
              <Link href="/products" className="hover:text-foreground">
                All products
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-foreground">
                Cart
              </Link>
            </li>
            <li>
              <Link href="/account/orders" className="hover:text-foreground">
                Orders
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-medium">Project</p>
          <ul className="mt-3 space-y-2 text-muted">
            <li>
              <a href={site.repoUrl} className="hover:text-foreground" target="_blank" rel="noreferrer">
                Source on GitHub
              </a>
            </li>
            <li>
              <a href={site.apiDocsUrl} className="hover:text-foreground" target="_blank" rel="noreferrer">
                API docs (Swagger)
              </a>
            </li>
          </ul>
        </div>
      </Container>
      <Container className="border-t py-6 text-xs text-muted">
        Product photos from Unsplash. Demo data resets are not guaranteed — please be kind to it.
      </Container>
    </footer>
  );
}
