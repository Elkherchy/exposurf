import type { Metadata } from "next";
import { TopNav } from "@/components/AppNav";
import { ChallengeWebView } from "@/components/VestiaireWebView";

export const metadata: Metadata = { title: "Info ou Intox", description: "Le défi Info ou Intox intégré à Écume." };
export default function ChallengePage() {
  return <div className="public-site-shell vestiaire-page"><TopNav /><ChallengeWebView challenge="info-ou-intox" /></div>;
}
