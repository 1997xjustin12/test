/**
 * The Get page's section registry: what the landing page at /get (and
 * get.<brand domain>) can be built from. Same contract as the homepage's
 * registry (lib/home-page/sections.js), whose helpers this shares — newSection,
 * normalizeSection and sectionTypeList take this registry as their last
 * argument — and whose admin field editors render these fields.
 *
 * Modelled on get.outdoorkitchenoutlet.com: a call-first landing page. Every
 * section has its text, links and images under `content` and its colours under
 * `appearance`, one value per colour scheme.
 *
 * Text may use two placeholders, filled in when the page renders:
 *   {store}  this brand's name
 *   {phone}  the page's phone number (Get page settings, else the store's)
 * so a link of `tel:{phone}` always dials the number the page shows.
 *
 * Colours default to "theme", which on this page means the brand's own colour
 * (app/(get)/layout.jsx): OKO's barn red, and Solana's and BBQ's theme colour
 * from /admin/theme-color. So the same defaults give each brand its own colour.
 */
import { THEME_COLOR, newSection } from "@/app/lib/home-page/sections";

const CALL_LABEL = "Call Us: {phone}";
const CALL_HREF = "tel:{phone}";

// Fields most sections share.
const anchor = (value) => ({
  type: "text",
  label: "Anchor",
  default: value,
  hint: "Lets header links jump here: an anchor of about is linked as #about. Letters, numbers and dashes.",
  maxLength: 40,
});
const button = (label = CALL_LABEL, href = CALL_HREF) => ({
  ctaLabel: { type: "text", label: "Button label", default: label, hint: "Empty hides the button.", maxLength: 60 },
  ctaHref: { type: "url", label: "Button link", default: href, hint: "tel:{phone}, a path such as /contact, a full https:// address, or #anchor." },
});
const buttonColors = () => ({
  ctaBg: { type: "color", label: "Button", defaultLight: "#111111", defaultDark: "#ffffff" },
  ctaText: { type: "color", label: "Button text", defaultLight: "#ffffff", defaultDark: "#111111" },
});
const surface = (light = "#ffffff", dark = "#0b0b0c") => ({
  background: { type: "color", label: "Section background", defaultLight: light, defaultDark: dark },
});
const heading = (light = "#111111", dark = "#ffffff") => ({
  headingColor: { type: "color", label: "Headline text", defaultLight: light, defaultDark: dark },
});
const body = (light = "#3d4045", dark = "#d4d4d8") => ({
  bodyColor: { type: "color", label: "Body text", defaultLight: light, defaultDark: dark },
});

