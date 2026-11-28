import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1200x630 SVG with rich branding
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" dir="rtl">
  <defs>
    <!-- Background Gradient -->
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#071b30"/>
      <stop offset="50%" stop-color="#0e3359"/>
      <stop offset="100%" stop-color="#1b4d79"/>
    </linearGradient>

    <!-- Accent Gradient -->
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#d4a017"/>
      <stop offset="50%" stop-color="#f5c542"/>
      <stop offset="100%" stop-color="#558baf"/>
    </linearGradient>

    <!-- Glow Filter -->
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="60" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Background Layer -->
  <rect width="1200" height="630" fill="url(#bg)"/>

  <!-- Decorative Ambient Glows -->
  <circle cx="1050" cy="150" r="220" fill="#558baf" opacity="0.25" filter="url(#glow)"/>
  <circle cx="150" cy="500" r="200" fill="#d4a017" opacity="0.15" filter="url(#glow)"/>

  <!-- Geometric Grid Pattern Overlay -->
  <g opacity="0.06" stroke="#ffffff" stroke-width="1">
    <line x1="0" y1="105" x2="1200" y2="105"/>
    <line x1="0" y1="210" x2="1200" y2="210"/>
    <line x1="0" y1="315" x2="1200" y2="315"/>
    <line x1="0" y1="420" x2="1200" y2="420"/>
    <line x1="0" y1="525" x2="1200" y2="525"/>
    <line x1="200" y1="0" x2="200" y2="630"/>
    <line x1="400" y1="0" x2="400" y2="630"/>
    <line x1="600" y1="0" x2="600" y2="630"/>
    <line x1="800" y1="0" x2="800" y2="630"/>
    <line x1="1000" y1="0" x2="1000" y2="630"/>
  </g>

  <!-- Main Card Container -->
  <rect x="80" y="65" width="1040" height="500" rx="24" fill="#ffffff" fill-opacity="0.04" stroke="#ffffff" stroke-opacity="0.15" stroke-width="1.5"/>

  <!-- Header / Badge -->
  <rect x="760" y="115" width="300" height="42" rx="21" fill="#558baf" fill-opacity="0.2" stroke="#558baf" stroke-opacity="0.4"/>
  <text x="910" y="142" font-family="system-ui, -apple-system, sans-serif" font-size="17" font-weight="bold" fill="#72b5df" text-anchor="middle">منصة الخدمات الإدارية والمهنية</text>

  <!-- Main Title -->
  <text x="1060" y="240" font-family="system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif" font-size="58" font-weight="900" fill="#ffffff" text-anchor="end">
    مـنـصـة إنــالــة
  </text>
  
  <text x="1060" y="315" font-family="system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif" font-size="34" font-weight="bold" fill="url(#accent)" text-anchor="end">
    سوق العمل الحر الأقوى في المملكة العربية السعودية
  </text>

  <!-- Description Subtitle -->
  <text x="1060" y="380" font-family="system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif" font-size="22" font-weight="normal" fill="#cbd5e1" text-anchor="end">
    نوصل الشركات والجمعيات بنخبة المستقلين في الموارد البشرية،
  </text>
  <text x="1060" y="415" font-family="system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif" font-size="22" font-weight="normal" fill="#cbd5e1" text-anchor="end">
    المحاسبة والمالية، الاستشارات القانونية، والتسويق الرقمي بضمان مالي كامل.
  </text>

  <!-- Footer Badges -->
  <g transform="translate(140, 480)">
    <!-- Pill 1 -->
    <rect x="0" y="0" width="180" height="46" rx="12" fill="#ffffff" fill-opacity="0.08" stroke="#ffffff" stroke-opacity="0.1"/>
    <text x="90" y="29" font-family="system-ui, sans-serif" font-size="16" font-weight="bold" fill="#f8fafc" text-anchor="middle">🇸🇦 دعم وطني 100%</text>

    <!-- Pill 2 -->
    <rect x="200" y="0" width="180" height="46" rx="12" fill="#ffffff" fill-opacity="0.08" stroke="#ffffff" stroke-opacity="0.1"/>
    <text x="290" y="29" font-family="system-ui, sans-serif" font-size="16" font-weight="bold" fill="#f8fafc" text-anchor="middle">🛡️ حماية وضمان مالي</text>

    <!-- Pill 3 -->
    <rect x="400" y="0" width="180" height="46" rx="12" fill="#ffffff" fill-opacity="0.08" stroke="#ffffff" stroke-opacity="0.1"/>
    <text x="490" y="29" font-family="system-ui, sans-serif" font-size="16" font-weight="bold" fill="#f8fafc" text-anchor="middle">⚡ تسليم موثوق وسريع</text>
  </g>

  <!-- URL Tag -->
  <text x="1060" y="510" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="bold" fill="#558baf" text-anchor="end">
    enalink.sa
  </text>
</svg>`;

const publicDir = path.resolve(__dirname, "../public");
const svgPath = path.join(publicDir, "og-image.svg");
fs.writeFileSync(svgPath, svgContent, "utf8");
console.log(`✅ SVG OG image written to: ${svgPath}`);

// If browser or sharp is not installed, copy SVG as base or create og-image.png fallback
const pngPath = path.join(publicDir, "og-image.png");
if (!fs.existsSync(pngPath)) {
  // Use favicon or logo as initial copy if PNG is needed immediately
  const logoPath = path.join(publicDir, "favicon.png");
  if (fs.existsSync(logoPath)) {
    fs.copyFileSync(logoPath, pngPath);
    console.log(`✅ Initial og-image.png placeholder mirrored from favicon.png`);
  }
}
