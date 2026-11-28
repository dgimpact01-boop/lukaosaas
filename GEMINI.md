# GEMINI.md — Contexte Technique, Fonctionnel & Métier de Lukao

Ce document constitue la référence complète du projet **Lukao** (version prototype fonctionnel synchronisé avec données locales) avant le branchement de **Supabase** (Base de données PostgreSQL, Authentification, Stockage médias et Edge Functions pour les e-mails).

---

## 1. Ce que l'application fait

**Lukao** est un SaaS e-commerce sans stock et de gestion logistique conçu spécifiquement pour le **Sénégal**.

- **Support & Contact officiel** :
  - WhatsApp : `+221 78 424 31 60` (`https://wa.me/221784243160`)
  - E-mail : `lukaoacademy@gmail.com`
- **Architecture en 3 espaces synchronisés en temps réel** (partageant le même état applicatif pour les commandes, produits, médias marketing, équipe, notifications et période active) :
  1. **Espace Vendeur (Revendeur)** : consultation du catalogue & kit marketing, saisie rapide de commandes clients (avec prix unitaire libre respectant le prix plancher), suivi en temps réel des statuts, gains nets en FCFA et profil/support.
  2. **Espace Livreur** : tournée du jour / de la période, progression étape par étape du cycle de livraison, annulation structurée (motif + note de précision obligatoire), suivi du cash encaissé à reverser à Lukao, historique & remise de cash.
  3. **Espace Super-Admin / Admin (Opérations)** : pilotage complet des commandes, vérification du cash livreurs, gestion du catalogue & des stocks + médias marketing, gestion manuelle des versements vendeurs (Wave / Orange Money), classement des meilleurs vendeurs, et gestion avancée de l'équipe avec permissions granulaires et suspension temporaire.

---

## 2. Toutes les fonctionnalités implémentées

### A. Cycle de vie des commandes synchronisées
- Cycle unique synchronisé entre Vendeur, Livreur et Admin/Super-Admin :
  **`Nouvelle` → `Confirmée` → `En préparation` → `En route` → `Livrée`**
- **Annulation structurée (`Annulée`)** :
  - Sélection obligatoire d'un motif parmi 5 raisons prédéfinies (ex. client injoignable, refus à la livraison, adresse introuvable, changement d'avis, doublon/erreur).
  - Saisie obligatoire d'une **note de précision** (`cancellationDetails`), immédiatement visible sur les 3 espaces (Vendeur, Livreur, Admin) dans les cartes de commandes et la fiche détaillée.

### B. Règles financières & logistiques (Sénégal)
- **Devise unique** : tous les montants sont affichés en entiers **FCFA** via `formatFCFA` (aucun centime, ex. `45 000 FCFA`).
- **Format de date unique** : toutes les dates sont formatées strictement en **`jour/mois/année`** (`JJ/MM/AAAA`, fuseau `Africa/Dakar`) via `formatDateSN`.
- **Tarification de livraison fixe** :
  - **Dakar** : livraison gratuite (**`0 FCFA`**).
  - **Régions** (Thiès, Saint-Louis, Mbour, Touba, Kaolack, Ziguinchor, etc.) : livraison payante (**`2 000 FCFA`**).
- **Paiements & Versements Wave / Orange Money hors plateforme** :
  - Aucune intégration de passerelle de paiement automatique : les paiements clients et versements vendeurs **Wave** / **Orange Money** sont gérés et vérifiés **manuellement hors plateforme**.
  - Suivi du **cash encaissé par les livreurs** (`cashCollectedByLukao` / `adminCashVerified`) et des **gains vendeurs « À payer »** avec marquage manuel `Marquer comme versé` daté en `jour/mois/année`.
- **Prix plancher** : lors de la saisie d'une commande par le vendeur (`CreateOrderView.tsx`), le prix unitaire peut être ajusté librement au-dessus du `floorPrice`, avec calcul instantané du gain net vendeur en FCFA et blocage si le prix passe sous le prix plancher.

