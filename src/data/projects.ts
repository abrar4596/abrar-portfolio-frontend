export interface Project {
  id: number;
  slug: string;
  num: string;
  title: string;
  subtitle: string;
  tag: string;
  summary: string;
  highlights: string[];
  stack: string[];
  image: string;
  liveUrl?: string;
}

export const PROJECTS: Project[] = [
  {
    id: 1,
    slug: "rentease",
    num: "01",
    title: "RentEase",
    subtitle: "Multi-Vendor Furniture & Home Appliance Rental Marketplace",
    tag: "Next.js · TypeScript · Express · MongoDB Atlas · Razorpay",
    summary:
      "Production-ready multi-vendor furniture and home appliance rental marketplace connecting urban customers with verified local dealers across Indian cities via monthly subscriptions, live stock tracking, and secure online payments.",
    highlights: [
      "Role-based Customer, Vendor/Dealer, and Admin workflows with dealer verification and listing governance.",
      "City-aware catalog & live stock engine enforcing published, in-stock inventory.",
      "Dual-token JWT rotation (HttpOnly, SameSite-hardened), Google OAuth 2.0, and Razorpay checkout + webhook signature verification.",
      "Monorepo architecture with shared Zod schemas, fail-fast startup validation, CORS/session hardening, and Cloudinary media pipeline.",
    ],
    stack: [
      "Next.js (App Router)",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Node.js",
      "Express.js",
      "Mongoose",
      "MongoDB Atlas",
      "Zod",
      "JWT + Google OAuth",
      "Razorpay",
      "Cloudinary",
      "Vercel",
      "Render",
      "Monorepo (apps/web, apps/api, packages/shared)",
    ],
    image: "/project-rentease.jpg",
    liveUrl: "https://rent-ease-furniture-appliance.vercel.app/",
  },
  {
    id: 2,
    slug: "nivas-operations",
    num: "02",
    title: "Nivas Operations",
    subtitle: "Real-Time Property Rental, Maintenance & Amenity Management Platform",
    tag: "React / Next.js · TypeScript · Node.js · MongoDB · Cloudinary",
    summary:
      "Focused, mobile-responsive operations platform for 20–150 unit residential communities that replaces fragmented chats and spreadsheets with accountable maintenance tracking and conflict-free amenity bookings.",
    highlights: [
      "Role-based access for Tenants, Property Managers/Owners, and Maintenance Staff.",
      "Real-time maintenance tickets (Pending → In Progress → Completed) with Cloudinary photo attachments, 15–30s polling, tab-focus refresh, and post-action sync.",
      "Overlap-validated amenity slot booking to prevent double-bookings.",
      "Streamlined status boards and mobile-first tenant views (v1 scope excludes native apps, rent ledgers, and IoT).",
    ],
    stack: [
      "React / Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Mongoose",
      "Google OAuth",
      "Cloudinary",
    ],
    image: "/project-nivas.jpg",
    liveUrl: "https://property-rental-maintenance-amenity-three.vercel.app/",
  },
  {
    id: 3,
    slug: "fashionexchange",
    num: "03",
    title: "FashionExchange",
    subtitle: "Circular Cashless Clothing Exchange & Swap Marketplace (v1)",
    tag: "React (Vite) · Socket.IO · Express · MongoDB · Multer",
    summary:
      "Cashless garment barter platform with zero transaction fees, swap valuation balance, location-aware discovery, and live peer-to-peer negotiation.",
    highlights: [
      "Pure barter economy with estimated swap valuation and inline negotiation cards (Accept, Decline, Cancel, Mark Swap Completed).",
      "Debounced India town/city autocomplete backed by consolidated Census of India 2011 town records (7,933 unique IDs) with compound/text MongoDB indexes and taxonomy tabs.",
      "Multi-image garment listings (Multer uploads, condition tiers, metadata) and JWT-authenticated Socket.IO rooms (user_{id}, admin_room) with REST polling fallback.",
      "Admin oversight panel for user governance, listing/swap moderation, and bounded live metrics.",
    ],
    stack: [
      "React (Vite)",
      "Tailwind CSS",
      "Lucide Icons",
      "Axios",
      "Socket.IO",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Mongoose",
      "JWT",
      "Multer",
    ],
    image: "/project-fashionexchange.jpg",
    liveUrl: "https://fashion-exchange.vercel.app/",
  },
  {
    id: 4,
    slug: "performance-supplement-platform",
    num: "04",
    title: "Performance Supplement Platform",
    subtitle: "Full-Stack E-Commerce Architecture & Catalog System",
    tag: "MERN Stack · E-Commerce Architecture · Complex State Management",
    summary:
      "End-to-end e-commerce platform engineered for performance nutrition with responsive storefront workflows, cart/checkout state management, and scalable backend APIs.",
    highlights: [
      "Structured product catalog with variant filtering and persistent shopping cart state.",
      "Full-stack MERN architecture designed for fast storefront rendering and clean order flows.",
    ],
    stack: ["MongoDB", "Express.js", "React", "Node.js", "Tailwind CSS"],
    image: "/project-supplement.png",
    liveUrl: "https://atoz-gold.vercel.app/",
  },
  {
    id: 5,
    slug: "technical-interview-reporting-tool",
    num: "05",
    title: "Technical Interview Reporting Tool",
    subtitle: "Structured Candidate Screening & Assessment Workflow",
    tag: "Candidate Screening · Assessment Logic",
    summary:
      "Internal engineering assessment tool standardizing technical interview evaluations, rubric scoring, and structured candidate feedback.",
    highlights: [
      "Consistent rubric-driven evaluation logic for technical screening rounds.",
      "Clear summary reporting for hiring teams to compare candidate competencies.",
    ],
    stack: ["React", "TypeScript", "Assessment Logic"],
    image: "/project-interview.png",
  },
];

export const REMOVED_PROJECT_SLUGS = new Set([
  "real-time-weather-alert-system",
  "weather-alert",
  "weather-alert-system",
]);

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}
