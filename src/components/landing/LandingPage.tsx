"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Package,
  Truck,
  Wallet,
  ShieldCheck,
  Sparkles,
  Crown,
  Users,
  GraduationCap,
  Calendar,
  ChevronDown,
  MessageCircle,
  Mail,
  Menu,
  X,
  Zap,
  MapPin,
  Clock,
  Smartphone,
} from "lucide-react";

interface LandingPageProps {
  onOpenAuth: (initialTab: "login" | "signup") => void;
}

const FAQ_ITEMS = [
  {
    q: "Puis-je vraiment démarrer sur Lukao.SN sans acheter de stock ?",
    a: "Oui, à 100 %. Le stock est déjà disponible et géré par Lukao.SN à Dakar. Vous choisissez les produits gagnants dans le catalogue, vous utilisez nos photos HD, vidéos 9:16 et textes WhatsApp pour vendre, puis vous enregistrez simplement la commande de votre client.",
  },
  {
    q: "Comment fonctionnent les gains et retraits en FCFA ?",
    a: "Tous les montants sont calculés en entiers FCFA. Dès qu'une commande est livrée et encaissée, votre gain net est crédité dans votre espace Vendeur. Les retraits se font chaque semaine (avec option de versement urgent hebdomadaire pour les Vendeurs Pro et Pro+) via Wave, Orange Money ou Free Money.",
  },
  {
    q: "Quels sont les frais de livraison à Dakar et dans les régions ?",
    a: "La livraison est totalement gratuite (0 FCFA) partout à Dakar. Pour les régions du Sénégal (Thiès, Mbour, Saint-Louis, Touba, Kaolack, Ziguinchor, etc.), le tarif fixe est de 2 000 FCFA avec paiement à la livraison (Cash on Delivery) ou Mobile Money.",
  },
  {
    q: "Les commissions sont-elles identiques entre Vendeur Pro et Vendeur Pro+ ?",
    a: "Oui ! Vendeur Pro (25 000 FCFA) et Vendeur Pro+ (50 000 FCFA) bénéficient exactement des mêmes niveaux élevés de commissions et de gains sur tous les produits, ainsi que du même accès à la communauté d'entrepreneurs Lukao Academy et du versement urgent hebdomadaire.",
  },
  {
    q: "Qu'apporte la formation de A à Z et les séances du dimanche dans Vendeur Pro+ ?",
    a: "Le plan Vendeur Pro+ ajoute une formation complète de A à Z pour maîtriser l'e-commerce sans stock, attirer des clients sur WhatsApp, TikTok, Instagram et Facebook et conclure vos ventes plus facilement, plus un accès chaque dimanche aux séances d'accompagnement (en présentiel ou en cours en ligne).",
  },
  {
    q: "Si je prends Vendeur Pro aujourd'hui, dois-je repayer 50 000 FCFA pour passer à Vendeur Pro+ ?",
    a: "Non ! Si vous possédez déjà le plan Vendeur Pro (25 000 FCFA), vous pouvez évoluer à tout moment vers Vendeur Pro+ en payant uniquement la différence de 25 000 FCFA de complément.",
  },
];