### C. Sélecteur Calendrier & Périodes synchronisées (`PeriodAnalyticsCard.tsx`)
- Présent en haut des 3 espaces (Vendeur, Livreur, Admin/Super-Admin) et synchronisé globalement via `periodSelection` (`src/lib/format/period.ts`).
- **Bouton compact** en haut de la carte sombre Bleu nuit ouvrant un tiroir / panneau mobile proposant :
  - **7 raccourcis** : `Aujourd'hui`, `7 derniers jours`, `30 derniers jours`, `Le mois`, `Les 3 derniers mois`, `L'année`, `Depuis toujours`.
  - **Plage personnalisée** : `Du ... au ...` au format `jour/mois/année`.
  - **Date unique** : `Date précise` au format `jour/mois/année`.
- **Filtrage strict** :
  - Les compteurs de période et la liste des commandes/livraisons affichée en bas ne montrent que les éléments correspondant à la période ou la date active.
  - Les onglets de statut filtrent à l'intérieur de la période sélectionnée.
  - **Aucun pourcentage comparatif** (pas de `+12%` vs période précédente) et **aucun filtre par zone de livraison** sur le tableau de bord.
- **Épuration côté Admin** : les cartes KPIs financières et le bloc Top 3 ne s'affichent que dans l'onglet `Commandes` (masqués sur `Catalogue & Stocks`, `Versements Vendeurs` et `Équipe`).

