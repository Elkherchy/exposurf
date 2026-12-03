import { BottomNav, MobileHeader, TopNav } from "@/components/AppNav";
import { SiteFooter } from "@/components/SiteFooter";

/** Site public : navigation, pied de page, onglets mobiles. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <TopNav />
      <MobileHeader />
      {children}
      <SiteFooter />
      <BottomNav />
    </>
  );
}
