import { AccountNav } from "@/features/account/components/account-nav";
import { Container } from "@/shared/ui/primitives";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <Container className="grid gap-10 py-10 lg:grid-cols-[13rem_1fr]">
      <AccountNav />
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