### D. Catalogue & Kit Marketing produit (`CatalogueView.tsx`, `MarketingKitModal.tsx`, `AdminWorkspace.tsx`)
- **Cadre photo de profil unique** à côté du nom du produit sur chaque carte catalogue (aucun doublon d'icône) :
  - Priorité à **Photo HD 1** (`photos[0]`) ;
  - À défaut, choix aléatoire parmi **Photo HD 2** et **Photo HD 3** disponibles (stocké dans `profilePhoto`) ;
  - Sinon, affichage d'un aperçu de repli propre.
- **Médias Marketing (côté Admin & Vendeur)** :
  - Formulaire Admin permettant d'ajouter/éditer jusqu'à **3 Photos HD**, **1 Vidéo Démo (15s)** (avec conservation du `videoMimeType`) et un **texte d'accroche WhatsApp**.
  - **Visionneuse photo intégrée** (lightbox plein écran avec navigation `←` / `→` et fermeture `Échap`) + bouton de **téléchargement individuel** pleine qualité par photo.
  - **Lecteur vidéo adaptatif** : conserve le ratio d'origine (notamment vertical `9:16`, carré `1:1` ou paysage sans recadrage), son activé par défaut (`muted={false}`), aperçu initial sans écran noir (`poster` + `preload="auto"`), et bouton **« Télécharger la vidéo »** toujours visible.
  - **Texte d'accroche WhatsApp** copiable en un clic.

### E. Notifications internes & préparation e-mail (`Topbar.tsx`, `src/lib/notifications/emailService.ts`)
- **Alertes en direct sur le site** :
  - Pastille numérique rouge sur la cloche en haut de l'écran pour l'**Admin** et le **Livreur** dès qu'un vendeur crée une nouvelle commande ou qu'un statut évolue (nouvelle commande, changement de statut, annulation), avec signal visuel + discret bip sonore via Web Audio API (`playNotificationPing`).
  - Panneau déroulant listant les notifications datées (`jour/mois/année`), avec clic ouvrant directement la fiche de la commande concernée, bouton « Tout marquer comme lu » et fermeture automatique (clic extérieur, `Échap`, scroll).
- **Structure prête pour Supabase Edge Functions** (`emailService.ts`) :
  - Destinataire configuré : `LUKAO_ADMIN_EMAIL = "lukaoacademy@gmail.com"`.
  - Fonction `buildOrderEmailPayload` + `sendOrderEmailNotification` prête à appeler `${NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-order-email` dès la connexion Supabase.

### F. Gestion de l'Équipe, Permissions fines & Suspension (`AdminWorkspace.tsx`)
- Création de membres avec choix du rôle : `Vendeur`, `Livreur`, `Admin`, `Super-Admin`.
- **Suspension / Activation temporaire** (`actif` / `suspendu` / `en_attente`) : suspendre un membre bloque son accès opérationnel sans jamais effacer son historique de commandes ni son classement.
- **5 permissions granulaires sur le rôle `Admin`** (`AdminPermissions` dans `src/types/index.ts`), éditables à la création et en direct par le Super-Admin :
  1. `manageOrders` : avancer les statuts et annuler avec motif + note ;
  2. `manageCatalog` : gérer les produits, stocks et médias marketing ;
  3. `viewFinancesAndCash` : voir les totaux financiers globaux & valider le cash livreur ;
  4. `manageVendorPayouts` : accéder à l'onglet Versements Vendeurs (Wave / Orange Money) ;
  5. `viewTopSellers` : voir le bloc Top 3 Meilleurs Vendeurs et le classement complet avec montants en FCFA.
- **Cloisonnement financier strict (`admin_ops`)** : un Admin sans permission financière voit le **prix unitaire et le total client individuel en FCFA** sur chaque carte commande pour pouvoir appeler et confirmer avec le client, mais tous les totaux financiers globaux, les commissions, la vérification de cash et l'onglet `Versements Vendeurs` sont totalement masqués.

### G. Top 3 Meilleurs Vendeurs & Fenêtre classement complet (`TopSellersCard.tsx`)
- **Carte principale compacte (Top 3)** :
  - Classée par **montant généré en FCFA** décroissant puis **nombre de commandes livrées** sur la période ou date active (`jour/mois/année`), affichant rang (`1`, `2`, `3`), nom, badge statut (`Actif` / `Suspendu`), nombre de livraisons et montant en FCFA.
  - Visible **uniquement** par le **Super-Admin** et les **Admins** ayant la permission `viewTopSellers` cochée dans l'onglet **Équipe**.
  - Aucun pourcentage comparatif ni filtre de zone.
- **Modale « Voir tout le classement »** :
  - Rendue via `createPortal(..., document.body)` en `z-[100]` avec voile sombre Bleu nuit + `backdrop-blur-md` couvrant **tout l'écran** (y compris `Topbar` et `BottomNav`).
  - **Arrière-plan totalement bloqué** : verrouillage du défilement (`overflow: hidden` sur `body` et `html`) et blocage des clics derrière.
  - **En-tête fixe** (titre + croix `×`) et **barre de recherche par nom fixe** (`shrink-0`) en haut.
  - **Défilement interne isolé** (`flex-1 min-h-0 overflow-y-auto overscroll-contain`) uniquement sur la liste complète des vendeurs du 1er au dernier (incluant ceux à `0 FCFA` / `0 commande livrée` et les vendeurs suspendus).
  - **Fermeture par 3 moyens** : croix `×` en haut à droite, clic/tap à l'extérieur sur le voile flouté, ou touche **`Échap` (`Escape`)**.

---

## 3. La structure des fichiers

```text
lk saas/
├── GEMINI.md                                 # Ce fichier de contexte complet
├── next.config.mjs                           # Configuration Next.js
├── next-env.d.ts                             # Types environnement Next.js
├── package.json                              # Dépendances et scripts npm
├── postcss.config.js                         # Configuration PostCSS
├── tailwind.config.ts                        # Palette Lukao (#0B1640, #FFFFFF, #3DDC97), polices et ombres
├── tsconfig.json                             # Configuration TypeScript (alias @/* -> src/*)
└── src/
    ├── app/
    │   ├── globals.css                       # Directives Tailwind et styles globaux
    │   ├── layout.tsx                        # Layout racine (lang="fr", Inter + Plus Jakarta Sans)
    │   └── page.tsx                          # Orchestrateur central : états partagés (role, orders, products, team, notifications, periodSelection)
    ├── components/
    │   ├── admin/
    │   │   ├── AdminBottomNav.tsx            # Barre de navigation basse mobile Super-Admin / Admin Ops
    │   │   ├── AdminWorkspace.tsx            # Espace Super-Admin & Admin (Commandes, Catalogue & Stocks, Versements, Équipe)
    │   │   └── TopSellersCard.tsx            # Carte Top 3 + Modale Portal verrouillée du classement complet avec recherche
    │   ├── catalogue/
    │   │   └── CatalogueView.tsx             # Catalogue Vendeur (photo de profil unique, prix conseillé/commission/plancher, filtres catégories)
    │   ├── dashboard/
    │   │   ├── OrdersRealtimeFeed.tsx        # Fil temps réel des commandes vendeur (filtré par période + onglets statut)
    │   │   ├── OrdersTable.tsx               # Vue tabulaire des commandes (composant auxiliaire)
    │   │   ├── PeriodAnalyticsCard.tsx       # Carte sombre KPI + tiroir Calendrier & Périodes synchronisées (sans courbe)
    │   │   ├── RolePreviewBanner.tsx         # Bannière d'aperçu de rôle (auxiliaire)
    │   │   ├── StatCards.tsx                 # Cartes statistiques (auxiliaire)
    │   │   └── VendorFinancialCards.tsx      # 2 cartes financières Vendeur (À payer global + En attente sur la période)
    │   ├── driver/
    │   │   ├── DriverBottomNav.tsx           # Barre de navigation basse Livreur (Tournée, Historique & Cash, Profil)
    │   │   └── DriverWorkspace.tsx           # Espace Livreur complet (tournée, cycle livraison, annulation motif+note, cash à reverser)
    │   ├── gains/
    │   │   └── GainsView.tsx                 # Onglet Gains Vendeur (commissions FCFA & historique versements Wave/OM)
    │   ├── layout/
    │   │   ├── BottomNav.tsx                 # Barre de navigation basse Vendeur (5 onglets dont bouton central + Saisir)
    │   │   ├── Logo.tsx                      # Logo Lukao
    │   │   ├── Sidebar.tsx                   # Barre latérale desktop
    │   │   └── Topbar.tsx                    # En-tête mobile/desktop (sélecteur de rôle, badge FR, cloche notifications temps réel)
    │   ├── marketing/
    │   │   └── MarketingKitModal.tsx         # Modale Kit Marketing (3 photos HD + lightbox + téléchargement, vidéo ratio natif/son, texte WhatsApp)
    │   ├── orders/
    │   │   ├── CreateOrderView.tsx           # Vue plein écran « Saisir » une commande Vendeur (Dakar 0 FCFA / Régions 2 000 FCFA, prix plancher)
    │   │   ├── NewOrderModal.tsx             # Modale de saisie rapide (auxiliaire)
    │   │   └── OrderDetailModal.tsx          # Fiche détaillée d'une commande (statuts, motif/note d'annulation, détails client/paiement)
    │   ├── profile/
    │   │   └── ProfileView.tsx               # Profil Vendeur + bloc Contact & Support Lukao (WhatsApp +221 78 424 31 60 & lukaoacademy@gmail.com)
    │   └── ui/
    │       └── Badge.tsx                     # Composant badge réutilisable
    ├── lib/
    │   ├── format/
    │   │   ├── date.ts                       # formatDateSN() -> format strict JJ/MM/AAAA (timeZone: Africa/Dakar)
    │   │   ├── money.ts                      # formatFCFA() -> montants entiers en FCFA sans centimes
    │   │   └── period.ts                     # PRESET_OPTIONS, PeriodSelection, getPeriodLabel(), filterOrdersByPeriod(), parseDDMMYYYY()
    │   ├── mock/
    │   │   ├── data.ts                       # Données locales initiales (commandes, produits, équipe, vendeur)
    │   │   └── driverData.ts                 # Données locales livreur (auxiliaire)
    │   ├── notifications/
    │   │   └── emailService.ts               # Service e-mail prêt Supabase (lukaoacademy@gmail.com) + playNotificationPing()
    │   └── utils.ts                          # Utilitaire cn() (clsx + tailwind-merge)
    └── types/
        ├── driver.ts                         # Types spécifiques livreur
        └── index.ts                          # Types métier centraux (UserRole, AdminPermissions, TeamMember, AppNotification, Order, Product)
```

---

## 4. Les technologies utilisées

Issues directement de `package.json` :

- **Framework** : **Next.js `14.2.24`** (App Router, `src/app/`).
- **Bibliothèque UI** : **React `^18.3.1`** & **React DOM `^18.3.1`** (incluant `createPortal` pour les modales verrouillées).
- **Langage** : **TypeScript `^5.7.3`** (`@types/node ^20.17.19`, `@types/react ^18.3.18`, `@types/react-dom ^18.3.5`).
- **Styles** : **Tailwind CSS `^3.4.17`**, **PostCSS `^8.4.49`**, **Autoprefixer `^10.4.20`**, complétés par **`clsx ^2.1.1`** et **`tailwind-merge ^2.5.5`**.
- **Typographie** : Google Fonts via `next/font/google` — **Inter** (`--font-inter`, corps de texte) et **Plus Jakarta Sans** (`--font-jakarta`, titres et montants FCFA).
- **Icônes** : **Lucide React `^0.475.0`**.
- **Gestion d'état actuelle** : React Hooks (`useState`, `useMemo`, `useEffect`) centralisés dans `src/app/page.tsx` et propagés par props vers les 3 espaces synchronisés (aucune dépendance externe Redux/Zustand à ce stade).

---

## 5. Les décisions de design

- **Charte graphique stricte Lukao** (`tailwind.config.ts`) :
  - **Bleu nuit** : `#0B1640` (`nuit`) — couleur primaire, cartes KPI sombres, typographie principale, en-têtes.
  - **Blanc pur** : `#FFFFFF` — surfaces de cartes, modales, lisibilité maximale sur fond `#F8FAFC`.
  - **Vert menthe** : `#3DDC97` (`menthe`) — actions principales, badges positifs, accents KPI, bouton central `+ Saisir`.
  - Couleurs sémantiques complémentaires : `alerte` (`#D93036` pour annulations/suspensions), `attente` (`#F59E0B`), `wave` (`#1DA1F2`), `orangeMoney` (`#FF7900`).
- **Mobile-first épuré** :
  - Conçu prioritairement pour une utilisation fluide sur smartphone au Sénégal.
  - **Suppression volontaire des graphiques / courbes** sur le tableau de bord afin d'économiser l'espace vertical sur mobile et de prioriser la lecture nette des montants en FCFA et des listes de commandes.
  - Navigation basse dédiée par rôle (`BottomNav` 5 onglets Vendeur, `DriverBottomNav` 3 onglets Livreur, `AdminBottomNav` Admin/Super-Admin) et en-tête épuré sans menu hamburger encombrant sur mobile.
- **Modales verrouillées et accessibles** :
  - Arrière-plan assombri et flouté (`backdrop-blur-md` sur voile `#0B1640/75`), rendu en `z-[100]` au-dessus des barres fixes, verrouillage du scroll (`overflow: hidden`), en-tête/recherche fixes et défilement interne isolé.
- **Navigation fluide entre rôles** :
  - Sélecteur de rôle intégré dans `Topbar.tsx` permettant de basculer instantanément entre `Espace Vendeur`, `Espace Livreur`, `Admin (Opérations / Sans finances)` et `Espace Super-Admin` sur les mêmes données synchronisées.

---

## 6. Instructions pour un futur modèle IA (Migration Supabase & évolutions)

Lors de l'intégration de **Supabase** (ou de toute future évolution), **respecter impérativement les règles suivantes** :

1. **Ne jamais casser les invariants métier et visuels** :
   - Charte stricte : **Bleu nuit (`#0B1640`)**, **Blanc pur (`#FFFFFF`)**, **Vert menthe (`#3DDC97`)**.
   - Devise : toujours en entiers **FCFA** via `formatFCFA` (jamais d'euros, de dollars ni de décimales).
   - Dates : toujours au format **`jour/mois/année`** (`JJ/MM/AAAA`, `Africa/Dakar`) via `formatDateSN`.
   - Livraison : **Dakar = `0 FCFA` (gratuite)** et **Régions = `2 000 FCFA`**.
   - Paiements : **Wave** et **Orange Money** restent gérés et vérifiés **manuellement hors plateforme** (ne pas ajouter de checkout Stripe/PayDunya sans demande explicite).
   - Cycle de commande : conserver `Nouvelle → Confirmée → En préparation → En route → Livrée` et l'obligation de **motif + note de précision** pour toute annulation (`Annulée`).
   - Tableau de bord : ne **jamais** réintroduire de courbe/graphique, de pourcentage comparatif entre périodes, ni de filtre par zone de livraison.

2. **Préserver la sécurité, les permissions granulaires et le cloisonnement financier** :
   - Traduire les 5 permissions `AdminPermissions` (`manageOrders`, `manageCatalog`, `viewFinancesAndCash`, `manageVendorPayouts`, `viewTopSellers`) et le statut `actif` / `suspendu` directement dans les tables Supabase (`profiles` / `team_members`) et les **politiques RLS (Row Level Security)**.
   - Garantir côté base de données et UI qu'un Admin sans `viewFinancesAndCash` continue de voir le prix individuel sur chaque commande (pour confirmer avec le client) mais n'a jamais accès aux totaux globaux, commissions, cash livreur ni `Versements Vendeurs`.
   - Garantir que `TopSellersCard` et son classement complet restent visibles **uniquement** pour le Super-Admin et les Admins ayant `viewTopSellers = true`.
   - La suspension d'un membre ne doit **jamais** supprimer ses commandes historiques ni le faire disparaître du classement passé.

3. **Préserver l'UX des modales, médias et filtres de période** :
   - Conserver le portail `createPortal(..., document.body)`, `z-[100]`, `backdrop-blur-md`, le verrouillage `overflow: hidden`, la fermeture (`×`, clic extérieur, `Échap`) et le défilement interne isolé de la modale « Voir tout le classement ».
   - Conserver la logique de `filterOrdersByPeriod` (7 raccourcis + `Du ... au ...` + `Date précise` en `JJ/MM/AAAA`) lors du passage aux requêtes SQL/Supabase.
   - Lors de la migration vers **Supabase Storage** pour les médias marketing (`photos[0..2]`, `profilePhoto`, `videoUrl`, `videoMimeType`), conserver la règle du cadre photo unique (Photo HD 1 prioritaire sinon aléatoire parmi 2/3), la visionneuse + téléchargement individuel par photo, et le lecteur vidéo au format d'origine (notamment `9:16`) avec le son et le bouton « Télécharger la vidéo » toujours visible.

4. **Branchement des notifications & e-mails Supabase** :
   - Connecter **Supabase Realtime** sur la table `orders` et `notifications` pour alimenter la cloche temps réel de `Topbar.tsx`.
   - Déployer la Edge Function `send-order-email` appelée par `src/lib/notifications/emailService.ts` (variables `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`) pour envoyer les alertes de nouvelles commandes, changements de statut et annulations vers **`lukaoacademy@gmail.com`**.
