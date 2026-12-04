import type { Metadata } from "next";
import { TopNav } from "@/components/AppNav";
import { VestiaireWebView } from "@/components/VestiaireWebView";

export const metadata: Metadata = {
  title: "Vestiaire",
  description: "Préparez votre équipement avec Vestiaire, les fiches produit Caméléon du défi Decathlon Digital intégrées à Écume.",
};

/** Un seul espace défilant : le site Vestiaire, sous la navigation d’Écume. */
export default function VestiairePage() {
  return (
    <div className="public-site-shell vestiaire-page">
      <TopNav />
      <VestiaireWebView />
    </div>
  );
}
