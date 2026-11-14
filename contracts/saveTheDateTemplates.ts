import { blankHeroCustomCard, type BespokePaletteInput, type HeroChapterTiming, type HeroCustomCard, type HeroVerticalAlign } from './bespokePalette'

/**
 * Bibliothèque de modèles Save the Date « sur un modèle » (99 €, cf.
 * SaveTheDateDigital.tsx) — le client choisit un montage déjà prêt plutôt
 * que de répondre à un questionnaire, ne renseigne que ses prénoms/sa date.
 * Chantier débloqué le 11/09/2026 par l'arrivée du premier vrai montage
 * (« Red Door »).
 *
 * Déplacé de src/data/ vers contracts/ le 12/09/2026 : ce catalogue doit
 * être importable À LA FOIS côté client (bibliothèque, aperçu, admin) ET
 * côté serveur (webhook Stripe, ordersRouter — cf. `buildFulfillmentData`
 * plus bas, qui transforme un modèle en contenu de projet réel une fois
 * une commande payée). `contracts/` est déjà la frontière partagée du
 * projet (cf. bespokePalette.ts, importé des deux côtés) ; `src/` est
 * exclu de la compilation serveur (tsconfig.server.json::include). D'où
 * `HeroTheme`/les chapitres redéfinis localement ci-dessous plutôt
 * qu'importés de src/components/hero-scrub/types.ts — mêmes formes,
 * structurellement compatibles avec les props de HeroScrub côté client.
 *
 * Le thème de chaque modèle est un objet `HeroTheme` autonome, PAS ajouté
 * au catalogue partagé de src/components/hero-scrub/themes.ts : ce
 * catalogue-là nourrit aussi le sélecteur d'ambiance du questionnaire pour
 * les vrais projets sur mesure, sans rapport avec ces modèles figés. Une
 * vraie commande passée sur un modèle n'a d'ailleurs pas besoin de ce
 * thème complet : FairePart.tsx bascule déjà tout seul sur le thème
 * partagé "cinema" (sombre) dès que `palette.bg` est un hex sombre (cf.
 * `hasDarkBespokeBg`) — `buildFulfillmentData` ne pose que `palette.bg` +
 * les couleurs par chapitre, jamais tout `HeroTheme`.
 *
 * Pilotage admin (ajouté le 12/09/2026, cf. échanges "dis-moi où piloter
 * les textes overlay" puis "gérer les couleurs... avec la bibliothèque") :
 * les textes/timings/position/couleurs/décor ci-dessous sont des DÉFAUTS,
 * remplaçables depuis Réglages → Modèles Save the Date sans toucher au
 * code. Stockés dans `site_settings` (clé "saveTheDateTemplates", même
 * mécanisme que products/options, cf. api/miscRouters.ts::settingsRouter)
 * sous la forme d'un tableau de `SaveTheDateTemplateOverride` — un par
 * `slug`. Vidéo/frames/thème restent toujours codés en dur (pas encore
 * d'upload de modèle depuis l'admin).
 */

export interface HeroTheme {
  id: string
  label: string
  colorScheme: 'light' | 'dark'
  frameBg: string
  pageBg: string
  vignette: string
  accent: string
  textPrimary: string
  textSecondary: string
  cardBg: string
  cardBorder: string
  cardShadow: string
  dotInactive: string
}

/**
 * Sous-ensemble de HeroChapter (src/components/hero-scrub/types.ts) —
 * seuls les champs dont un modèle a besoin, structurellement compatible
 * avec le vrai type (aucun champ en trop, aucun type de champ différent),
 * donc assignable tel quel à `HeroScrub`'s `chapters` prop côté client
 * sans jamais importer ce fichier `src/`.
 */
export interface TemplateHeroChapter {
  id: number
  kind: 'text' | 'list' | 'card'
  from: number
  to: number
  lead?: string
  segments?: { text: string; accent?: boolean }[]
  segmentLayout?: 'inline' | 'stack'
  titleSize?: 'sm' | 'md' | 'lg'
  fitOneLine?: boolean
  rule?: boolean
  subLines?: string[]
  subSize?: 'sm' | 'md'
  textColorOverride?: string
  cardBgOverride?: string
  accentColorOverride?: string
  /** cf. doc de HeroChapter.cardFrame (src/components/hero-scrub/types.ts) — ajouté le 21/09/2026. */
  cardFrame?: string
  /** Couleur du cadre décoratif (Halo, liserés…) — vide = couleur d'accent. Ajouté le 12/11/2026. */
  frameColorOverride?: string
  /** cf. doc de HeroChapter.fontId/textAnimation/bold (src/components/hero-scrub/types.ts) — ajoutés le 21/09/2026 (2e vague). */
  fontId?: string
  textAnimation?: string
  bold?: boolean
  verticalAlign?: HeroVerticalAlign
  /** cf. doc de HeroChapter.countdown (src/components/hero-scrub/types.ts) — ajouté le 23/09/2026. */
  countdown?: { style: string; targetIso: string }
  /** Format de date choisi (cf. HERO_DATE_FORMATS) + où l'appliquer — résolu côté client par `resolveDateFormatsInChapters` (heroDecor.ts), car la bibliothèque vit dans src/. Ajouté le 26/09/2026 : la page d'aperçu générique doit montrer le format/la mise en page choisis. */
  dateFormatId?: string
  dateSlot?: 'block' | 'sub'
  /** Mise en page des prénoms (cf. HERO_NAMES_LAYOUTS) — résolue côté client, cf. resolveDateFormatsInChapters. Ajoutés le 30/09/2026. */
  namesLayout?: string
  namesFamily?: string
  namesVerb?: string
  /**
   * Scène narrative (bibliothèque HERO_SCENES, cf.
   * src/components/hero-scrub/heroScenes.ts) — structurellement identique à
   * `HeroScene`, réécrit ici parce que les contrats ne peuvent pas importer
   * src/. Contrairement à `namesLayout` ci-dessus, tout est posé dès ici :
   * ce fichier connaît déjà les prénoms et la date d'exemple de la page
   * d'aperçu générique, aucune résolution côté client n'est nécessaire.
   * Ajouté le 30/09/2026.
   */
  scene?: {
    id: string
    kicker: string
    title: string
    subtitle: string
    extra: string
    items: { a: string; b: string }[]
    colors: string[]
    image: string
    a: string
    b: string
    initials: string
    dateShort: string
    dateNumeric: string
    dateIso: string
  }
  /** Monogramme des mariés — cf. HeroChapter.monogram (src/components/hero-scrub/types.ts). Ajouté le 26/09/2026. */
  monogram?: { layout: string; a: string; b: string; accent: string; sealColor: string; dateShort: string; dateNumeric: string }
}

const RED_DOOR_THEME: HeroTheme = {
  id: 'red-door',
  label: 'Red Door',
  colorScheme: 'dark',
  frameBg: '#1A0A0A',
  pageBg: '#170909',
  vignette: 'linear-gradient(180deg, rgba(26,10,10,0.18) 0%, rgba(26,10,10,0.04) 40%, rgba(26,10,10,0.82) 100%)',
  accent: '#D4AF6A',
  textPrimary: '#F7EFE0',
  textSecondary: '#D8C2A0',
  cardBg: 'rgba(26, 10, 10, 0.55)',
  cardBorder: 'rgba(212, 175, 106, 0.25)',
  cardShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
  dotInactive: 'rgba(247, 239, 224, 0.12)',
}

