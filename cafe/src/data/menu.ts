/* ============================================================
   MASTER DATA — edit this file (and these values) per client site
   All photos are real photographs (Unsplash), verified accessible.
   ============================================================ */

import type { Locale } from "../config/site.config";

const U = (id: string, w = 640) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

export type DietTag = "vegetarian" | "vegan" | "gf" | "spicy" | "nuts";

export type MenuItem = {
  id: string;
  cat: "coffee" | "brunch" | "dessert";
  emoji: string;
  name: string; // master (English) copy — localized via MENU_I18N below
  desc: string;
  price: number;
  image: string;
  diet?: DietTag[];
};

/* Display order of categories on the menu page (top → bottom). */
export const CATEGORIES: MenuItem["cat"][] = ["coffee", "brunch", "dessert"];

/* Translations of item names & descriptions, keyed by item id.
   Locales without an entry fall back to the master English copy. */
export const MENU_I18N: Record<
  string,
  Partial<Record<Locale, { name: string; desc: string }>>
> = {
  c1: {
    fr: { name: "Espresso Signature", desc: "Assemblage maison, cacao & noisette grillée" },
    ar: { name: "إسبريسو التوقيع", desc: "خلطة البيت، كاكاو وبندق محمّص" },
  },
  c2: {
    fr: { name: "Flat White Velouté", desc: "Double shot, lait micro-moussé" },
    ar: { name: "فلات وايت مخملي", desc: "جرعة مزدوجة، حليب مبخّر ناعم" },
  },
  c3: {
    fr: { name: "Latte Miel-Caramel", desc: "Caramel maison, miel brut, fleur de sel" },
    ar: { name: "لاتيه العسل والكراميل", desc: "كراميل البيت، عسل طبيعي وملح البحر" },
  },
  c4: {
    fr: { name: "Cold Brew Tonic", desc: "Infusion 18 h, tonic aux agrumes, romarin" },
    ar: { name: "كولد برو تونيك", desc: "نقوع 18 ساعة، تونيك بالحمضيات وإكليل الجبل" },
  },
  c5: {
    fr: { name: "Filtré — Origine Unique", desc: "Ferme tournante, notes de dégustation au tableau" },
    ar: { name: "قهوة مقطّرة — مصدر واحد", desc: "مزرعة متغيرة، نوتات التذوق على اللوحة" },
  },
  c6: {
    fr: { name: "Mocha Project", desc: "Chocolat noir 70 %, espresso, nuage de crème" },
    ar: { name: "موكا بروجيكت", desc: "شوكولاتة داكنة 70٪، إسبريسو وغيمة من الكريمة" },
  },
  b1: {
    fr: { name: "Œufs Sunrise", desc: "Brouillés moelleux, pain au levain, beurre aux herbes" },
    ar: { name: "بيض الشروق", desc: "مخفوق ناعم، خبز مخمّر، وزبدة بالأعشاب" },
  },
  b2: {
    fr: { name: "Tartine Verte", desc: "Avocat écrasé, feta, piment croquant" },
    ar: { name: "توست أخضر", desc: "أفوكادو مهروس، فيتا وفلفل مقرمش" },
  },
  b3: {
    fr: { name: "Stack au Babeurre", desc: "Beurre de miel fouetté, érable, pacanes" },
    ar: { name: "بان كيك بالحليب المخيض", desc: "زبدة العسل المخفوقة، شراب القيقب والجوز" },
  },
  b4: {
    fr: { name: "Bowl du Jardin", desc: "Quinoa, courge rôtie, filet de tahini" },
    ar: { name: "سلطة الحديقة", desc: "كينوا، قرع مشوي وصلصة الطحينية" },
  },
  b5: {
    fr: { name: "Club du Café", desc: "Pain au levain, poulet grillé, aïoli, tomate" },
    ar: { name: "كلوب المقهى", desc: "خبز مخمّر، دجاج مشوي، أيولي وطماطم" },
  },
  b6: {
    fr: { name: "Croque Madame", desc: "Gruyère, béchamel, œuf au plat" },
    ar: { name: "كروك مدام", desc: "جبن غرويير، بشاميل وبيض مقلي" },
  },
  d1: {
    fr: { name: "Tarte Basque Brûlée", desc: "Dessus caramélisé, cœur coulant" },
    ar: { name: "تشيز كيك الباسك المحروق", desc: "سطح كراميلي وقلب سائل" },
  },
  d2: {
    fr: { name: "Croissant du Matin", desc: "Feuilletage 72 h, cuit à l'aube" },
    ar: { name: "كرواسان الصباح", desc: "عجين مورّق 72 ساعة، يُخبز عند الفجر" },
  },
  d3: {
    fr: { name: "Fondant au Chocolat", desc: "Cœur chaud, gelato à la vanille" },
    ar: { name: "فوندان الشوكولاتة", desc: "قلب ساخن وجيلاتو الفانيليا" },
  },
  d4: {
    fr: { name: "Gâteau Citron & Huile d'Olive", desc: "Mascarpone fouetté, zeste de citron" },
    ar: { name: "كيك الليمون بزيت الزيتون", desc: "ماسكاربوني مخفوق وقشر الليمون" },
  },
  d5: {
    fr: { name: "Cookies au Sel de Mer", desc: "Beurre noisette, éclats de chocolat noir" },
    ar: { name: "كوكيز بملح البحر", desc: "زبدة بندينو وقطع شوكولاتة داكنة" },
  },
  d6: {
    fr: { name: "Affogato", desc: "Gelato vanille noyé d'espresso" },
    ar: { name: "أفوغاتو", desc: "جيلاتو فانيليا يُغمر بالإسبريسو" },
  },
};

/* Resolve the display copy for an item in the active locale,
   falling back to the master English strings. */
