import { BottomNav, MobileHeader, TopNav } from "@/components/AppNav";
import { SiteFooter } from "@/components/SiteFooter";
import { Audience } from "@/components/Audience";
import { Suspense } from "react";

/** Site public : navigation, pied de page, onglets mobiles. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <TopNav />
      <MobileHeader />
      {children}
      <SiteFooter />
      <BottomNav />
      <Suspense fallback={null}>
        <Audience />
      </Suspense>
    </>
  );
}