/** Parchemin ivoire, sceau cœur doré, satin blanc — ambiance claire, contrairement à Red Door (cf. échange du 13/09/2026). */
const PARCHEMIN_BLANC_THEME: HeroTheme = {
  id: 'parchemin-blanc',
  label: 'Parchemin Blanc',
  colorScheme: 'light',
  frameBg: '#F5EEDE',
  pageBg: '#FAF6EC',
  vignette: 'linear-gradient(180deg, rgba(58,46,31,0.10) 0%, rgba(58,46,31,0.02) 40%, rgba(58,46,31,0.55) 100%)',
  accent: '#B8934A',
  textPrimary: '#3A2E1F',
  textSecondary: '#7A6A50',
  cardBg: 'rgba(250, 246, 236, 0.78)',
  cardBorder: 'rgba(184, 147, 74, 0.28)',
  cardShadow: '0 24px 60px rgba(58, 46, 31, 0.18)',
  dotInactive: 'rgba(58, 46, 31, 0.14)',
}

/**
 * Parchemin sur satin rose gold, sceau couronne doré — même famille que Parchemin Blanc, accent
 * cuivré plutôt que doré pur. Réintroduit le 11/10/2026 avec un nouveau montage (cf. catalogue).
 */
const PARCHEMIN_ROSE_THEME: HeroTheme = {
  id: 'parchemin-rose',
  label: 'Parchemin Rose',
  colorScheme: 'light',
  frameBg: '#F7E4DC',
  pageBg: '#FBEFE9',
  vignette: 'linear-gradient(180deg, rgba(74,46,40,0.10) 0%, rgba(74,46,40,0.02) 40%, rgba(74,46,40,0.55) 100%)',
  accent: '#C08769',
  textPrimary: '#4A2E28',
  textSecondary: '#8A6459',
  cardBg: 'rgba(251, 239, 233, 0.78)',
  cardBorder: 'rgba(192, 135, 105, 0.28)',
  cardShadow: '0 24px 60px rgba(74, 46, 40, 0.18)',
  dotInactive: 'rgba(74, 46, 40, 0.14)',
}

/**
 * Allée des Roses — ajouté le 11/10/2026. Le montage s'ouvre sur la porte rouge de
 * Red Door mais se déroule ensuite dans des couloirs crème et or (voilages, bougies, arche
 * lumineuse) : ambiance CLAIRE, texte bordeaux profond, accent rouge rose — l'or seul manquait de
 * contraste sur ces fonds très lumineux. Le voile du bas éclaircit (au lieu d'assombrir) pour que
 * les prénoms restent lisibles sur les marches de marbre du dernier plan.
 */
const ALLEE_DES_ROSES_THEME: HeroTheme = {
  id: 'allee-des-roses',
  label: 'Allée des Roses',
  colorScheme: 'light',
  frameBg: '#F3E4CF',
  pageBg: '#FBF3E8',
  vignette: 'linear-gradient(180deg, rgba(251,243,232,0.10) 0%, rgba(251,243,232,0) 40%, rgba(251,243,232,0.62) 100%)',
  accent: '#9E1B24',
  textPrimary: '#4A1518',
  textSecondary: '#7E4A3E',
  cardBg: 'rgba(251, 243, 232, 0.80)',
  cardBorder: 'rgba(158, 27, 36, 0.22)',
  cardShadow: '0 24px 60px rgba(74, 21, 24, 0.18)',
  dotInactive: 'rgba(74, 21, 24, 0.14)',
}

export interface SaveTheDateTemplate {
  slug: string
  name: string
  tagline: string
  /** Description longue, page de détail du modèle. */
  description: string
  theme: HeroTheme
  frames: { baseUrl: string; count: number; fps: number }
  /** Vidéo source complète — repli historique requis par HeroScrub même en présence de `frames` (cf. types.ts). */
  desktopSrc: string
  posterSrc: string
  chapters: TemplateHeroChapter[]
  /**
   * Décor/police/animation/filtre — bibliothèque "mariage" ajoutée le
   * 11/09/2026 (cf. src/components/hero-scrub/heroDecor.ts), pilotable
   * depuis le même onglet admin que les textes ci-dessus. `undefined`/id
   * inconnu = comportement par défaut de HeroScrub (aucun décor, police
   * du site, fondu, aucun filtre) — jamais réglés dans le catalogue codé
   * en dur ci-dessous, uniquement via la surcharge admin.
   */
  overlayGraphic?: string
  fontId?: string
  textAnimation?: string
  filter?: string
  /**
   * Extrait joué en boucle sur la carte du catalogue (5 s, cf. TemplateCard dans
   * SaveTheDateTemplates.tsx) quand le début du montage ne suffit pas à le distinguer — Allée
   * des Roses s'ouvre sur la même porte rouge que Red Door. `posterSrc` = image de cet extrait,
   * affichée avant la lecture. Absent = les 5 premières secondes et le poster du montage.
   */
  cardPreview?: { fromSec: number; posterSrc: string }
  /**
   * Extrait de 5 s joué en boucle sur la carte du catalogue (540 px de large, sans son, ~0,3-1 Mo),
   * découpé dans `desktopSrc` à partir de `cardPreview.fromSec` (0 sinon). Avant le 14/11/2026, la
   * carte chargeait le montage complet (jusqu'à 46 Mo) pour n'en montrer que 5 s — 7 cartes à la fois.
   * Si le montage change, régénérer l'extrait :
   *   node_modules/ffmpeg-static/ffmpeg -ss <fromSec> -i public/<slug>.mp4 -t 5 -an -vf "scale=540:-2,fps=30"
   *     -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart public/<slug>-card.mp4
   */
  cardVideoSrc: string
}

/**
 * Forme éditable depuis l'admin — un sous-ensemble de `SaveTheDateTemplate`
 * en unités "admin-friendly" (secondes plutôt que ratio [0,1], noms
 * d'exemple en texte libre plutôt que `segments` déjà découpés) plutôt que
 * le type interne complet, cf. doc plus haut.
 */