export function localizedItem(m: MenuItem, locale: Locale): { name: string; desc: string } {
  const l = MENU_I18N[m.id]?.[locale];
  return { name: l?.name ?? m.name, desc: l?.desc ?? m.desc };
}

export const CAFE = {
  name: "PROJECT",
  tagline: "Specialty Coffee · Artisan Kitchen",
  address: "12 Aroma Lane, Your City",
  phone: "+00 000 000 000",
  email: "hello@project-cafe.com",
  hours: [
    { days: "Monday – Friday", time: "7:30 – 22:00" },
    { days: "Saturday – Sunday", time: "8:00 – 23:00" },
  ],
};

export const MENU: MenuItem[] = [
  { id: "c1", cat: "coffee", emoji: "☕", name: "Signature Espresso", desc: "In-house blend, cocoa & toasted hazelnut", price: 3.5, image: U("1510707577719-ae7c14805e3a"), diet: ["vegan"] },
  { id: "c2", cat: "coffee", emoji: "🥛", name: "Velvet Flat White", desc: "Double shot, silk-steamed milk", price: 4.2, image: U("1541167760496-1628856ab772"), diet: ["vegetarian"] },
  { id: "c3", cat: "coffee", emoji: "🍯", name: "Honey Caramel Latte", desc: "House caramel, raw honey, sea salt", price: 4.8, image: U("1578314675249-a6910f80cc4e"), diet: ["vegetarian"] },
  { id: "c4", cat: "coffee", emoji: "❄️", name: "Cold Brew Tonic", desc: "18-hr steep, citrus tonic, rosemary", price: 5.0, image: U("1461023058943-07fcbe16d735"), diet: ["vegan", "gf"] },
  { id: "c5", cat: "coffee", emoji: "🌰", name: "Pour Over — Single Origin", desc: "Rotating farm, tasting notes on the board", price: 5.5, image: U("1509042239860-f550ce710b93"), diet: ["vegan", "gf"] },
  { id: "c6", cat: "coffee", emoji: "🍫", name: "Mocha Project", desc: "70% dark chocolate, espresso, cream cloud", price: 5.2, image: U("1551024506-0bccd828d307"), diet: ["vegetarian"] },
  { id: "b1", cat: "brunch", emoji: "🍳", name: "Sunrise Eggs", desc: "Soft scrambled, sourdough, herb butter", price: 9.5, image: U("1510693206972-df098062cb71"), diet: ["vegetarian"] },
  { id: "b2", cat: "brunch", emoji: "🥑", name: "Green Toast", desc: "Smashed avocado, feta, chili crunch", price: 10.0, image: U("1482049016688-2d3e1b311543"), diet: ["vegetarian", "spicy"] },
  { id: "b3", cat: "brunch", emoji: "🥞", name: "Buttermilk Stack", desc: "Whipped honey butter, maple, pecans", price: 9.0, image: U("1484723091739-30a097e8f929"), diet: ["vegetarian", "nuts"] },
  { id: "b4", cat: "brunch", emoji: "🥗", name: "Garden Bowl", desc: "Quinoa, roast pumpkin, tahini drizzle", price: 11.0, image: U("1512621776951-a57141f2eefd"), diet: ["vegan", "gf"] },
  { id: "b5", cat: "brunch", emoji: "🥪", name: "Café Club", desc: "Sourdough, grilled chicken, aioli, tomato", price: 10.5, image: U("1541592106381-b31e9677c0e5") },
  { id: "b6", cat: "brunch", emoji: "🧀", name: "Croque Madame", desc: "Gruyère, béchamel, fried egg", price: 11.5, image: U("1493770348161-369560ae357d"), diet: ["vegetarian"] },
  { id: "d1", cat: "dessert", emoji: "🍰", name: "Burnt Basque Cheesecake", desc: "Caramelised top, molten centre", price: 6.5, image: U("1565958011703-44f9829ba187"), diet: ["vegetarian", "gf"] },
  { id: "d2", cat: "dessert", emoji: "🥐", name: "Morning Croissant", desc: "72-hr lamination, baked at dawn", price: 3.8, image: U("1555507036-ab1f4038808a"), diet: ["vegetarian"] },
  { id: "d3", cat: "dessert", emoji: "🍫", name: "Chocolate Fondant", desc: "Warm centre, vanilla bean gelato", price: 7.0, image: U("1606313564200-e75d5e30476c"), diet: ["vegetarian"] },
  { id: "d4", cat: "dessert", emoji: "🍋", name: "Lemon Olive Oil Cake", desc: "Whipped mascarpone, lemon zest", price: 6.0, image: U("1603532648955-039310d9ed75"), diet: ["vegetarian"] },
  { id: "d5", cat: "dessert", emoji: "🍪", name: "Sea Salt Cookies", desc: "Brown butter, dark chocolate chunks", price: 3.5, image: U("1499636136210-6f4ee915583e"), diet: ["vegetarian"] },
  { id: "d6", cat: "dessert", emoji: "🍨", name: "Affogato", desc: "Vanilla gelato drowned in espresso", price: 5.5, image: U("1563805042-7684c019e1cb"), diet: ["vegetarian", "gf"] },
];

export const SEED_REVIEWS = [
  { name: "Amara K.", stars: 5, text: "The flat white here ruined every other café for me. Cozy, warm, the staff remember your order." },
  { name: "Derek L.", stars: 5, text: "Came for brunch, stayed three hours. The buttermilk stack is unreal and the playlist is always perfect." },
  { name: "Sofia M.", stars: 4, text: "Beautiful space, great pour-over selection. Gets busy on weekends — reserve ahead." },
  { name: "James O.", stars: 5, text: "Best cheesecake in the city, no contest. The 3D cup on their website is how I found the place." },
];