export function LandingPage({ onOpenAuth }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const headerRef = useRef<HTMLElement>(null);

  // Fermeture automatique du menu mobile au clic/tap extérieur, au scroll ou via Échap
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleOutside = (event: Event) => {
      const target = event.target as Node | null;
      if (target && headerRef.current && !headerRef.current.contains(target)) {
        setMobileMenuOpen(false);
      }
    };

    const handleScroll = () => {
      setMobileMenuOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutside, true);
    document.addEventListener("touchstart", handleOutside, true);
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutside, true);
      document.removeEventListener("touchstart", handleOutside, true);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const navLinks = [
    { href: "#comment-ca-marche", label: "Comment ça marche" },
    { href: "#avantages", label: "Avantages" },
    { href: "#tarifs", label: "Tarifs" },
    { href: "#faq", label: "FAQ" },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B1640] flex flex-col">
      {/* ================================================================= */}
      {/* A. BARRE DE NAVIGATION STICKY                                     */}
      {/* ================================================================= */}
      <header
        ref={headerRef}
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo Lukao.SN */}
          <a href="#" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#0B1640] text-[#3DDC97] flex items-center justify-center font-black font-display text-lg">
              L
            </div>
            <div className="leading-tight">
              <span className="font-extrabold font-display text-base sm:text-lg text-[#0B1640] block">
                Lukao.SN
              </span>
              <span className="text-[10px] font-bold text-[#5B6488] hidden sm:block">
                Lukao Academy • Sénégal
              </span>
            </div>
          </a>

          {/* Liens Desktop */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-[#394879]">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#0B1640] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Boutons Connexion / Créer un compte */}
          <div className="hidden sm:flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="px-4 py-2 rounded-xl text-xs font-extrabold text-[#0B1640] border border-[#E5E7EB] bg-white hover:bg-[#F8FAFC] transition-colors"
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth("signup")}
              className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#3DDC97] hover:bg-[#2BC583] text-[#0B1640] shadow-xs transition-colors"
            >
              Créer un compte
            </button>
          </div>

          {/* Actions rapides mobile */}
          <div className="flex sm:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenAuth("signup")}
              className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#3DDC97] text-[#0B1640]"
            >
              Créer un compte
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Ouvrir le menu"
              className="p-2 rounded-xl border border-[#E5E7EB] text-[#0B1640] bg-white"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Menu mobile déroulant */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-[#E5E7EB] bg-white px-4 py-3 space-y-2">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-bold text-[#0B1640]"
              >
                {item.label}
              </a>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F1F5F9]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth("login");
                }}
                className="py-2.5 rounded-xl text-xs font-extrabold border border-[#E5E7EB] text-[#0B1640]"
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth("signup");
                }}
                className="py-2.5 rounded-xl text-xs font-extrabold bg-[#3DDC97] text-[#0B1640]"
              >
                Créer un compte
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ================================================================= */}
      {/* B. SECTION HERO (#0B1640) + UI MOCKUP ESPACE VENDEUR              */}
      {/* ================================================================= */}
      <section className="bg-[#0B1640] text-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Colonne gauche : Message & CTAs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3DDC97]/15 border border-[#3DDC97]/35 text-[#3DDC97] text-[11px] font-extrabold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sénégal • FCFA • E-commerce sans stock</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight leading-[1.12]">
              Vendez des produits rentables au Sénégal{" "}
              <span className="text-[#3DDC97]">sans stock ni livraison à gérer.</span>
            </h1>

            <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
              Accédez à notre catalogue prêt à vendre à Dakar, partagez vos produits sur{" "}
              <strong className="text-white">WhatsApp, TikTok, Instagram et Facebook</strong>,
              et laissez <strong className="text-white">Lukao.SN</strong> gérer la confirmation,
              la livraison et l&apos;encaissement de vos gains en{" "}
              <strong className="text-[#3DDC97]">FCFA</strong>.
            </p>

            {/* Double CTA */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenAuth("signup")}
                className="px-6 py-3.5 rounded-2xl bg-[#3DDC97] hover:bg-[#2BC583] text-[#0B1640] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors"
              >
                <span>Créer un compte</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#comment-ca-marche"
                className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>Voir comment ça marche</span>
              </a>
            </div>

            {/* Preuve sociale / Paiements locaux */}
            <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-white/80">
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15">
                Wave
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15">
                Orange Money
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15">
                Free Money
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#3DDC97]/15 border border-[#3DDC97]/30 text-[#3DDC97]">
                Paiement à la livraison (COD)
              </span>
            </div>
          </div>

          {/* Colonne droite : Aperçu visuel (UI Mockup) de l'Espace Vendeur */}
          <div className="lg:col-span-5">
            <div className="bg-white text-[#0B1640] rounded-3xl p-5 shadow-2xl border border-white/15 space-y-4">
              {/* En-tête mockup */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F1F5F9]">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#0B1640] text-[#3DDC97] font-black font-display text-sm flex items-center justify-center">
                    L
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold font-display">Lukao.SN</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#E9FBF3] text-[#0F7A4F] border border-[#3DDC97]/40 text-[9px] font-extrabold">
                        VENDEUR (Pro)
                      </span>
                    </div>
                    <span className="text-[10px] text-[#5B6488] block">
                      Tableau de bord synchronisé • 28/11/2026
                    </span>
                  </div>
                </div>
                <span className="px-2 py-1 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] text-[10px] font-bold text-[#0B1640]">
                  FCFA
                </span>
              </div>

              {/* Carte solde FCFA mockup */}
              <div className="bg-[#0B1640] text-white rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-white/75">
                  <span>Gains de la période (Pro)</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold">
                    7 derniers jours
                  </span>
                </div>
                <div className="text-2xl font-extrabold font-display text-[#3DDC97] tabular-nums">
                  145 000 FCFA
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[11px]">
                  <div>
                    <span className="text-white/60 block">Livré / À payer</span>
                    <span className="font-extrabold text-[#3DDC97]">112 500 FCFA</span>
                  </div>
                  <div>
                    <span className="text-white/60 block">En cours</span>
                    <span className="font-extrabold text-white">32 500 FCFA</span>
                  </div>
                </div>
              </div>

              {/* Suivi de commande cycle complet */}
              <div className="space-y-2">
                <span className="text-[11px] font-extrabold text-[#0B1640] block">
                  Suivi des commandes en direct
                </span>
                <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-extrabold">
                  <div className="p-2 rounded-xl bg-[#F8FAFC] border border-[#E5E7EB] text-[#0B1640]">
                    Nouvelle
                  </div>
                  <div className="p-2 rounded-xl bg-sky-50 border border-sky-200 text-sky-700">
                    Confirmée
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
                    En route
                  </div>
                  <div className="p-2 rounded-xl bg-[#E9FBF3] border border-[#3DDC97]/40 text-[#0F7A4F]">
                    Livrée ✓
                  </div>
                </div>
              </div>

              {/* Statuts vendeur */}
              <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-[#5B6488]">Statuts disponibles :</span>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5E7EB] font-bold text-[#0B1640]">
                    Simple
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0B1640] text-[#3DDC97] font-extrabold">
                    Pro
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#3DDC97] text-[#0B1640] font-extrabold">
                    Pro+
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* C. BANDEAU RÉASSURANCE & PAIEMENTS LOCAUX                         */}
      {/* ================================================================= */}
      <section className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F8FAFC] border border-[#F1F5F9]">
            <Truck className="w-5 h-5 text-[#0F7A4F] shrink-0" />
            <div>
              <span className="font-extrabold text-[#0B1640] block">Dakar : 0 FCFA</span>
              <span className="text-[11px] text-[#5B6488]">Livraison gratuite</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F8FAFC] border border-[#F1F5F9]">
            <MapPin className="w-5 h-5 text-[#0B1640] shrink-0" />
            <div>
              <span className="font-extrabold text-[#0B1640] block">Régions : 2 000 FCFA</span>
              <span className="text-[11px] text-[#5B6488]">Partout au Sénégal</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F8FAFC] border border-[#F1F5F9]">
            <Smartphone className="w-5 h-5 text-[#0F7A4F] shrink-0" />
            <div>
              <span className="font-extrabold text-[#0B1640] block">Mobile Money</span>
              <span className="text-[11px] text-[#5B6488]">Wave, Orange Money, Free</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-[#F8FAFC] border border-[#F1F5F9]">
            <Wallet className="w-5 h-5 text-[#0B1640] shrink-0" />
            <div>
              <span className="font-extrabold text-[#0B1640] block">Cash on Delivery</span>
              <span className="text-[11px] text-[#5B6488]">Paiement à la livraison</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* D. RUBRIQUE « COMMENT ÇA MARCHE » (3 ÉTAPES)                      */}
      {/* ================================================================= */}
      <section id="comment-ca-marche" className="py-14 sm:py-18">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E9FBF3] text-[#0F7A4F] border border-[#3DDC97]/35 text-[11px] font-extrabold uppercase">
              Simple &amp; rapide
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#0B1640]">
              Comment ça marche en 3 étapes
            </h2>
            <p className="text-xs sm:text-sm text-[#5B6488]">
              Concentrez-vous sur la vente, Lukao.SN s&apos;occupe de tout le reste au Sénégal.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: "1",
                icon: Package,
                title: "Choisir un produit du catalogue",
                desc: "Parcourez le catalogue en stock à Dakar avec le prix conseillé, le prix plancher et votre marge nette en FCFA. Téléchargez les photos HD, vidéos 9:16 et textes WhatsApp en un clic.",
              },
              {
                step: "2",
                icon: Smartphone,
                title: "Vendre & enregistrer la commande",
                desc: "Publiez sur WhatsApp, TikTok, Instagram ou Facebook. Dès qu'un client commande, saisissez ses coordonnées sur votre espace Lukao.SN (100 % du supplément au-dessus du prix conseillé vous revient).",
              },
              {
                step: "3",
                icon: Wallet,
                title: "Livraison assurée & gains en FCFA",
                desc: "Notre équipe confirme l'appel, livre votre client à Dakar (0 FCFA) ou en régions (2 000 FCFA), encaisse le paiement et crédite vos gains nets en FCFA retirables via Wave, Orange Money ou Free Money.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-card space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-[#0B1640] text-[#3DDC97] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-black px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E5E7EB] text-[#0B1640]">
                      Étape {item.step}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold font-display text-[#0B1640]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5B6488] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* E. SECTION AVANTAGES & LOGISTIQUE                                 */}
      {/* ================================================================= */}
      <section id="avantages" className="py-14 sm:py-18 bg-white border-y border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#0B1640] text-[#3DDC97] text-[11px] font-extrabold uppercase">
              Logistique clé en main
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#0B1640]">
              Tout est pensé pour les vendeurs au Sénégal
            </h2>
            <p className="text-xs sm:text-sm text-[#5B6488]">
              Une infrastructure fiable qui vous permet de scaler vos ventes depuis votre téléphone.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: Package,
                title: "Zéro stock à acheter",
                desc: "Aucun capital bloqué en marchandise. Vous vendez uniquement les produits déjà disponibles dans notre entrepôt à Dakar.",
              },
              {
                icon: Clock,
                title: "Suivi étape par étape",
                desc: "Suivez chaque colis en temps réel : Nouvelle → Confirmée → En préparation → En route → Livrée (ou Annulée avec motif et note précise).",
              },
              {
                icon: Truck,
                title: "Dakar 0 FCFA & Régions 2 000 FCFA",
                desc: "Nos équipes appellent vos clients pour confirmer et livrent gratuitement à Dakar et pour 2 000 FCFA fixe dans toutes les régions.",
              },
              {
                icon: ShieldCheck,
                title: "Retraits fiables en FCFA",
                desc: "Suivi clair de vos commissions nettes en FCFA et versements transparents via Wave, Orange Money ou Free Money.",
              },
            ].map((adv) => {
              const Icon = adv.icon;
              return (
                <div
                  key={adv.title}
                  className="bg-[#F8FAFC] rounded-3xl p-5 border border-[#E5E7EB] space-y-3"
                >
                  <div className="w-10 h-10 rounded-2xl bg-[#E9FBF3] text-[#0F7A4F] border border-[#3DDC97]/35 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold font-display text-[#0B1640]">
                    {adv.title}
                  </h3>
                  <p className="text-xs text-[#5B6488] leading-relaxed">{adv.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* F. SECTION TARIFS (3 OFFRES CÔTE À CÔTE : SIMPLE / PRO / PRO+)    */}
      {/* ================================================================= */}
      <section id="tarifs" className="py-14 sm:py-18">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E9FBF3] text-[#0F7A4F] border border-[#3DDC97]/35 text-[11px] font-extrabold uppercase">
              Plans Vendeurs • Paiement unique
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#0B1640]">
              Choisissez le plan adapté à votre ambition
            </h2>
            <p className="text-xs sm:text-sm text-[#5B6488]">
              Démarrez gratuitement ou passez au niveau supérieur avec Lukao Academy — sans abonnement mensuel.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* 1. VENDEUR SIMPLE (0 FCFA) */}
            <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-card flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold font-display text-[#0B1640]">
                    Vendeur Simple
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F8FAFC] text-[#5B6488] border border-[#E5E7EB]">
                    Gratuit
                  </span>
                </div>
                <div>
                  <div className="text-3xl font-extrabold font-display text-[#0B1640] tabular-nums">
                    0 FCFA
                  </div>
                  <span className="text-xs text-[#5B6488]">
                    Idéal pour découvrir la plateforme
                  </span>
                </div>
                <ul className="space-y-2.5 text-xs text-[#0B1640] pt-2 border-t border-[#F1F5F9]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Accès au catalogue produits et suivi des commandes en temps réel</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Commissions et conditions standards en FCFA</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Retraits hebdomadaires classiques (Wave, Orange Money, Free)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Support client standard (+221 78 424 31 60)</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth("signup")}
                className="w-full py-3 rounded-2xl border-2 border-[#0B1640] text-[#0B1640] hover:bg-[#0B1640] hover:text-white font-extrabold text-xs sm:text-sm transition-colors"
              >
                Démarrer gratuitement
              </button>
            </div>

            {/* 2. VENDEUR PRO (25 000 FCFA) */}
            <div className="bg-white rounded-3xl p-6 border-2 border-[#0B1640] shadow-lg flex flex-col justify-between space-y-6 relative">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold font-display text-[#0B1640] inline-flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-[#0F7A4F]" />
                    <span>Vendeur Pro</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0B1640] text-[#3DDC97]">
                    Populaire
                  </span>
                </div>
                <div>
                  <div className="text-3xl font-extrabold font-display text-[#0B1640] tabular-nums">
                    25 000 FCFA
                  </div>
                  <span className="text-xs font-semibold text-[#0F7A4F]">
                    Paiement unique • Aucun abonnement récurrent
                  </span>
                </div>
                <ul className="space-y-2.5 text-xs text-[#0B1640] pt-2 border-t border-[#F1F5F9]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>
                      <strong>Mêmes niveaux de commissions et gains élevés</strong> que Vendeur Pro+
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Users className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>
                      Accès à la <strong>communauté d&apos;entrepreneurs Lukao Academy</strong> pour partager idées et retours d&apos;expérience
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Zap className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>
                      Option de <strong>versement urgent hebdomadaire</strong> (1 fois / semaine)
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
                    <span>Badge &amp; statut officiel <strong>Vendeur Pro</strong></span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth("signup")}
                className="w-full py-3 rounded-2xl bg-[#3DDC97] hover:bg-[#2BC583] text-[#0B1640] font-extrabold text-xs sm:text-sm transition-colors"
              >
                Choisir Vendeur Pro
              </button>
            </div>

            {/* 3. VENDEUR PRO+ (50 000 FCFA) */}
            <div className="bg-[#0B1640] text-white rounded-3xl p-6 border-2 border-[#3DDC97] shadow-xl flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold font-display text-white inline-flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-[#3DDC97]" />
                    <span>Vendeur Pro+</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#3DDC97] text-[#0B1640]">
                    Complet A à Z
                  </span>
                </div>
                <div>
                  <div className="text-3xl font-extrabold font-display text-[#3DDC97] tabular-nums">
                    50 000 FCFA
                  </div>
                  <span className="text-xs text-white/75">
                    Paiement unique • Formation &amp; coaching inclus
                  </span>
                </div>
                <ul className="space-y-2.5 text-xs text-white/90 pt-2 border-t border-white/15">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#3DDC97] shrink-0 mt-0.5" />
                    <span>
                      <strong>Mêmes niveaux de commissions et gains élevés</strong> que Vendeur Pro + versement urgent hebdomadaire
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Users className="w-4 h-4 text-[#3DDC97] shrink-0 mt-0.5" />
                    <span>
                      Accès à la <strong>communauté d&apos;entrepreneurs Lukao Academy</strong>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <GraduationCap className="w-4 h-4 text-[#3DDC97] shrink-0 mt-0.5" />
                    <span>
                      <strong>Formation complète de A à Z</strong> pour comprendre le fonctionnement et vendre plus facilement
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Calendar className="w-4 h-4 text-[#3DDC97] shrink-0 mt-0.5" />
                    <span>
                      <strong>Accès chaque dimanche aux séances</strong> (en présentiel ou en cours en ligne)
                    </span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth("signup")}
                className="w-full py-3 rounded-2xl bg-[#3DDC97] hover:bg-[#2BC583] text-[#0B1640] font-extrabold text-xs sm:text-sm transition-colors"
              >
                Choisir Vendeur Pro+
              </button>
            </div>
          </div>

          {/* Encart passage Vendeur Pro -> Vendeur Pro+ */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#E9FBF3] border border-[#3DDC97]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0F7A4F] shrink-0 mt-0.5" />
              <p className="text-[#0B1640] leading-relaxed">
                <strong>Déjà Vendeur Pro (25 000 FCFA) ?</strong> Vous pouvez passer au plan{" "}
                <strong>Vendeur Pro+</strong> à tout moment en payant uniquement la différence de{" "}
                <strong>25 000 FCFA de complément</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="px-4 py-2 rounded-xl bg-[#0B1640] text-white font-extrabold shrink-0 hover:bg-[#16224F] transition-colors"
            >
              Connexion
            </button>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* G. SECTION FAQ                                                    */}
      {/* ================================================================= */}
      <section id="faq" className="py-14 sm:py-18 bg-white border-t border-[#E5E7EB]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F8FAFC] text-[#0B1640] border border-[#E5E7EB] text-[11px] font-extrabold uppercase">
              Questions fréquentes
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#0B1640]">
              Tout savoir avant de commencer
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-extrabold text-xs sm:text-sm text-[#0B1640]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#5B6488] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-[#5B6488] leading-relaxed border-t border-[#E5E7EB]/70 pt-3 bg-white">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* H. BANNIÈRE FINALE & PIED DE PAGE (#0B1640)                       */}
      {/* ================================================================= */}
      <footer className="bg-[#0B1640] text-white mt-auto">
        {/* Bannière CTA finale */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display">
              Prêt à encaisser vos premiers gains en{" "}
              <span className="text-[#3DDC97]">FCFA</span> ?
            </h2>
            <p className="text-xs sm:text-sm text-white/75">
              Créez votre compte Lukao.SN gratuitement dès aujourd&apos;hui et accédez à notre logistique clé en main au Sénégal.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth("signup")}
              className="px-6 py-3 rounded-2xl bg-[#3DDC97] hover:bg-[#2BC583] text-[#0B1640] font-extrabold text-sm transition-colors"
            >
              Créer un compte
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth("login")}
              className="px-6 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-sm transition-colors"
            >
              Connexion
            </button>
          </div>
        </div>

        {/* Liens & Coordonnées Support */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#3DDC97] text-[#0B1640] font-black font-display flex items-center justify-center">
                L
              </div>
              <span className="font-extrabold font-display text-base">Lukao.SN</span>
            </div>
            <p className="text-white/70 leading-relaxed">
              Plateforme SaaS sénégalaise d&apos;e-commerce sans stock et logistique clé en main, rattachée à Lukao Academy.
            </p>
          </div>

          <div className="space-y-2">
            <span className="font-extrabold text-white uppercase tracking-wider text-[11px] block">
              Navigation rapide
            </span>
            <div className="flex flex-col gap-1.5 text-white/75">
              {navLinks.map((item) => (
                <a key={item.href} href={item.href} className="hover:text-[#3DDC97]">
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="font-extrabold text-white uppercase tracking-wider text-[11px] block">
              Support officiel Lukao.SN
            </span>
            <a
              href="https://wa.me/221784243160"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-[#3DDC97] font-bold hover:underline"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>WhatsApp / Tél : +221 78 424 31 60</span>
            </a>
            <a
              href="mailto:lukaoacademy@gmail.com"
              className="flex items-center gap-2 text-white/80 hover:text-white"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>lukaoacademy@gmail.com</span>
            </a>
          </div>
        </div>

        <div className="border-t border-white/10 py-4 text-center text-[11px] text-white/60">
          © 2026 Lukao.SN — Tous droits réservés • Dakar 0 FCFA • Régions 2 000 FCFA
        </div>
      </footer>
    </div>
  );
}