export interface SaveTheDateTemplateOverride {
  slug: string
  /** Vidéos démo uniquement (écran « Faire-part démo », 12/11/2026) : vidéo choisie. Ignoré pour un modèle Save the Date. */
  videoId?: string
  name: string
  tagline: string
  description: string
  /** 1er texte affiché ("Save the date" par défaut) — n'affecte QUE la page d'aperçu générique, pas une vraie commande (cf. doc de buildFulfillmentData). Un retour à la ligne = une ligne forcée à l'affichage (1 à 3 lignes typiquement), cf. doc de `splitLines` plus bas. */
  chapter1Text: string
  chapter1FromSec: number
  chapter1ToSec: number
  chapter1Position: HeroVerticalAlign
  /** Vide = couleur/fond par défaut du thème du modèle (jamais un héritage silencieux — même règle que pour un vrai projet). */
  chapter1TextColor: string
  chapter1CardBg: string
  /** 'sm'/'md'/'lg' — vide = 'lg' (comportement historique de ce bloc). */
  chapter1TitleSize: string
  /** cf. doc de TemplateHeroChapter.cardFrame — vide = aucun cadre. Ajouté le 21/09/2026. */
  chapter1CardFrame: string
  /** Couleur du cadre — vide = couleur d'accent. Ajouté le 12/11/2026 (idem chapter2/dateBlock/monogram). */
  chapter1FrameColor?: string
  chapter2FrameColor?: string
  dateBlockFrameColor?: string
  monogramFrameColor?: string
  /** cf. doc de TemplateHeroChapter.fontId/textAnimation/bold — vide/false = réglage hero-wide (fontId/textAnimation ci-dessous). Ajoutés le 21/09/2026 (2e vague). */
  chapter1FontId: string
  chapter1TextAnimation: string
  chapter1Bold: boolean
  /** Prénoms d'exemple affichés dans la bibliothèque — jamais un vrai client (cf. doc de EXAMPLE_NAMES). */
  exampleNames: string
  exampleDate: string
  chapter2FromSec: number
  chapter2ToSec: number
  chapter2Position: HeroVerticalAlign
  chapter2TextColor: string
  chapter2CardBg: string
  /** Couleur du "&"/"et" entre les 2 prénoms (segment `accent`, cf. nameSegments) — vide = couleur d'accent du thème. */
  chapter2AccentColor: string
  /** cf. doc de TemplateHeroChapter.cardFrame — vide = aucun cadre. Ajouté le 21/09/2026. */
  chapter2CardFrame: string
  /** cf. doc de TemplateHeroChapter.fontId/textAnimation/bold — vide/false = réglage hero-wide. Ajoutés le 21/09/2026 (2e vague). */
  chapter2FontId: string
  chapter2TextAnimation: string
  chapter2Bold: boolean
  /** cf. doc de TemplateHeroChapter.titleSize — vide = 'md' (ce bloc n'avait aucun contrôle de taille avant le 23/09/2026). */
  chapter2TitleSize: string
  /** Mise en page des prénoms (cf. HERO_NAMES_LAYOUTS) — vide/'ligne' = rendu historique. Ajoutés le 30/09/2026. */
  chapter2NamesLayout: string
  /** Noms de famille d'exemple (« Moreau & Dupont ») — mise en page 'full' uniquement. */
  chapter2NamesFamily: string
  /** Verbe d'exemple (« se disent oui ») — mise en page 'verbe' uniquement. */
  chapter2NamesVerb: string
  /** cf. doc de SaveTheDateTemplate.overlayGraphic — vide = comportement par défaut. */
  overlayGraphic: string
  fontId: string
  textAnimation: string
  filter: string
  /**
   * Blocs de texte supplémentaires, en plus des 2 chapitres fixes ci-dessus
   * — GÉNÉRALISTES (identiques pour tous les clients de ce modèle, jamais
   * personnalisés) mais bien présents sur la vraie vidéo livrée (cf.
   * échange du 21/09/2026 : ajouter un vrai 3e chapitre personnalisable
   * toucherait le webhook Stripe et la structure figée à 2 chapitres de
   * chaque projet — trop risqué pour ce besoin). Réutilise le mécanisme
   * `heroCustomCards` déjà en production pour les faire-part sur mesure
   * (cf. StudioPanel.tsx::CustomCardsEditor, FairePart.tsx `customChapters`
   * — rendu SANS condition sur le produit, donc directement réutilisable
   * ici sans toucher FairePart.tsx).
   */
  extraCards: HeroCustomCard[]
  /**
   * 3e bloc — la date, indépendant du bloc "prénoms" (cf. échange du
   * 21/09/2026 : "je souhaite ajouter un bloc date indépendant"). `false`
   * par défaut = comportement historique STRICTEMENT inchangé (la date
   * reste affichée SOUS les prénoms, cf. `subLines` du chapitre 2) — tant
   * qu'un admin n'active pas explicitement ce bloc pour un modèle donné,
   * aucun projet existant ni nouveau n'est affecté. Une fois activé,
   * `subLines` disparaît du chapitre 2 : la date ne vit plus QUE dans ce
   * nouveau bloc (jamais les deux à la fois, cf. applyOverride/
   * buildFulfillmentData plus bas).
   *
   * Techniquement porté par une carte `heroCustomCards` de type `kind:
   * 'date'` plutôt que par un vrai 3e élément du tuple `heroChapters` — cf.
   * doc de `HeroCustomCard.kind` (bespokePalette.ts) : ce tuple est figé à
   * 2 éléments pour un Save the Date (webhook Stripe, `expectedChapterCount`
   * dans FairePart.tsx) et volontairement jamais retouché, contrairement à
   * `heroCustomCards`, une colonne JSONB flexible déjà réutilisée pour les
   * "blocs supplémentaires" ci-dessus.
   */
  dateBlockEnabled: boolean
  /**
   * Ne pas afficher la date du tout — ni sous les prénoms, ni dans le 3e bloc
   * (cf. échange du 11/10/2026 : « l'option de la faire apparaître sous les
   * prénoms ou pas »). Prime sur `dateBlockEnabled`. Facultatif : absent des
   * réglages enregistrés avant ce jour, et absent = date affichée, donc aucun
   * modèle déjà réglé ne change. Côté vraie commande, voyage jusqu'à la page
   * par `palette.stdNamesHideDate` (cf. buildFulfillmentData).
   */
  dateHidden?: boolean
  dateBlockFromSec: number
  dateBlockToSec: number
  dateBlockPosition: HeroVerticalAlign
  /** Vide = couleur du thème (même convention que chapter1TextColor/chapter2TextColor). */
  dateBlockTextColor: string
  /** cf. doc de TemplateHeroChapter.fontId/textAnimation/bold — vide/false = réglage hero-wide. Ajoutés le 21/09/2026 (2e vague). */
  dateBlockFontId: string
  dateBlockTextAnimation: string
  dateBlockBold: boolean
  /** cf. doc de TemplateHeroChapter.titleSize/cardFrame/cardBgOverride — vide = 'md'/aucun cadre/fond du thème. Ajoutés le 23/09/2026, mêmes champs que chapter1/chapter2. */
  dateBlockTitleSize: string
  dateBlockCardFrame: string
  dateBlockCardBg: string
  /**
   * Style d'affichage de la date du mariage (jour de la semaine, majuscules,
   * numérique avec points...) — bibliothèque HERO_DATE_FORMATS (cf.
   * src/components/hero-scrub/heroDecor.ts), ajoutée le 23/09/2026. Vide/id
   * inconnu = format historique inchangé ("12 juin 2027"). Un seul réglage
   * par modèle (pas par bloc) : s'applique partout où la vraie date du
   * client est affichée pour une commande passée sur ce modèle (sous les
   * prénoms par défaut, ou dans le 3e bloc si `dateBlockEnabled`) — cf.
   * `buildFulfillmentData` plus bas, qui le pose sur `palette.stdDateFormat`.
   * N'affecte PAS la page d'aperçu générique (`applyOverride`), qui reste
   * pilotée par `exampleDate` en texte libre.
   */
  dateFormat: string
  /**
   * Bloc « Logo » : monogramme des initiales des mariés (cf.
   * HERO_MONOGRAM_LAYOUTS, src/components/hero-scrub/heroDecor.ts). Désactivé
   * par défaut — aucun modèle existant n'est affecté. Les initiales viennent
   * des prénoms du client (questionnaire), jamais de ces réglages. Ajoutés
   * le 26/09/2026.
   */
  monogramEnabled: boolean
  monogramFromSec: number
  monogramToSec: number
  monogramPosition: HeroVerticalAlign
  monogramLayout: string
  monogramFontId: string
  /** Couleur des lettres / des filets et de l'esperluette / du sceau (mise en page « wax ») — vide = thème. */
  monogramColor: string
  monogramAccent: string
  monogramSealColor: string
  /** Forme du sceau (cf. HERO_SEAL_SHAPES) — vide = 'classic'. Ajouté le 28/09/2026. */
  monogramSealShape: string
  /** Couleur du 2e liseré (monogramSealShape 'double' uniquement) — vide = couleur du sceau. Ajouté le 28/09/2026. */
  monogramSealColor2: string
  /** 'sm'/'md'/'lg' — vide = 'md'. */
  monogramSize: string
  monogramCardBg: string
  monogramCardFrame: string
  monogramTextAnimation: string
}

