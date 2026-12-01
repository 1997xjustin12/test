import AnnouncementSection from "./sections/AnnouncementSection";
import HeaderSection from "./sections/HeaderSection";
import HeroSection from "./sections/HeroSection";
import LogosSection from "./sections/LogosSection";
import TestimonialsSection from "./sections/TestimonialsSection";
import FeaturesSection from "./sections/FeaturesSection";
import AboutSection from "./sections/AboutSection";
import CategoriesSection from "./sections/CategoriesSection";
import ProductsSection from "./sections/ProductsSection";
import CtaBandSection from "./sections/CtaBandSection";
import ChecklistSection from "./sections/ChecklistSection";
import StepsSection from "./sections/StepsSection";
import FaqSection from "./sections/FaqSection";
import FooterSection from "./sections/FooterSection";

/**
 * Renders the Get page from its saved sections. Server component, like every
 * section: the page sends HTML and CSS, no JavaScript of its own.
 *
 * The map is the only place a section type meets its component (see
 * lib/get-page/sections.js). A type with no component renders nothing.
 */
const COMPONENTS = {
  announcement: AnnouncementSection,
  header: HeaderSection,
  hero: HeroSection,
  logos: LogosSection,
  testimonials: TestimonialsSection,
  features: FeaturesSection,
  about: AboutSection,
  categories: CategoriesSection,
  products: ProductsSection,
  ctaBand: CtaBandSection,
  checklist: ChecklistSection,
  steps: StepsSection,
  faq: FaqSection,
  footer: FooterSection,
};

/** @param ctx  { store, phone, logo, year } for {store}/{phone}/{year} and the default logo. */
export default function GetPage({ sections = [], ctx }) {
  const visible = sections.filter((s) => s?.visible !== false && COMPONENTS[s?.type]);
  // Headers and footers are page chrome; everything else is the page's main content.
  const isChrome = (s) => ["announcement", "header", "footer"].includes(s.type);
  const render = (section, index) => {
    const Section = COMPONENTS[section.type];
    return <Section key={section.id} section={section} ctx={ctx} index={index} />;
  };

  const firstMain = visible.findIndex((s) => !isChrome(s));
  const lastMain = visible.length - 1 - [...visible].reverse().findIndex((s) => !isChrome(s));
  if (firstMain === -1) return <>{visible.map(render)}</>;

  return (
    <>
      {visible.slice(0, firstMain).map(render)}
      <main id="top-content">{visible.slice(firstMain, lastMain + 1).map((s, i) => render(s, firstMain + i))}</main>
      {visible.slice(lastMain + 1).map((s, i) => render(s, lastMain + 1 + i))}
    </>
  );
}