export const GET_SECTION_TYPES = {
  announcement: {
    label: "Announcement bar",
    description: "A thin bar above the header with one line of text.",
    content: {
      text: {
        type: "text",
        label: "Text",
        default: "We Beat All Competitor Pricing on Blaze Outdoor Kitchens – Call {phone} for Today's Exclusive Discount!",
        maxLength: 200,
        required: true,
      },
      href: { type: "url", label: "Link", default: CALL_HREF, hint: "Optional. The whole bar becomes a link." },
    },
    appearance: {
      background: { type: "color", label: "Bar background", default: THEME_COLOR },
      textColor: { type: "color", label: "Text", default: "#ffffff" },
    },
  },

  header: {
    label: "Header",
    description: "Logo, links that jump to sections of the page, and a call button. Stays at the top while scrolling.",
    content: {
      logo: { type: "image", label: "Logo", default: "", hint: "Empty uses the logo from Favicon & Logo." },
      logoAlt: { type: "text", label: "Logo description", default: "{store}", maxLength: 80 },
      links: {
        type: "list",
        label: "Links",
        min: 0,
        max: 7,
        addLabel: "Add link",
        hint: "Point at a section's anchor (#about) or any page.",
        item: {
          label: { type: "text", label: "Label", default: "", maxLength: 30, required: true },
          href: { type: "text", label: "Link", default: "#", maxLength: 300 },
        },
        default: [
          { label: "Home", href: "#home" },
          { label: "About Us", href: "#about" },
          { label: "Why Choose Us?", href: "#choose" },
          { label: "Blaze Categories", href: "#categories" },
          { label: "How It Works?", href: "#works" },
        ],
      },
      ...button(),
    },
    appearance: {
      background: { type: "color", label: "Header background", defaultLight: "#ffffff", defaultDark: "#0b0b0c" },
      linkColor: { type: "color", label: "Links", defaultLight: "#111111", defaultDark: "#e4e4e7" },
      borderColor: { type: "color", label: "Bottom border", defaultLight: "#e7e5e4", defaultDark: "#27272a" },
      ...buttonColors(),
    },
  },

  hero: {
    label: "Hero",
    description: "Headline with a highlighted phrase, supporting copy, checkmark points, a call button, trust badges and a product image.",
    content: {
      anchor: anchor("home"),
      headingBefore: { type: "text", label: "Headline (before the highlight)", default: "Premium", maxLength: 80 },
      highlight: { type: "text", label: "Highlighted phrase", default: "Blaze Outdoor Kitchens", maxLength: 80 },
      headingAfter: { type: "text", label: "Headline (after the highlight)", default: "at Unbeatable Prices", maxLength: 80 },
      subheading: {
        type: "textarea",
        label: "Supporting text",
        default: "Expertly designed, competitively priced Blaze grills and accessories—delivered fast, backed by lifetime support.",
        maxLength: 320,
      },
      points: {
        type: "list",
        label: "Checkmark points",
        min: 0,
        max: 5,
        addLabel: "Add point",
        item: { text: { type: "text", label: "Point", default: "", maxLength: 80, required: true } },
        default: [
          { text: "Authorized Blaze Retailer" },
          { text: "Fast & Free Shipping" },
          { text: "Exclusive Discounts - Call Now" },
        ],
      },
      ...button(),
      note: { type: "text", label: "Note under the button", default: "Call Now to Guarantee Your Best Savings!", maxLength: 120 },
      badges: {
        type: "list",
        label: "Trust badges",
        min: 0,
        max: 8,
        addLabel: "Add badge",
        hint: "Small logos or seals under the button. Square images work best.",
        item: {
          src: { type: "image", label: "Image", default: "", required: true },
          alt: { type: "text", label: "Image description", default: "", maxLength: 120 },
        },
        default: [],
      },
      image: { type: "image", label: "Product image", default: "/images/feature/blaze-builtin-grills.webp", hint: "About 900×700, WebP. Shown beside the text, above it on phones." },
      imageAlt: { type: "text", label: "Image description", default: "Blaze built-in grill", maxLength: 160 },
    },
    appearance: {
      ...surface("#f5f5f4", "#0b0b0c"),
      ...heading(),
      highlightColor: { type: "color", label: "Highlighted phrase", default: THEME_COLOR },
      ...body(),
      pointIcon: { type: "color", label: "Checkmark icons", default: THEME_COLOR },
      ...buttonColors(),
      shapeColor: { type: "color", label: "Image accent shape", default: THEME_COLOR },
    },
  },

  logos: {
    label: "Brands we serve",
    description: "A heading beside a row of brand logos.",
    content: {
      heading: { type: "text", label: "Heading", default: "Brands We Serve", maxLength: 80 },
      logos: {
        type: "list",
        label: "Logos",
        min: 1,
        max: 12,
        addLabel: "Add logo",
        item: {
          src: { type: "image", label: "Logo", default: "", required: true },
          alt: { type: "text", label: "Brand name", default: "", maxLength: 80 },
        },
        default: [
          { src: "/images/brand-logo/summerset-professional-grills.webp", alt: "Summerset" },
          { src: "/images/brand-logo/bull-outdoor-products.webp", alt: "Bull Outdoor Products" },
          { src: "/images/brand-logo/delta-heat.webp", alt: "Delta Heat" },
          { src: "/images/brand-logo/renaissance-cooking-systems.webp", alt: "Renaissance Cooking Systems" },
          { src: "/images/brand-logo/aog.webp", alt: "American Outdoor Grill" },
          { src: "/images/brand-logo/lion-premium-grills.webp", alt: "Lion Premium Grills" },
        ],
      },
    },
    appearance: { ...surface(), ...heading(), logoTile: { type: "color", label: "Logo tile", defaultLight: "#ffffff", defaultDark: "#f4f4f5" } },
  },

  testimonials: {
    label: "Customer reviews",
    description: "Review cards with name, date, stars and text. Scrolls sideways on small screens.",
    content: {
      anchor: anchor("reviews"),
      heading: { type: "text", label: "Heading", default: "What Our Customers Are Saying", maxLength: 100 },
      items: {
        type: "list",
        label: "Reviews",
        min: 1,
        max: 12,
        addLabel: "Add review",
        item: {
          name: { type: "text", label: "Name", default: "", maxLength: 60, required: true },
          date: { type: "text", label: "When", default: "", maxLength: 40 },
          rating: { type: "text", label: "Stars (1–5)", default: "5", maxLength: 1 },
          text: { type: "textarea", label: "Review", default: "", maxLength: 600, required: true },
        },
        default: [
          { name: "Don Schonewald", date: "1 year ago", rating: "5", text: "Received my barbeque grill a week earlier than expected. Delivery was smooth and easy, everything arrived in good condition. Vendor kept me informed all the way." },
          { name: "Rene Villeda", date: "1 year ago", rating: "5", text: "Small business with lowest prices anywhere. Make sure to call in and ask for the best price." },
          { name: "Ron Rupertus", date: "1 year ago", rating: "5", text: "I spent about $3000 on a BBQ grill (a lot of money for me to spend on a grill or anything!), better price than anywhere, called me to check on the order and it arrived perfectly." },
        ],
      },
    },
    appearance: {
      ...surface(),
      ...heading(),
      cardBg: { type: "color", label: "Card background", defaultLight: "#f5f5f4", defaultDark: "#17181a" },
      cardText: { type: "color", label: "Card text", defaultLight: "#3d4045", defaultDark: "#d4d4d8" },
      starColor: { type: "color", label: "Stars", default: "#f5b301" },
    },
  },

  features: {
    label: "Why choose us",
    description: "Feature cards with an icon, title and text, and a call button below.",
    content: {
      anchor: anchor("choose"),
      heading: { type: "text", label: "Heading", default: "Why Choose Us?", maxLength: 100 },
      items: {
        type: "list",
        label: "Cards",
        min: 1,
        max: 9,
        addLabel: "Add card",
        item: {
          icon: { type: "icon", label: "Icon", default: "BadgeCheck" },
          title: { type: "text", label: "Title", default: "", maxLength: 60, required: true },
          text: { type: "textarea", label: "Text", default: "", maxLength: 300 },
        },
        default: [
          { icon: "BadgePercent", title: "Unbeatable Prices", text: "We guarantee the best pricing on all Blaze grills and accessories—even beating Amazon and big box stores. You'll never overpay for premium outdoor cooking equipment." },
          { icon: "Truck", title: "Free & Fast Shipping", text: "We deliver directly to your door—free of charge and fast. No hidden fees, no delays—just convenient service." },
          { icon: "Tag", title: "Exclusive Blaze Discounts", text: "As an authorized Blaze dealer, we offer special deals and bundle pricing you won't find anywhere else. Just give us a call to unlock limited-time savings." },
          { icon: "Award", title: "Top-Rated Blaze Products", text: "We specialize in Blaze—one of the most trusted names in outdoor cooking. From built-in grills to side burners and storage solutions, we carry only the best." },
          { icon: "Headphones", title: "Expert Support & Design Help", text: "Need help choosing the right grill or designing your outdoor kitchen? Our knowledgeable team is here to offer personal recommendations and layout guidance." },
          { icon: "ShieldCheck", title: "Satisfaction Guaranteed", text: "We stand behind every product we sell. If you're not completely satisfied, we'll work to make it right. Your satisfaction is our top priority." },
        ],
      },
      ...button(),
    },
    appearance: {
      background: { type: "color", label: "Section background", default: THEME_COLOR },
      headingColor: { type: "color", label: "Headline text", default: "#ffffff" },
      cardBorder: { type: "color", label: "Card border", defaultLight: "#ffffff", defaultDark: "#ffffff" },
      iconColor: { type: "color", label: "Icons", default: "#ffffff" },
      titleColor: { type: "color", label: "Card titles", default: "#ffffff" },
      textColor: { type: "color", label: "Card text", default: "#ffffff" },
      ctaBg: { type: "color", label: "Button", default: "#111111" },
      ctaText: { type: "color", label: "Button text", default: "#ffffff" },
    },
  },

  about: {
    label: "About (text and image)",
    description: "A heading and paragraphs beside an image, with a call button.",
    content: {
      anchor: anchor("about"),
      heading: { type: "text", label: "Heading", default: "About Us", maxLength: 100 },
      body: {
        type: "textarea",
        label: "Text",
        default:
          "We are passionate about transforming your outdoor space into the ultimate cooking and entertaining area with top-of-the-line Blaze Outdoor Kitchen products. With years of expertise in premium outdoor living solutions, we specialize in offering commercial-grade grills, durable accessories, and complete kitchen setups designed to last a lifetime.\n\nOur commitment is to provide not only the highest quality Blaze products but also exceptional customer service and expert advice to help you build the outdoor kitchen of your dreams. Whether you're a weekend griller or a seasoned chef, we make it easy to enjoy superior performance, innovative features, and stunning design — all backed by Blaze's renowned lifetime warranty.\n\nExperience outdoor cooking excellence with us — where quality meets passion, and your satisfaction is our top priority.",
        hint: "A blank line starts a new paragraph.",
        maxLength: 2000,
      },
      image: { type: "image", label: "Image", default: "/images/home/about-blaze.webp" },
      imageAlt: { type: "text", label: "Image description", default: "Blaze outdoor kitchen", maxLength: 160 },
      imageSide: { type: "text", label: "Image side", default: "right", hint: "right or left (desktop). On phones the image sits above the text.", maxLength: 5 },
      ...button(),
    },
    appearance: { ...surface(), ...heading(), ...body(), ...buttonColors() },
  },

  categories: {
    label: "Category tiles",
    description: "Round images with a title and a short line each, three to a row.",
    content: {
      anchor: anchor("categories"),
      heading: { type: "text", label: "Heading", default: "Blaze Outdoor Kitchen Categories", maxLength: 100 },
      items: {
        type: "list",
        label: "Categories",
        min: 1,
        max: 12,
        addLabel: "Add category",
        item: {
          image: { type: "image", label: "Image", default: "", required: true },
          title: { type: "text", label: "Title", default: "", maxLength: 60, required: true },
          text: { type: "text", label: "Short line", default: "", maxLength: 120 },
          href: { type: "text", label: "Link (optional)", default: "", maxLength: 300 },
        },
        default: [
          { image: "/images/feature/blaze-builtin-grills.webp", title: "Blaze Grills", text: "Pro-grade built-in & freestanding Blaze grills.", href: "" },
          { image: "/images/banner/shop-open-box-grills.webp", title: "Blaze Open Box Save$$", text: "Discounted Blaze gear—like new, less cost.", href: "" },
          { image: "/images/categories/outdoor-kitchen-components.webp", title: "Blaze Side Burners", text: "Cook sides while you grill.", href: "" },
          { image: "/images/feature/access-doors.webp", title: "Blaze Storage", text: "Sleek drawers & doors for outdoor kitchens.", href: "" },
          { image: "/images/categories/outdoor-refrigeration.webp", title: "Blaze Refrigeration", text: "Keep drinks & food chilled outside.", href: "" },
          { image: "/images/categories/accessories.webp", title: "Blaze Accessories", text: "Covers, rotisseries & grilling tools.", href: "" },
        ],
      },
    },
    appearance: {
      ...surface(),
      ...heading(),
      tileBg: { type: "color", label: "Image circle", defaultLight: "#f5f5f4", defaultDark: "#17181a" },
      titleColor: { type: "color", label: "Titles", defaultLight: "#111111", defaultDark: "#ffffff" },
      textColor: { type: "color", label: "Short lines", defaultLight: "#57534e", defaultDark: "#a1a1aa" },
    },
  },

  products: {
    label: "Product cards",
    description: "Featured products, two to a row, each with an image, title, text and a call button.",
    content: {
      anchor: anchor("favorites"),
      heading: { type: "text", label: "Heading", default: "Blaze Customer Favorite", maxLength: 100 },
      items: {
        type: "list",
        label: "Products",
        min: 1,
        max: 12,
        addLabel: "Add product",
        item: {
          image: { type: "image", label: "Image", default: "", required: true },
          title: { type: "text", label: "Title", default: "", maxLength: 100, required: true },
          text: { type: "textarea", label: "Text", default: "", maxLength: 300 },
          ctaLabel: { type: "text", label: "Button label", default: CALL_LABEL, maxLength: 60 },
          ctaHref: { type: "text", label: "Button link", default: CALL_HREF, maxLength: 300 },
        },
        default: [
          { image: "/images/feature/blaze-builtin-grills.webp", title: "Blaze 32\" 4-Burner Grill (Premium LTE)", text: "Powerful, marine-grade built-in grill with 66,000 BTUs and rear infrared burner—perfect for serious outdoor chefs.", ctaLabel: CALL_LABEL, ctaHref: CALL_HREF },
          { image: "/images/categories/outdoor-kitchen-components.webp", title: "Blaze Premium LTE Side Burner", text: "Dual-ring brass burner with precision control—ideal for sauces, sides, and stir-frying right next to your grill.", ctaLabel: CALL_LABEL, ctaHref: CALL_HREF },
          { image: "/images/feature/access-doors.webp", title: "Blaze Trash/Storage Combo Drawer", text: "Smart combo unit with a built-in trash bin and storage drawer—keeps your outdoor kitchen tidy and efficient.", ctaLabel: CALL_LABEL, ctaHref: CALL_HREF },
          { image: "/images/categories/outdoor-refrigeration.webp", title: "Blaze 5.2 cu. ft. Outdoor Rated Refrigerator", text: "Durable stainless steel fridge designed to withstand outdoor conditions while keeping food & drinks perfectly chilled.", ctaLabel: CALL_LABEL, ctaHref: CALL_HREF },
        ],
      },
    },
    appearance: {
      ...surface(),
      ...heading(),
      cardBg: { type: "color", label: "Card background", defaultLight: "#ffffff", defaultDark: "#17181a" },
      cardBorder: { type: "color", label: "Card border", defaultLight: "#e7e5e4", defaultDark: "#27272a" },
      titleColor: { type: "color", label: "Titles", defaultLight: "#111111", defaultDark: "#ffffff" },
      textColor: { type: "color", label: "Text", defaultLight: "#57534e", defaultDark: "#a1a1aa" },
      ...buttonColors(),
    },
  },

  ctaBand: {
    label: "Call-to-action band",
    description: "A full-width coloured band with a heading, a line of text and a button.",
    content: {
      heading: { type: "text", label: "Heading", default: "Why Wait To Save More?", maxLength: 120, required: true },
      text: {
        type: "textarea",
        label: "Text",
        default: "By calling us now, you'll connect directly with experts who can help you secure the absolute best savings available. We're committed to ensuring you get maximum value, and a quick call is the most efficient way to unlock those top-tier discounts and benefits.",
        maxLength: 500,
      },
      ...button(),
    },
    appearance: {
      background: { type: "color", label: "Band background", default: THEME_COLOR },
      headingColor: { type: "color", label: "Headline text", default: "#ffffff" },
      bodyColor: { type: "color", label: "Text", default: "#ffffff" },
      ctaBg: { type: "color", label: "Button", default: "#111111" },
      ctaText: { type: "color", label: "Button text", default: "#ffffff" },
    },
  },

  checklist: {
    label: "Checklist with images",
    description: "A heading and a checkmark list beside up to three images.",
    content: {
      anchor: anchor("why-blaze"),
      heading: { type: "text", label: "Heading", default: "Why we love Blaze Outdoor Products", maxLength: 100 },
      items: {
        type: "list",
        label: "Checklist",
        min: 1,
        max: 10,
        addLabel: "Add line",
        item: { text: { type: "text", label: "Line", default: "", maxLength: 100, required: true } },
        default: [
          { text: "Durable Heavy Gauge Construction" },
          { text: "Stylish Design and Innovative Features" },
          { text: "Simple Installation and Maintenance" },
          { text: "Robust Heat Output and Intuitive Controls" },
          { text: "Wide Range of Grills and Accessories" },
        ],
      },
      images: {
        type: "list",
        label: "Images",
        min: 0,
        max: 3,
        addLabel: "Add image",
        item: {
          src: { type: "image", label: "Image", default: "", required: true },
          alt: { type: "text", label: "Image description", default: "", maxLength: 160 },
        },
        default: [
          { src: "/images/home/cook-with-power-and-precision-using-blaze-grills.webp", alt: "Blaze grill" },
          { src: "/images/banner/shop-blaze-built-in-grills.webp", alt: "Blaze built-in grills" },
          { src: "/images/banner/shop-blaze-freestanding-grills.webp", alt: "Blaze freestanding grills" },
        ],
      },
    },
    appearance: { ...surface(), ...heading(), ...body("#111111", "#e4e4e7"), iconColor: { type: "color", label: "Checkmarks", default: THEME_COLOR } },
  },

  steps: {
    label: "How it works",
    description: "Numbered steps in cards. The numbers are added for you.",
    content: {
      anchor: anchor("works"),
      heading: { type: "text", label: "Heading", default: "How It Works?", maxLength: 100 },
      items: {
        type: "list",
        label: "Steps",
        min: 1,
        max: 6,
        addLabel: "Add step",
        item: {
          title: { type: "text", label: "Title", default: "", maxLength: 60, required: true },
          text: { type: "textarea", label: "Text", default: "", maxLength: 240 },
        },
        default: [
          { title: "Choose Your Blaze Product", text: "Pick the ideal Blaze grill or outdoor kitchen accessory." },
          { title: "Call for Best Price", text: "Talk to our experts at {phone} for exclusive savings." },
          { title: "Place Your Order Easily", text: "We'll guide you through a smooth and simple purchase process." },
          { title: "Enjoy Free Fast Shipping", text: "Get your Blaze product delivered straight to your door—free of charge!" },
        ],
      },
    },
    appearance: {
      background: { type: "color", label: "Section background", default: THEME_COLOR },
      headingColor: { type: "color", label: "Headline text", default: "#ffffff" },
      cardBorder: { type: "color", label: "Card border", default: "#ffffff" },
      numberBg: { type: "color", label: "Number box", default: "#ffffff" },
      numberText: { type: "color", label: "Number", default: THEME_COLOR },
      titleColor: { type: "color", label: "Step titles", default: "#ffffff" },
      textColor: { type: "color", label: "Step text", default: "#ffffff" },
    },
  },

  faq: {
    label: "FAQ",
    description: "Questions that open to show their answer. Works without JavaScript.",
    content: {
      anchor: anchor("faq"),
      heading: { type: "text", label: "Heading", default: "Frequently Asked Questions", maxLength: 100 },
      items: {
        type: "list",
        label: "Questions",
        min: 1,
        max: 20,
        addLabel: "Add question",
        item: {
          question: { type: "text", label: "Question", default: "", maxLength: 200, required: true },
          answer: { type: "textarea", label: "Answer", default: "", maxLength: 1200 },
        },
        default: [
          { question: "Are Blaze products made of stainless steel?", answer: "Yes. Most Blaze products are constructed with 304 or 316 marine-grade stainless steel, ensuring resistance to rust and corrosion for long-lasting outdoor use." },
          { question: "Can Blaze grills be built into an outdoor kitchen island?", answer: "Yes. Blaze built-in grills are designed to drop into an outdoor kitchen island. Call {phone} and we'll help you with cut-out dimensions and insulated jackets where needed." },
          { question: "Does Blaze offer warranty coverage?", answer: "Yes. Blaze backs its grills with a lifetime warranty on key components. Ask us for the details on the model you're considering." },
          { question: "Can I use Blaze products with natural gas or propane?", answer: "Most Blaze gas grills and burners come in both natural gas and liquid propane versions. Choose the fuel type that matches your home's supply." },
          { question: "How do I clean and maintain Blaze products?", answer: "Clean the grates after each use, wipe stainless steel with a mild cleaner along the grain, and keep the grill covered when not in use." },
          { question: "How can I buy Blaze Outdoor Kitchen products?", answer: "Call us at {phone}. Our team will confirm availability, get you the best price and arrange fast, free shipping." },
        ],
      },
    },
    appearance: {
      ...surface(),
      ...heading(),
      questionBg: { type: "color", label: "Question bar", default: THEME_COLOR },
      questionText: { type: "color", label: "Question text", default: "#ffffff" },
      answerText: { type: "color", label: "Answer text", defaultLight: "#3d4045", defaultDark: "#d4d4d8" },
    },
  },

  footer: {
    label: "Footer",
    description: "Logo, a line of text, phone, address and copyright.",
    content: {
      logo: { type: "image", label: "Logo", default: "", hint: "Empty uses the logo from Favicon & Logo." },
      tagline: {
        type: "textarea",
        label: "Text",
        default: "Transform your backyard into a chef's paradise with premium-grade grills, sleek cabinetry, and luxury outdoor kitchen solutions built to last.",
        maxLength: 300,
      },
      phone: { type: "text", label: "Phone (shown)", default: "{phone}", maxLength: 40 },
      address: { type: "text", label: "Address", default: "", maxLength: 160 },
      copyright: { type: "text", label: "Copyright line", default: "© {year} All Rights Reserved {store}", hint: "{year} is this year.", maxLength: 160 },
    },
    appearance: {
      background: { type: "color", label: "Footer background", defaultLight: "#ffffff", defaultDark: "#0b0b0c" },
      textColor: { type: "color", label: "Text", defaultLight: "#111111", defaultDark: "#e4e4e7" },
      iconColor: { type: "color", label: "Icons", default: THEME_COLOR },
      borderColor: { type: "color", label: "Divider lines", defaultLight: "#e7e5e4", defaultDark: "#27272a" },
    },
  },
};

/** One page layout. The order a fresh page is built in. */
export const GET_TEMPLATES = {
  "call-landing": {
    label: "Call-first landing page",
    description: "Modelled on get.outdoorkitchenoutlet.com: everything leads to a phone call.",
    sections: [
      "announcement", "header", "hero", "logos", "testimonials", "features", "about",
      "categories", "products", "ctaBand", "checklist", "steps", "faq", "footer",
    ],
  },
};

export const DEFAULT_TEMPLATE = "call-landing";

/**
 * A template's sections at their defaults. Ids are the section type, so a page
 * that has never been saved still has stable links to each section's editor.
 */
export function templateSections(template = DEFAULT_TEMPLATE) {
  const list = (GET_TEMPLATES[template] ?? GET_TEMPLATES[DEFAULT_TEMPLATE]).sections;
  return list.map((type) => ({ ...newSection(type, GET_SECTION_TYPES), id: type }));
}