const THE_RING_THEME: HeroTheme = {
  id: 'the-ring',
  label: 'The Ring',
  colorScheme: 'light',
  frameBg: '#EFE5D3',
  pageBg: '#F8F2E6',
  vignette: 'linear-gradient(180deg, rgba(248,242,230,0.10) 0%, rgba(248,242,230,0) 40%, rgba(248,242,230,0.60) 100%)',
  accent: '#A8812F',
  textPrimary: '#34401F',
  textSecondary: '#6B6A45',
  cardBg: 'rgba(248, 242, 230, 0.80)',
  cardBorder: 'rgba(168, 129, 47, 0.28)',
  cardShadow: '0 24px 60px rgba(52, 64, 31, 0.18)',
  dotInactive: 'rgba(52, 64, 31, 0.14)',
}

const RECEPTION_ROOM_THEME: HeroTheme = {
  id: 'reception-room',
  label: 'Reception Room',
  colorScheme: 'light',
  frameBg: '#EFE3D0',
  pageBg: '#FAF4EA',
  vignette: 'linear-gradient(180deg, rgba(250,244,234,0.10) 0%, rgba(250,244,234,0) 40%, rgba(250,244,234,0.62) 100%)',
  accent: '#B58F4C',
  textPrimary: '#4A3822',
  textSecondary: '#8A7253',
  cardBg: 'rgba(250, 244, 234, 0.80)',
  cardBorder: 'rgba(181, 143, 76, 0.28)',
  cardShadow: '0 24px 60px rgba(74, 56, 34, 0.18)',
  dotInactive: 'rgba(74, 56, 34, 0.14)',
}

const BLACK_AND_WHITE_THEME: HeroTheme = {
  id: 'black-and-white',
  label: 'Black & White',
  colorScheme: 'dark',
  frameBg: '#0C0C0D',
  pageBg: '#0A0A0B',
  vignette: 'linear-gradient(180deg, rgba(10,10,11,0.18) 0%, rgba(10,10,11,0.04) 40%, rgba(10,10,11,0.82) 100%)',
  accent: '#CFCFCF',
  textPrimary: '#F4F4F2',
  textSecondary: '#B5B5B2',
  cardBg: 'rgba(10, 10, 11, 0.55)',
  cardBorder: 'rgba(244, 244, 242, 0.22)',
  cardShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
  dotInactive: 'rgba(244, 244, 242, 0.14)',
}

// Couple d'exemple repris à l'identique du reste du site (récap /commander,
// URL de démonstration) — jamais un vrai client, toujours "Anna & Théo".
const EXAMPLE_NAMES = 'Anna & Théo'
const EXAMPLE_DATE = '12 juin 2027'

