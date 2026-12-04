import type { Metadata } from "next";
import { TopNav } from "@/components/AppNav";
import { ChallengeWebView } from "@/components/VestiaireWebView";

export const metadata: Metadata = { title: "Casse-site", description: "Le défi Casse-site intégré à Écume." };
export default function ChallengePage() {
  return <div className="public-site-shell vestiaire-page"><TopNav /><ChallengeWebView challenge="casse-site" /></div>;
}
