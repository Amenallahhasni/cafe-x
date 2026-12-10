/* ============================================================
   site.config.ts — single source of truth for the client site.
   For a new client: edit brand, contact, nav links and hero
   slides here. All user-facing strings support en / fr / ar.
   ============================================================ */

export type Locale = "en" | "fr" | "ar";
export const LOCALES: Locale[] = ["en", "fr", "ar"];
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", fr: "Français", ar: "العربية" };

export type Localized = Record<Locale, string>;

export const SITE = {
  name: "PROJECT", // rendered letter-spaced as the logo
  legalName: "PROJECT Café",
  phone: "+00 000 000 000",
  email: "hello@project-cafe.com",
  address: "12 Aroma Lane, Your City",
};

export type NavLink = { to: string; label: Localized; end?: boolean };

/* Header + full-height drawer links (order preserved) */
export const NAV_LINKS: NavLink[] = [
  { to: "/", label: { en: "Home", fr: "Accueil", ar: "الرئيسية" }, end: true },
  { to: "/reservation", label: { en: "Reservation", fr: "Réservation", ar: "الحجز" } },
  { to: "/location", label: { en: "Location", fr: "Nous trouver", ar: "الموقع" } },
  { to: "/reviews", label: { en: "Reviews", fr: "Avis", ar: "التقييمات" } },
  { to: "/contact", label: { en: "Contact us", fr: "Nous contacter", ar: "اتصل بنا" } },
  { to: "/about", label: { en: "About", fr: "À propos", ar: "من نحن" } },
];

export type HeroSlide = {
  image: string;
  alt: Localized;
  title: Localized;
  subtitle: Localized;
};

/* Hero slider: fullscreen, swipeable, autoplay. Images are real
   photographs (Unsplash) and stay identical across languages. */
export const HERO_SLIDES: HeroSlide[] = [
  {
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=75",
    alt: {
      en: "Freshly brewed coffee in a ceramic cup on a wooden table",
      fr: "Café fraîchement préparé dans une tasse en céramique sur une table en bois",
      ar: "قهوة طازجة في فنجان سيراميك على طاولة خشبية",
    },
    title: {
      en: "Where every cup tells a story",
      fr: "Chaque tasse raconte une histoire",
      ar: "كل فنجان يروي حكاية",
    },
    subtitle: {
      en: "Small-batch roasts, slow mornings, honest food.",
      fr: "Torréfaction artisanale, matins paisibles, cuisine sincère.",
      ar: "تحميص دفعات صغيرة، صباحات هادئة، وطعام صادق.",
    },
  },
  {
    image: "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=1600&q=75",
    alt: {
      en: "Warm café interior with wooden tables and morning light",
      fr: "Intérieur chaleureux du café : tables en bois et lumière du matin",
      ar: "أجواء المقهى الدافئة وطاولات خشبية تحت ضوء الصباح",
    },
    title: {
      en: "A home away from home",
      fr: "Une maison loin de chez vous",
      ar: "بيت بعيد عن بيتك",
    },
    subtitle: {
      en: "Forty-eight seats, warm light, and people who remember your name.",
      fr: "Quarante-huit places, lumière douce, et une équipe qui retient votre prénom.",
      ar: "ثمانية وأربعون مقعداً ونور دافئ وفريق يتذكر اسمك.",
    },
  },
  {
    image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=75",
    alt: {
      en: "Brunch dishes served on rustic plates",
      fr: "Plats de brunch servis sur des assiettes rustiques",
      ar: "أطباق الفطور تقدم في صحون تقليدية",
    },
    title: {
      en: "Slow mornings, honest food",
      fr: "Matins tranquilles, cuisine honnête",
      ar: "صباحات هادئة وطعام صادق",
    },
    subtitle: {
      en: "Baked at dawn, cooked to order, served with a smile.",
      fr: "Cuits à l'aube, préparés à la commande, servis avec le sourire.",
      ar: "مخبوز عند الفجر، مطبوخ حسب الطلب، ومقدّم بابتسامة.",
    },
  },
];

/* Hero CTA buttons — localized labels + routes */
export const HERO_CTAS: { to: string; kind: "primary" | "ghost"; label: Localized }[] = [
  { to: "/menu", kind: "primary", label: { en: "Browse the menu", fr: "Voir le menu", ar: "استعرض القائمة" } },
  { to: "/reservation", kind: "ghost", label: { en: "Reserve a table", fr: "Réserver une table", ar: "احجز طاولة" } },
];