export const SAVE_THE_DATE_TEMPLATES: SaveTheDateTemplate[] = [
  {
    slug: 'red-door',
    name: 'Red Door',
    tagline: 'Grandeur, dorures et pétales de rose.',
    description:
      "Une porte sculptée s'ouvre sur un salon de réception habillé de roses rouges et de lumières chaudes — un montage opulent, pensé pour une annonce qui marque les esprits.",
    theme: RED_DOOR_THEME,
    // Remplacée le 13/09/2026 par un montage V2 (24,53 s, plus court que
    // l'original 27,9 s) — mêmes fractions [0.8,0.9]/[0.9,1] pour les
    // chapitres (indépendantes de la durée, cf. doc de ces champs) :
    // structure du montage inchangée (porte → miroir "Save the Date" à
    // mi-parcours → salon de réception jusqu'à la fin), donc pas de
    // recalage nécessaire.
    frames: { baseUrl: '/red-door-frames/', count: 294, fps: 12 },
    desktopSrc: '/red-door.mp4',
    cardVideoSrc: '/red-door-card.mp4',
    posterSrc: '/red-door-frames/00001.jpg',
    chapters: [
      {
        id: 0,
        kind: 'text',
        from: 0.8,
        to: 0.9,
        segments: [{ text: 'Save the date' }],
        titleSize: 'lg',
        verticalAlign: 'bottom',
      },
      {
        id: 1,
        kind: 'text',
        from: 0.9,
        to: 1,
        segments: nameSegments(EXAMPLE_NAMES),
        fitOneLine: true,
        rule: true,
        subLines: [EXAMPLE_DATE],
        subSize: 'md',
        verticalAlign: 'bottom',
      },
    ],
  },
  {
    slug: 'parchemin-blanc',
    name: 'Parchemin Blanc',
    tagline: 'Un rouleau scellé, satin blanc et dorures.',
    description:
      "Un parchemin scellé d'un sceau cœur doré se déroule sur satin blanc pour révéler l'annonce, avant de se refermer sur deux alliances parmi les pétales — un montage clair et délicat, tout en dorures.",
    theme: PARCHEMIN_BLANC_THEME,
    frames: { baseUrl: '/parchemin-blanc-frames/', count: 376, fps: 12 },
    desktopSrc: '/parchemin-blanc.mp4',
    cardVideoSrc: '/parchemin-blanc-card.mp4',
    posterSrc: '/parchemin-blanc-frames/00001.jpg',
    chapters: [
      {
        id: 0,
        kind: 'text',
        from: 0.8,
        to: 0.9,
        segments: [{ text: 'Save the date' }],
        titleSize: 'lg',
        verticalAlign: 'bottom',
      },
      {
        id: 1,
        kind: 'text',
        from: 0.9,
        to: 1,
        segments: nameSegments(EXAMPLE_NAMES),
        fitOneLine: true,
        rule: true,
        subLines: [EXAMPLE_DATE],
        subSize: 'md',
        verticalAlign: 'bottom',
      },
    ],
  },
  {
    slug: 'parchemin-rose',
    name: 'Parchemin Rose',
    tagline: 'Un rouleau scellé, satin rose gold et coucher de soleil.',
    description:
      "Un parchemin scellé d'un sceau couronne doré se déroule sur satin rose gold pour révéler l'annonce, puis s'efface en poussière dorée sur des roses crème et deux alliances ; la caméra plonge dans un pétale et ressort au coucher du soleil, sur les mariés réunis sous l'arche de fleurs.",
    theme: PARCHEMIN_ROSE_THEME,
    // Montage « Parchemin Rose Gold » du 11/10/2026 (42,8 s), qui remplace celui de septembre
    // (29 s). Il contient « Save the Date » écrit sur le parchemin (≈ 12–19 s), comme Parchemin
    // Blanc. Les blocs par défaut se posent EN HAUT, dans le ciel vide de la scène finale au
    // coucher du soleil (≈ 34–43 s) — en bas, l'allée et les chaises sont trop chargées.
    // Remplacé le 26/10/2026 par le montage « parchemin rose def » (39,8 s, même déroulé).
    frames: { baseUrl: '/parchemin-rose-frames/', count: 477, fps: 12 },
    desktopSrc: '/parchemin-rose.mp4',
    cardVideoSrc: '/parchemin-rose-card.mp4',
    posterSrc: '/parchemin-rose-frames/00001.jpg',
    chapters: [
      {
        id: 0,
        kind: 'text',
        from: 0.8,
        to: 0.9,
        segments: [{ text: 'Save the date' }],
        // 'sm' : carte plus compacte, qui reste au-dessus de l'arche de fleurs. En 'lg' ou 'md',
        // elle descendait jusque sur l'arche.
        titleSize: 'sm',
        verticalAlign: 'top',
      },
      {
        id: 1,
        kind: 'text',
        from: 0.9,
        to: 1,
        segments: nameSegments(EXAMPLE_NAMES),
        fitOneLine: true,
        rule: true,
        subLines: [EXAMPLE_DATE],
        subSize: 'md',
        verticalAlign: 'top',
      },
    ],
  },
  {
    slug: 'allee-des-roses',
    name: 'Allée des Roses',
    tagline: 'Une porte, une pluie de pétales, et le chemin jusqu\'à vous.',
    description:
      "Une porte rouge sculptée s'ouvre sur une pluie de pétales ; la caméra traverse de longs couloirs habillés de voilages et de bougies, plonge dans un pétale de rose, découvre les alliances et la pièce montée, puis s'arrête sur les mariés sous l'arche lumineuse — un montage immersif, sans coupure.",
    theme: ALLEE_DES_ROSES_THEME,
    // Montage du 11/10/2026 (44 s, aucun texte incrusté). Moments sans élément, prévus pour les textes :
    // miroir 0,25–0,31 · couloir aux voilages 0,38–0,455 · couloir des alliances 0,61–0,655 ·
    // arche lumineuse 0,77–0,81 · couple 0,91–1. Les deux blocs par défaut se posent sur les deux
    // derniers (cf. LISEZMOI du montage pour le détail seconde par seconde).
    frames: { baseUrl: '/allee-des-roses-frames/', count: 528, fps: 12 },
    desktopSrc: '/allee-des-roses.mp4',
    cardVideoSrc: '/allee-des-roses-card.mp4',
    posterSrc: '/allee-des-roses-frames/00001.jpg',
    // Couloir aux voilages → le pétale arrive, plongée, recul jusqu'aux alliances.
    cardPreview: { fromSec: 19.6, posterSrc: '/allee-des-roses-frames/00236.jpg' },
    chapters: [
      {
        id: 0,
        kind: 'text',
        from: 0.765,
        to: 0.83,
        segments: [{ text: 'Save the date' }],
        titleSize: 'lg',
        verticalAlign: 'middle',
      },
      {
        id: 1,
        kind: 'text',
        from: 0.9,
        to: 1,
        segments: nameSegments(EXAMPLE_NAMES),
        fitOneLine: true,
        rule: true,
        subLines: [EXAMPLE_DATE],
        subSize: 'md',
        verticalAlign: 'bottom',
      },
    ],
  },
  {
    slug: 'the-ring',
    name: 'The Ring',
    tagline: 'Une alliance qui se dresse, et tout commence.',
    description:
      "Une enveloppe vert olive nouée d'un ruban s'ouvre sur une alliance qui se dresse sur un sol crème, parsemé de pétales ; la caméra plonge dans l'anneau d'or, puis se pose sur le coussin des alliances — un montage doré, sans texte incrusté.",
    theme: THE_RING_THEME,
    // Montage ajouté le 25/10/2026 (29 s, sans texte ni son). Moments dégagés : l'alliance dressée sur le sol crème 0,28–0,40 · le coussin des alliances, en haut de l'image, 0,88–1.
    frames: { baseUrl: '/the-ring-frames/', count: 353, fps: 12 },
    desktopSrc: '/the-ring.mp4',
    cardVideoSrc: '/the-ring-card.mp4',
    posterSrc: '/the-ring-frames/00001.jpg',
    cardPreview: { fromSec: 12.5, posterSrc: '/the-ring-frames/00151.jpg' },
    chapters: [
      {
        id: 0,
        kind: 'text',
        from: 0.28,
        to: 0.4,
        segments: [{ text: 'Save the date' }],
        titleSize: 'lg',
        verticalAlign: 'top',
      },
      {
        id: 1,
        kind: 'text',
        from: 0.88,
        to: 1,
        segments: nameSegments(EXAMPLE_NAMES),
        fitOneLine: true,
        rule: true,
        subLines: [EXAMPLE_DATE],
        subSize: 'md',
        verticalAlign: 'top',
      },
    ],
  },
  {
    slug: 'reception-room',
    name: 'Reception Room',
    tagline: 'Une salle de réception, et vos invités déjà dedans.',
    description:
      "La caméra écarte des voilages dorés et entre dans une immense salle de réception crème et or : colonnes, tables dressées, bouquets de fleurs blanches, jusqu'à l'autel fleuri au fond de la nef — un travelling immersif, sans coupure.",
    theme: RECEPTION_ROOM_THEME,
    // Montage ajouté le 25/10/2026 (22,5 s utiles, coupé avant le fondu au noir de fin ; sans texte ni son). Moments dégagés : les voilages 0,04–0,16 · le sol de la nef, en bas de l'image, 0,88–1.
    frames: { baseUrl: '/reception-room-frames/', count: 270, fps: 12 },
    desktopSrc: '/reception-room.mp4',
    cardVideoSrc: '/reception-room-card.mp4',
    posterSrc: '/reception-room-frames/00001.jpg',
    cardPreview: { fromSec: 5.5, posterSrc: '/reception-room-frames/00070.jpg' },
    chapters: [
      {
        id: 0,
        kind: 'text',
        from: 0.04,
        to: 0.16,
        segments: [{ text: 'Save the date' }],
        titleSize: 'lg',
        verticalAlign: 'middle',
      },
      {
        id: 1,
        kind: 'text',
        from: 0.88,
        to: 1,
        segments: nameSegments(EXAMPLE_NAMES),
        fitOneLine: true,
        rule: true,
        subLines: [EXAMPLE_DATE],
        subSize: 'md',
        verticalAlign: 'bottom',
      },
    ],
  },
  {
    slug: 'black-and-white',
    name: 'Black & White',
    tagline: 'En noir et blanc, rien que vous deux.',
    description:
      "Des portes sombres s'ouvrent sur un rai de lumière ; deux mains se cherchent, s'enlacent, une bague accroche la lumière, puis le couple se retrouve, vu de dos — un film en noir et blanc, intime et intemporel, sans texte incrusté.",
    theme: BLACK_AND_WHITE_THEME,
    // Montage ajouté le 25/10/2026 (27,5 s utiles, coupé avant le fondu au noir de fin ; sans texte ni son). Moments dégagés : les portes sombres 0,03–0,12 · le costume du marié, en bas de l'image, 0,90–1.
    frames: { baseUrl: '/black-and-white-frames/', count: 330, fps: 12 },
    desktopSrc: '/black-and-white.mp4',
    cardVideoSrc: '/black-and-white-card.mp4',
    posterSrc: '/black-and-white-frames/00001.jpg',
    cardPreview: { fromSec: 10.5, posterSrc: '/black-and-white-frames/00139.jpg' },
    chapters: [
      {
        id: 0,
        kind: 'text',
        from: 0.03,
        to: 0.12,
        segments: [{ text: 'Save the date' }],
        titleSize: 'lg',
        verticalAlign: 'middle',
      },
      {
        id: 1,
        kind: 'text',
        from: 0.9,
        to: 1,
        segments: nameSegments(EXAMPLE_NAMES),
        fitOneLine: true,
        rule: true,
        subLines: [EXAMPLE_DATE],
        subSize: 'md',
        verticalAlign: 'bottom',
      },
    ],
  },
]

export function getSaveTheDateTemplate(slug: string | undefined): SaveTheDateTemplate | undefined {
  return SAVE_THE_DATE_TEMPLATES.find((t) => t.slug === slug)
}

/** Durée totale du montage, en secondes — dérivée de la séquence de frames (count/fps), jamais stockée séparément (une seule source de vérité). */
export function templateDurationSec(template: SaveTheDateTemplate): number {
  return template.frames.count / template.frames.fps
}

/**
 * "Anna & Théo" → segments HeroChapter, accent sur le séparateur — même
 * découpage que pour un vrai projet (cf. FairePart.tsx). Repli sur un seul
 * segment si le texte ne contient ni "&" ni "et".
 */
function nameSegments(names: string): { text: string; accent?: boolean }[] {
  const parts = names.split(/\s+(&|et)\s+/i)
  return parts.length === 3 ? [{ text: parts[0] }, { text: parts[1], accent: true }, { text: parts[2] }] : [{ text: names }]
}

/**
 * Texte libre de l'admin (chapter1Text) → segments + segmentLayout — un
 * retour à la ligne tapé dans le champ = une ligne forcée à l'affichage
 * (cf. échange du 21/09/2026, "texte écrit sur 1, 2 ou 3 lignes"). 1 seule
 * ligne restante = comportement historique inchangé (un seul segment, pas
 * de `segmentLayout`, le texte s'enchaîne/retombe naturellement selon la
 * largeur). Lignes vides filtrées (un admin qui appuie sur Entrée deux fois
 * par erreur ne doit pas se retrouver avec une ligne fantôme).
 */
function splitLines(text: string): Pick<TemplateHeroChapter, 'segments' | 'segmentLayout'> {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (lines.length <= 1) return { segments: [{ text: lines[0] ?? text }] }
  return { segments: lines.map((l) => ({ text: l })), segmentLayout: 'stack' }
}

/** `extraCards` (admin, généraliste) → chapitres additionnels, même conversion que `customChapters` dans FairePart.tsx (secondes → ratio [0,1], `lead` = paragraphe libre). Id décalé à 1000+ pour ne jamais entrer en collision avec les chapitres fixes 0/1, même règle que FairePart.tsx. */
function extraCardsToChapters(cards: HeroCustomCard[], duration: number, names: string): TemplateHeroChapter[] {
  const ratio = (sec: number) => Math.min(1, Math.max(0, sec / duration))
  const [iniA, iniB] = initialsOf(names)
  const [nameA, nameB] = (() => {
    const parts = names.split(/\s+(?:&|et)\s+/i)
    return parts.length >= 2 ? [parts[0].trim(), parts[parts.length - 1].trim()] : [names.trim(), '']
  })()
  return cards.map((card, i) => ({
    id: 1000 + i,
    kind: 'text' as const,
    from: ratio(card.fromSec),
    to: ratio(card.toSec),
    // Compte à rebours (cf. HeroCustomCard.kind) : `text` n'est qu'un
    // placeholder, la date visée est celle du couple d'exemple de cette page
    // d'aperçu générique (12 juin 2027, cf. EXAMPLE_DATE).
    lead: card.kind === 'countdown' || card.kind === 'programme' || card.kind === 'scene' ? undefined : card.text,
    // Scène : les prénoms/initiales/date viennent du couple d'exemple de
    // cette page d'aperçu générique (cf. EXAMPLE_NAMES/EXAMPLE_DATE), jamais
    // des champs saisis — même règle qu'au rendu d'un vrai projet.
    scene:
      card.kind === 'scene' && card.sceneId
        ? {
            id: card.sceneId,
            kicker: card.sceneKicker,
            title: card.sceneTitle,
            subtitle: card.sceneSubtitle,
            extra: card.sceneExtra,
            items: card.sceneItems,
            colors: card.sceneColors,
            image: card.sceneImage,
            a: nameA,
            b: nameB,
            initials: `${iniA}${iniB}`,
            dateShort: EXAMPLE_DATE,
            dateNumeric: '12 · 06 · 2027',
            dateIso: '2027-06-12T00:00:00',
          }
        : undefined,
    countdown: card.kind === 'countdown' ? { style: card.countdownStyle || 'boxes', targetIso: '2027-06-12T00:00:00' } : undefined,
    verticalAlign: card.position,
    fontId: card.fontId || undefined,
    textAnimation: card.textAnimation || undefined,
    bold: card.bold,
    // Couleur/taille/cadre/fond propres à CETTE carte — mêmes champs que
    // chapter1/chapter2/dateBlock (cf. échange du 23/09/2026, "pouvoir tout
    // gérer comme pour les autres blocs"). `textColorOverride` manquait ici
    // avant cette date : la couleur réglée dans l'admin n'avait jamais
    // d'effet sur cette page d'aperçu générique — corrigé au passage.
    textColorOverride: card.textColor || undefined,
    titleSize: (card.titleSize || undefined) as TemplateHeroChapter['titleSize'],
    cardFrame: card.cardFrame || undefined,
    frameColorOverride: card.cardFrameColor || undefined,
    cardBgOverride: card.cardBg || undefined,
  }))
}

/** Initiales de « Prénom & Prénom » (repli : 2 premiers mots) — même règle que monogramInitials (heroDecor.ts, côté client). */
function initialsOf(names: string): [string, string] {
  const up = (s: string | undefined) => (s ? s.trim().charAt(0).toLocaleUpperCase('fr-FR') : '')
  const parts = names.split(/\s+(?:&|et)\s+/i)
  if (parts.length >= 2) return [up(parts[0]), up(parts[parts.length - 1])]
  const words = names.trim().split(/\s+/)
  return [up(words[0]), up(words[1])]
}

/** Override "vide" (mêmes valeurs que les défauts codés en dur ci-dessus) — état initial du formulaire admin pour un modèle sans surcharge enregistrée. */
export function defaultOverrideFor(template: SaveTheDateTemplate): SaveTheDateTemplateOverride {
  const duration = templateDurationSec(template)
  const [ch1, ch2] = template.chapters
  return {
    slug: template.slug,
    name: template.name,
    tagline: template.tagline,
    description: template.description,
    chapter1Text: ch1?.segments?.[0]?.text ?? 'Save the date',
    chapter1FromSec: Math.round((ch1?.from ?? 0.8) * duration * 10) / 10,
    chapter1ToSec: Math.round((ch1?.to ?? 0.9) * duration * 10) / 10,
    chapter1Position: ch1?.verticalAlign ?? 'bottom',
    chapter1TextColor: ch1?.textColorOverride ?? '',
    chapter1CardBg: ch1?.cardBgOverride ?? '',
    chapter1TitleSize: ch1?.titleSize ?? 'lg',
    chapter1CardFrame: ch1?.cardFrame ?? '',
    chapter1FontId: ch1?.fontId ?? '',
    chapter1TextAnimation: ch1?.textAnimation ?? '',
    chapter1Bold: ch1?.bold ?? false,
    exampleNames: EXAMPLE_NAMES,
    exampleDate: EXAMPLE_DATE,
    chapter2FromSec: Math.round((ch2?.from ?? 0.9) * duration * 10) / 10,
    chapter2ToSec: Math.round((ch2?.to ?? 1) * duration * 10) / 10,
    chapter2Position: ch2?.verticalAlign ?? 'bottom',
    chapter2TextColor: ch2?.textColorOverride ?? '',
    chapter2CardBg: ch2?.cardBgOverride ?? '',
    chapter2AccentColor: ch2?.accentColorOverride ?? '',
    chapter2CardFrame: ch2?.cardFrame ?? '',
    chapter2FontId: ch2?.fontId ?? '',
    chapter2TextAnimation: ch2?.textAnimation ?? '',
    chapter2Bold: ch2?.bold ?? false,
    chapter2TitleSize: ch2?.titleSize ?? '',
    chapter2NamesLayout: 'ligne',
    chapter2NamesFamily: '',
    chapter2NamesVerb: '',
    overlayGraphic: template.overlayGraphic ?? '',
    fontId: template.fontId ?? '',
    textAnimation: template.textAnimation ?? '',
    filter: template.filter ?? '',
    extraCards: [],
    // Désactivé par défaut — cf. doc du champ sur SaveTheDateTemplateOverride.
    dateBlockEnabled: false,
    dateHidden: false,
    dateBlockFromSec: Math.round((ch2?.to ?? 1) * duration * 10) / 10,
    dateBlockToSec: Math.round(duration * 10) / 10,
    dateBlockPosition: 'bottom',
    dateBlockTextColor: '',
    dateBlockFontId: '',
    dateBlockTextAnimation: '',
    dateBlockBold: false,
    dateBlockTitleSize: '',
    dateBlockCardFrame: '',
    dateBlockCardBg: '',
    dateFormat: '',
    monogramEnabled: false,
    monogramFromSec: Math.round((ch2?.to ?? 1) * duration * 10) / 10,
    monogramToSec: Math.round(duration * 10) / 10,
    monogramPosition: 'middle',
    monogramLayout: 'circle',
    monogramFontId: 'great-vibes',
    monogramColor: '',
    monogramAccent: '',
    monogramSealColor: '#8c1d24',
    monogramSealShape: 'classic',
    monogramSealColor2: '',
    monogramSize: '',
    monogramCardBg: 'none',
    monogramCardFrame: '',
    monogramTextAnimation: '',
  }
}

/** Fusionne le modèle codé en dur avec sa surcharge admin (si présente) — vidéo/frames/thème ne viennent jamais de la surcharge. Pour la page d'aperçu générique (couple d'exemple), PAS pour une vraie commande (cf. buildFulfillmentData). */
export function applyOverride(template: SaveTheDateTemplate, override: SaveTheDateTemplateOverride | undefined): SaveTheDateTemplate {
  if (!override) return template
  const duration = templateDurationSec(template)
  const ratio = (sec: number) => Math.min(1, Math.max(0, sec / duration))
  return {
    ...template,
    name: override.name || template.name,
    tagline: override.tagline || template.tagline,
    description: override.description || template.description,
    overlayGraphic: override.overlayGraphic || undefined,
    fontId: override.fontId || undefined,
    textAnimation: override.textAnimation || undefined,
    filter: override.filter || undefined,
    chapters: [
      {
        id: 0,
        kind: 'text',
        from: ratio(override.chapter1FromSec),
        to: ratio(override.chapter1ToSec),
        ...splitLines(override.chapter1Text || 'Save the date'),
        titleSize: (override.chapter1TitleSize || 'lg') as TemplateHeroChapter['titleSize'],
        verticalAlign: override.chapter1Position,
        textColorOverride: override.chapter1TextColor || undefined,
        cardBgOverride: override.chapter1CardBg || undefined,
        cardFrame: override.chapter1CardFrame || undefined,
        frameColorOverride: override.chapter1FrameColor || undefined,
        fontId: override.chapter1FontId || undefined,
        textAnimation: override.chapter1TextAnimation || undefined,
        bold: override.chapter1Bold,
      },
      {
        id: 1,
        kind: 'text',
        from: ratio(override.chapter2FromSec),
        to: ratio(override.chapter2ToSec),
        segments: nameSegments(override.exampleNames || EXAMPLE_NAMES),
        fitOneLine: true,
        rule: true,
        // La date ne vit sous les prénoms QUE si elle n'est ni masquée ni
        // déplacée dans le bloc indépendant — jamais les deux à la fois, cf.
        // doc de dateBlockEnabled/dateHidden sur SaveTheDateTemplateOverride.
        subLines: override.dateBlockEnabled || override.dateHidden ? undefined : [override.exampleDate || EXAMPLE_DATE],
        subSize: 'md',
        verticalAlign: override.chapter2Position,
        textColorOverride: override.chapter2TextColor || undefined,
        cardBgOverride: override.chapter2CardBg || undefined,
        accentColorOverride: override.chapter2AccentColor || undefined,
        cardFrame: override.chapter2CardFrame || undefined,
        frameColorOverride: override.chapter2FrameColor || undefined,
        fontId: override.chapter2FontId || undefined,
        textAnimation: override.chapter2TextAnimation || undefined,
        bold: override.chapter2Bold,
        titleSize: (override.chapter2TitleSize || undefined) as TemplateHeroChapter['titleSize'],
        dateFormatId: override.dateFormat || undefined,
        dateSlot: 'sub',
        // Mise en page des prénoms — seul l'identifiant voyage jusqu'ici : le
        // bloc `names` est construit côté client (resolveDateFormatsInChapters,
        // heroDecor.ts), ce fichier ne pouvant pas importer src/.
        namesLayout: override.chapter2NamesLayout || undefined,
        namesFamily: override.chapter2NamesFamily || undefined,
        namesVerb: override.chapter2NamesVerb || undefined,
      },
      ...(override.dateBlockEnabled && !override.dateHidden
        ? [
            {
              id: 2,
              kind: 'text' as const,
              from: ratio(override.dateBlockFromSec),
              to: ratio(override.dateBlockToSec),
              segments: [{ text: override.exampleDate || EXAMPLE_DATE }],
              titleSize: (override.dateBlockTitleSize || 'md') as TemplateHeroChapter['titleSize'],
              verticalAlign: override.dateBlockPosition,
              textColorOverride: override.dateBlockTextColor || undefined,
              cardBgOverride: override.dateBlockCardBg || undefined,
              cardFrame: override.dateBlockCardFrame || undefined,
              frameColorOverride: override.dateBlockFrameColor || undefined,
              fontId: override.dateBlockFontId || undefined,
              textAnimation: override.dateBlockTextAnimation || undefined,
              bold: override.dateBlockBold,
              dateFormatId: override.dateFormat || undefined,
              dateSlot: 'block' as const,
            },
          ]
        : []),
      ...(override.monogramEnabled
        ? [
            (() => {
              const [a, b] = initialsOf(override.exampleNames || EXAMPLE_NAMES)
              return {
                id: 3,
                kind: 'text' as const,
                from: ratio(override.monogramFromSec),
                to: ratio(override.monogramToSec),
                verticalAlign: override.monogramPosition,
                titleSize: (override.monogramSize || undefined) as TemplateHeroChapter['titleSize'],
                textColorOverride: override.monogramColor || undefined,
                cardBgOverride: override.monogramCardBg || undefined,
                cardFrame: override.monogramCardFrame || undefined,
                frameColorOverride: override.monogramFrameColor || undefined,
                fontId: override.monogramFontId || undefined,
                textAnimation: override.monogramTextAnimation || undefined,
                monogram: {
                  layout: override.monogramLayout || 'circle',
                  a,
                  b,
                  accent: override.monogramAccent,
                  sealColor: override.monogramSealColor,
                  sealShape: override.monogramSealShape || 'classic',
                  sealColor2: override.monogramSealColor2,
                  dateShort: override.exampleDate || EXAMPLE_DATE,
                  dateNumeric: '12 · 06 · 2027',
                },
              }
            })(),
          ]
        : []),
      ...extraCardsToChapters(override.extraCards ?? [], duration, override.exampleNames || EXAMPLE_NAMES),
    ],
  }
}

/** Tableau brut (`site_settings` value) → overrides valides indexés par slug — tolère un JSON mal formé (règle "sans casser l'affichage public" déjà appliquée ailleurs dans le projet aux réglages venant de la base). */
export function parseTemplateOverrides(raw: unknown): Record<string, SaveTheDateTemplateOverride> {
  if (!Array.isArray(raw)) return {}
  const out: Record<string, SaveTheDateTemplateOverride> = {}
  for (const item of raw) {
    if (item && typeof item === 'object' && typeof (item as { slug?: unknown }).slug === 'string') {
      out[(item as SaveTheDateTemplateOverride).slug] = item as SaveTheDateTemplateOverride
    }
  }
  return out
}

/** Modèle unique, surcharge admin appliquée si présente pour ce slug — page d'aperçu générique. */
export function resolveSaveTheDateTemplate(
  slug: string | undefined,
  overrides: Record<string, SaveTheDateTemplateOverride>,
): SaveTheDateTemplate | undefined {
  const base = getSaveTheDateTemplate(slug)
  if (!base) return undefined
  return applyOverride(base, overrides[base.slug])
}

/** Tous les modèles, surcharges admin appliquées — pour la bibliothèque. */
export function resolveSaveTheDateTemplates(overrides: Record<string, SaveTheDateTemplateOverride>): SaveTheDateTemplate[] {
  return SAVE_THE_DATE_TEMPLATES.map((t) => applyOverride(t, overrides[t.slug]))
}

/**
 * Modèle + surcharge admin → contenu d'un VRAI projet (cf. doc en tête de
 * fichier) — appelée UNIQUEMENT côté serveur (webhook Stripe), une fois
 * une commande "sur un modèle" payée. Volontairement distincte
 * d'`applyOverride` : ne construit ni texte d'exemple ni HeroTheme complet
 * — seulement ce que project.palette/project.heroChapters attendent
 * réellement (cf. FairePart.tsx, `hasDarkBespokeBg`/`effectiveHeroTheme`).
 * Les vrais prénoms/la vraie date du client n'entrent PAS ici : ils vont
 * dans `questionnaires.answers["couple.prenoms"]`/`projects.weddingDate`,
 * lus par FairePart.tsx exactement comme pour un projet sur mesure.
 */
export function buildFulfillmentData(
  template: SaveTheDateTemplate,
  override: SaveTheDateTemplateOverride | undefined,
): {
  palette: Partial<BespokePaletteInput>
  heroChapters: [HeroChapterTiming, HeroChapterTiming]
  /** Blocs supplémentaires généralistes (cf. doc de `extraCards` sur SaveTheDateTemplateOverride) — réutilise heroCustomCards tel quel, aucun changement de FairePart.tsx nécessaire pour les rendre. */
  heroCustomCards: HeroCustomCard[]
  video: { url: string; posterUrl: string; frameBaseUrl: string; frameCount: number; frameFps: number }
} {
  const o = override ?? defaultOverrideFor(template)
  return {
    palette: {
      // Déclenche `hasDarkBespokeBg` dans FairePart.tsx → bascule
      // automatique sur le thème partagé "cinema" (sombre) + fond de page
      // — sans jamais toucher au catalogue de thèmes partagé.
      bg: template.theme.frameBg,
      // Texte du 1er bloc tel que réglé dans le modèle — jusqu'ici jamais
      // repris sur la commande, qui affichait toujours « Save the date ».
      stdSaveTheDateText: o.chapter1Text && o.chapter1Text !== 'Save the date' ? o.chapter1Text : '',
      stdSaveTheDateTextColor: o.chapter1TextColor || '',
      stdSaveTheDateCardBg: o.chapter1CardBg || '',
      stdSaveTheDateTitleSize: o.chapter1TitleSize || '',
      stdSaveTheDateCardFrame: o.chapter1CardFrame || '',
      stdSaveTheDateFrameColor: o.chapter1FrameColor || '',
      stdNamesDateTextColor: o.chapter2TextColor || '',
      stdNamesDateCardBg: o.chapter2CardBg || '',
      stdNamesDateAccentColor: o.chapter2AccentColor || '',
      stdNamesDateCardFrame: o.chapter2CardFrame || '',
      stdNamesDateFrameColor: o.chapter2FrameColor || '',
      stdSaveTheDateFontId: o.chapter1FontId || '',
      stdSaveTheDateTextAnimation: o.chapter1TextAnimation || '',
      stdSaveTheDateBold: o.chapter1Bold,
      stdNamesDateFontId: o.chapter2FontId || '',
      stdNamesDateTextAnimation: o.chapter2TextAnimation || '',
      stdNamesDateBold: o.chapter2Bold,
      stdNamesDateTitleSize: o.chapter2TitleSize || '',
      stdNamesLayout: o.chapter2NamesLayout || '',
      stdNamesFamily: o.chapter2NamesFamily || '',
      stdNamesVerb: o.chapter2NamesVerb || '',
      heroOverlayGraphic: o.overlayGraphic || '',
      heroFontId: o.fontId || '',
      heroTextAnimation: o.textAnimation || '',
      heroFilter: o.filter || '',
      stdDateFormat: o.dateFormat || '',
      stdNamesHideDate: !!o.dateHidden,
    },
    heroChapters: [
      { fromSec: o.chapter1FromSec, toSec: o.chapter1ToSec, position: o.chapter1Position },
      { fromSec: o.chapter2FromSec, toSec: o.chapter2ToSec, position: o.chapter2Position },
    ],
    // Bloc "date" indépendant (cf. doc de dateBlockEnabled) : une carte
    // heroCustomCards de plus, marquée kind:'date' — FairePart.tsx la
    // reconnaît pour (a) afficher la vraie date du client à sa place et
    // (b) ne plus la répéter sous les prénoms (chapitre 2). `text`
    // n'est qu'un placeholder, jamais affiché pour ce kind (cf. doc de
    // heroCustomCardSchema, bespokePalette.ts).
    heroCustomCards: [
      ...(o.extraCards ?? []),
      ...(o.dateBlockEnabled && !o.dateHidden
        ? [
            {
              ...blankHeroCustomCard('date-block', 'date', 'Date'),
              fromSec: o.dateBlockFromSec,
              toSec: o.dateBlockToSec,
              position: o.dateBlockPosition,
              textColor: o.dateBlockTextColor || '',
              fontId: o.dateBlockFontId || '',
              textAnimation: o.dateBlockTextAnimation || '',
              bold: o.dateBlockBold,
              titleSize: o.dateBlockTitleSize || '',
              cardFrame: o.dateBlockCardFrame || '',
              cardFrameColor: o.dateBlockFrameColor || '',
              cardBg: o.dateBlockCardBg || '',
            },
          ]
        : []),
      ...(o.monogramEnabled
        ? [
            {
              ...blankHeroCustomCard('monogram-block', 'monogram', 'Monogramme'),
              fromSec: o.monogramFromSec,
              toSec: o.monogramToSec,
              position: o.monogramPosition,
              textColor: o.monogramColor || '',
              fontId: o.monogramFontId || '',
              textAnimation: o.monogramTextAnimation || '',
              titleSize: o.monogramSize || '',
              cardFrame: o.monogramCardFrame || '',
              cardFrameColor: o.monogramFrameColor || '',
              cardBg: o.monogramCardBg || '',
              monogramLayout: o.monogramLayout || 'circle',
              monogramAccent: o.monogramAccent || '',
              sealColor: o.monogramSealColor || '',
              sealShape: o.monogramSealShape || 'classic',
              sealColor2: o.monogramSealColor2 || '',
            },
          ]
        : []),
    ],
    video: {
      url: template.desktopSrc,
      posterUrl: template.posterSrc,
      frameBaseUrl: template.frames.baseUrl,
      frameCount: template.frames.count,
      frameFps: template.frames.fps,
    },
  }
}
