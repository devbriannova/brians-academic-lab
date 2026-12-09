import { showWhatsAppComposer } from "./whatsapp-composer.js";
import { catalogueIssue } from "./connection-status.js";
import { servicePreview } from "./service-previews.js";
import { photoEditorMarkup, initPhotoEditor, croppedPhoto, clearPhotoEditor } from "./photo-editor.js";
import "./styles.css";
import "./admin-ui.css";
import {
  createIcons,
  Braces,
  ArrowUpRight,
  Sun,
  Moon,
  UserRound,
  X,
  Menu,
  Info,
  ArrowRight,
  TriangleAlert,
  MapPin,
  MessageCircle,
  ShieldCheck,
  BadgeCheck,
  Sparkles,
  FileText,
  CodeXml,
  Layers,
  ScanLine,
  MessagesSquare,
  GraduationCap,
  Workflow,
  Quote,
  Tag,
  PlugZap,
  CloudUpload,
  LockKeyhole,
  ArrowLeft,
  File,
  Send,
  Download,
  ClipboardList,
  Check,
  Inbox,
  LifeBuoy,
  LogOut,
  Files,
  Bell,
  LayoutDashboard,
  UsersRound,
  FilePenLine,
  Settings2,
  RefreshCw,
  Plus,
  Search,
  Mail,
  Clock3,
  BriefcaseBusiness,
  Presentation,
  Keyboard,
  MousePointer2,
  Clapperboard,
  Sheet,
  Camera,
  AtSign,
  TrendingUp,
  Activity,
  CalendarDays,
} from "lucide";
const icons = {
  Braces,
  ArrowUpRight,
  Sun,
  Moon,
  UserRound,
  X,
  Menu,
  Info,
  ArrowRight,
  TriangleAlert,
  MapPin,
  MessageCircle,
  ShieldCheck,
  BadgeCheck,
  Sparkles,
  FileText,
  CodeXml,
  Layers,
  ScanLine,
  MessagesSquare,
  GraduationCap,
  Workflow,
  Quote,
  Tag,
  PlugZap,
  CloudUpload,
  LockKeyhole,
  ArrowLeft,
  File,
  Send,
  Download,
  ClipboardList,
  Check,
  Inbox,
  LifeBuoy,
  LogOut,
  Files,
  Bell,
  LayoutDashboard,
  UsersRound,
  FilePenLine,
  Settings2,
  RefreshCw,
  Plus,
  Search,
  Mail,
  Clock3,
  BriefcaseBusiness,
  Presentation,
  Keyboard,
  MousePointer2,
  Clapperboard,
  Sheet,
  Camera,
  AtSign,
  TrendingUp,
  Activity,
  CalendarDays,
};
import { api, friendlyError, configured } from "./firebase.js";
import policies from "./policies.json";
const legalReady =
  import.meta.env.VITE_USE_EMULATORS === "true" ||
  (policies.meta.approved === true &&
    !policies.meta.version.includes("draft") &&
    /^\d{4}-\d{2}-\d{2}$/.test(policies.meta.effectiveDate) &&
    policies.meta.effectiveDate <= new Date().toISOString().slice(0, 10));
import {
  BRAND,
  INITIAL_SERVICES,
  INITIAL_CONTENT,
  STATUSES,
  PAYMENTS,
  MAX_FILES,
  EXTENSIONS,
  money,
  validateOrder,
  validateFile,
  whatsappLink,
} from "./catalog.js";
const $ = (selector, root = document) => root.querySelector(selector);
const esc = (v = "") =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (name, cls = "") =>
  `<i data-lucide="${esc(name)}" class="${cls}" aria-hidden="true"></i>`;
let services = INITIAL_SERVICES,
  settings = { ...BRAND },
  content = { ...INITIAL_CONTENT },
  user = null,
  isAdmin = false,
  menuOpen = false,
  theme = "dark",
  catalogReady = false;
let selectedFiles = [],
  reviewData = null,
  draftId = null,
  submissionPending = false,
  receipt = null,
  adminCursor = null,
  adminBack = [],
  adminFilter = "",
  adminSearch = "",
  adminSort = "desc",
  dashboardTab = "orders";
const nav = [
  ["Home", "/"],
  ["About Us", "/about"],
  ["Our Services", "/services"],
  ["Pricing", "/pricing"],
  ["Track My Order", "/track"],
  ["Contact Us", "/contact"],
];
const current = () => location.hash.slice(1).split("?")[0] || "/";
const params = () => new URLSearchParams(location.hash.split("?")[1] || "");
const go = (path) => {
  if (location.hash === `#${path}`) render();
  else location.hash = path;
};
const fmtDate = (v) =>
  v
    ? new Date(v).toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not set";
const serviceById = (id) => services.find((s) => s.id === id);
const serviceName = (id) => serviceById(id)?.name || id;
function toast(message, error = false) {
  const t = $("#toast");
  t.textContent = message;
  t.className = `visible ${error ? "error" : ""}`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.className = ""), 6500);
}
function hydrate() {
  createIcons({ icons, attrs: { "stroke-width": 1.7 } });
}
function accountName(u = user) {
  if (!u || u.isAnonymous) return "Guest";
  const raw = String(u.displayName || "").trim();
  const owner = String(u.email || "").toLowerCase() === "devbriannova@gmail.com";
  if (!raw || /^(unknown|user|null|undefined)$/i.test(raw)) return owner ? "Dev Brian" : "Customer";
  return raw;
}
function designatedOwner(u = user) {
  return !!u && !u.isAnonymous && u.emailVerified === true && String(u.email || "").toLowerCase() === "devbriannova@gmail.com";
}
function ownerWorkspace() { return isAdmin || designatedOwner(); }
function avatarInitial(u = user) { return esc(accountName(u).slice(0, 1).toUpperCase()); }
function webpageMessage(message, sender = "") {
  const name = sender.trim() || (!user?.isAnonymous ? user?.displayName?.trim() : "") || "__________";
  let request = String(message || "").trim();
  if (/^(Hello, I would like to discuss|Hello Dev Brian Digital Lab|Hello, I would like to discuss a digital)/i.test(request)) request = "📝 Request: __________";
  request = request.replace(/^Hello,\s*/i, "");
  return `👋 Hello Dev Brian!
👤 Name: ${name}
🌐 From: DEV BRIAN DIGITAL LAB website

${request}

Thank you! 😊`;
}
function socialLinks() {
  const ig = String(settings.instagram || "").trim().replace(/^@/, "");
  const x = String(settings.twitter || "").trim().replace(/^@/, "");
  return `${ig ? `<a href="https://www.instagram.com/${encodeURIComponent(ig)}/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">${icon("camera")} Instagram</a>` : ""}${x ? `<a href="https://x.com/${encodeURIComponent(x)}" target="_blank" rel="noopener noreferrer" aria-label="X">${icon("at-sign")} X</a>` : ""}${settings.email ? `<a href="mailto:${esc(settings.email)}" aria-label="Email">${icon("mail")} Email</a>` : ""}`;
}
function ownerProfile() {
  const photo = String(settings.profilePhotoUrl || "");
  const safePhoto = /^https:\/\//i.test(photo) && !/[<>"']/.test(photo);
  return `<article class="panel owner-profile"><div class="profile-avatar">${safePhoto ? `<img src="${esc(photo)}" alt="${esc(settings.profileName || settings.owner)} profile photo" loading="lazy" referrerpolicy="no-referrer">` : `<span aria-label="Profile photo not added">${esc((settings.profileName || settings.owner || "B").slice(0, 1))}</span>`}</div><div><span class="eyebrow">MEET THE FOUNDER</span><h2>${esc(settings.profileName || settings.owner)}</h2>${settings.ownerVerified === true && settings.ownerAccountEmail === "devbriannova@gmail.com" ? `<span class="verified-badge" title="Designated owner account verified by Firebase">${icon("badge-check")} Verified owner</span>` : '<span class="muted fineprint">Founder · account verification pending</span>'}<p>${esc(settings.profileBio || "")}</p><div class="social-links">${socialLinks()}</div></div></article>`;
}
function wa(message, label = "WhatsApp enquiry", cls = "btn ghost") {
  const link = whatsappLink(settings.whatsapp, webpageMessage(message));
  return link
    ? `<a data-whatsapp class="${cls}" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${icon("message-circle")}${esc(label)}</a>`
    : `<button class="${cls}" data-action="unconfigured-contact" type="button">${icon("message-circle")}${esc(label)}</button>`;
}
function badge(status) {
  return `<span class="badge ${status === "Completed" || status === "Paid" ? "positive" : status === "Cancelled" ? "negative" : ""}">${esc(status)}</span>`;
}
let catalogueState = "loading", catalogueProblem = "";
function connectionNotice() {
  if (catalogReady) return "";
  if (catalogueState === "loading") return `<aside class="setup-strip"><span class="container" role="status">Loading online services…</span></aside>`;
  return `<aside class="setup-strip"><div class="container connection-notice"><span>${icon("triangle-alert")} Online ordering is temporarily unavailable. You can still browse services and enquire.</span><button data-action="reload-data">Retry connection</button><details><summary>Connection details</summary><p>${esc(catalogueProblem)}</p><a href="#/setup">Owner setup guide</a></details></div></aside>`;
}
function shell() {
  const signed = user && !user.isAnonymous;
  $("#app").innerHTML =
    `<header class="header"><div class="container nav-wrap"><a href="#/" class="brand" aria-label="Dev Brian Digital Lab home"><span class="brand-symbol">${icon("braces")}</span><span><strong>${settings.name === BRAND.name ? 'DEV BRIAN<span class="brand-purple"> DIGITAL LAB</span>' : esc(settings.name)}</strong><small>${esc(settings.tagline)}</small></span></a><nav aria-label="Main navigation" class="desktop-nav">${nav.map(([label, path]) => `<a href="#${path}" class="${current() === path ? "active" : ""}">${label}</a>`).join("")}</nav><div class="nav-actions">${ownerWorkspace() ? `<a href="#/admin?tab=profile" class="icon-btn owner-profile-shortcut" aria-label="Upload my profile photo" title="Upload my profile photo">${icon("camera")}</a>` : ""}<button class="icon-btn" data-action="theme" aria-label="Switch to ${theme === "dark" ? "light" : "dark"} theme">${icon(theme === "dark" ? "sun" : "moon")}</button><a href="#/dashboard" class="icon-btn account-link" aria-label="${signed ? "Customer dashboard" : "Sign in"}">${icon("user-round")}</a><a class="btn small primary nav-order" href="#/order">Place an Order ${icon("arrow-up-right")}</a><button class="icon-btn menu-toggle" data-action="menu" aria-label="Toggle navigation" aria-expanded="${menuOpen}">${icon(menuOpen ? "x" : "menu")}</button></div></div><nav aria-label="Mobile navigation" class="mobile-nav ${menuOpen ? "open" : ""}">${[...nav, ["Place an Order", "/order"], ["Customer Dashboard", "/dashboard"]].map(([l, p]) => `<a href="#${p}">${l}</a>`).join("")}</nav></header>${!configured ? `<aside class="setup-strip"><span class="container">${icon("info")} <strong>Setup preview</strong> Firebase is not connected; orders and accounts are unavailable. <a href="#/setup">Setup guide ${icon("arrow-right")}</a></span></aside>` : connectionNotice()}<main id="main" tabindex="-1"></main><footer class="footer"><div class="container footer-grid"><div><a href="#/" class="brand"><span class="brand-symbol">${icon("braces")}</span><span><strong>${esc(settings.name)}</strong><small>${esc(settings.tagline)}</small></span></a><p>Thoughtful digital work.<br>Built around your next big idea.</p><span class="location">${icon("map-pin")} ${esc(settings.location)}</span></div><div><h3>Discover</h3><a href="#/about">About us</a><a href="#/services">Our services</a><a href="#/pricing">Pricing & quotations</a><a href="#/contact">Contact us</a></div><div><h3>Your project</h3><a href="#/order">Place an order</a><a href="#/track">Track your order</a><a href="#/dashboard">Customer dashboard</a><a href="#/terms">Terms of service</a><a href="#/privacy">Privacy policy</a><a href="#/refunds">Cancellation & refunds</a><a href="#/acceptable-use">Acceptable use</a></div><div><h3>Let’s work together</h3><p>${esc(settings.hours || "Business hours: to be configured.")}</p><div class="social-links" aria-label="Social links">${socialLinks()}</div>${wa("Hello, I would like to discuss a project.", "Start a conversation", "btn outline small")}<a href="#/admin" class="staff-link">Staff sign in ${icon("arrow-up-right")}</a></div></div><div class="container footer-bottom"><span>© ${new Date().getFullYear()} ${esc(settings.name)}.</span><span>Designed with clarity. Built for possibility. · Build OW2</span></div></footer>${["/order", "/contact", "/admin"].includes(current()) || (!signed && current() === "/dashboard") ? "" : `<div class="floating-contact">${wa("Hello Dev Brian Digital Lab. I would like to enquire about a service.", "WhatsApp", "floating-wa")}</div>`}`;
}
function heading(kicker, title, text = "") {
  return `<div class="page-heading"><span class="eyebrow">${esc(kicker)}</span><h1>${esc(title)}</h1>${text ? `<p>${esc(text)}</p>` : ""}</div>`;
}
function priceNote() {
  if (current() === "/") return `<div class="all-services-cta"><a class="btn primary" href="#/services">View all services ${icon("arrow-right")}</a></div>`;
  return `<p class="muted fineprint quotation-note">Final quotations depend on scope and are confirmed before work starts. No payment is collected on this website.</p>`;
}
function cards(list = services) {
  return `<div class="preview-controls"><button class="btn small outline" type="button" data-action="toggle-previews" aria-pressed="${document.documentElement.dataset.previews === "paused"}">${document.documentElement.dataset.previews === "paused" ? "Play" : "Pause"} previews</button><span class="muted fineprint">Illustrative previews · not customer projects</span></div><div class="service-grid">${list.map((s) => `<article class="service-card" data-service="${esc(s.id)}">${servicePreview(s.id)}<div class="service-top"><span class="service-icon">${icon(s.icon)}</span><span class="service-number">${String(s.sort).padStart(2, "0")}</span></div><h3>${esc(s.name)}</h3><p>${esc(s.description)}</p>${s.rating != null ? `<div class="service-rating" aria-label="Owner-set service score ${esc(s.rating)} out of 5">★ ${esc(s.rating)} / 5 <small>Owner-set service score · not customer reviews</small></div>` : `<div class="service-rating muted"><small>No service score published yet</small></div>`}<div class="service-meta"><span>Starting from <strong>${money(s.startingPrice)}</strong></span>${badge(s.available ? "Available" : "Unavailable")}</div><div class="service-links"><a class="btn primary service-order" href="#/order?service=${encodeURIComponent(s.id)}">${s.available ? "Order for this service" : "View availability"} ${icon("arrow-up-right")}</a>${wa(`🛠️ Service: ${s.name}\n📝 What I need: __________`, "Enquire", "enquire-link")}</div></article>`).join("")}</div>`;
}
function home() {
  return `<section class="hero"><div class="container hero-grid"><div class="hero-copy"><span class="eyebrow pill"><span class="live-dot"></span> YOUR DIGITAL PARTNER · KENYA</span><h1>${content.heroHeadline === INITIAL_CONTENT.heroHeadline ? 'Your Ideas.<br>Our Technology.<br><span class="gradient-text">Amazing Results.</span>' : esc(content.heroHeadline)}</h1><p>${esc(content.heroDescription)}</p><div class="button-row"><a class="btn primary" href="#/services">Explore Our Services ${icon("arrow-up-right")}</a><a class="btn outline" href="#/order">Place an Order ${icon("arrow-right")}</a></div><div class="hero-assurance"><span>${icon("shield-check")} Clear communication</span><span>${icon("sparkles")} Thoughtful results</span></div></div><div class="hero-art" aria-label="Digital services illustration"><div class="orb orb-one"></div><div class="orb orb-two"></div><div class="art-grid"></div><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="lab-core"><div class="core-inner">${icon("braces")}<span>DEV BRIAN</span><small>DIGITAL LAB</small></div></div><div class="float-card float-doc">${icon("file-text")}<span>Documents<small>Precision in every detail</small></span><span class="mini-dot"></span></div><div class="float-card float-code">${icon("code-xml")}<span>Digital solutions<small>Ideas, brought to life</small></span></div><div class="float-card float-design">${icon("layers")}<span>Creative design<small>Made to stand out</small></span></div><span class="art-caption">CLARITY × CREATIVITY × TECHNOLOGY</span></div></div></section><section class="stats-strip"><div class="container stats-grid"><div><strong>10</strong><span>Core digital services <small>10 available at launch</small></span></div><div><strong>01</strong><span>Connected experience <small>Request, track, collaborate</small></span></div><div><strong>KE</strong><span>Rooted in Kenya <small>Students & small businesses</small></span></div><div><strong>—</strong><span>Results that earn trust <small>Verified business metrics coming soon</small></span></div></div></section><section class="section container"><div class="section-heading"><div><span class="eyebrow">WHAT WE DO</span><h2>Big ideas. Expert execution.</h2><p>From the document on your desk to your next digital venture.</p></div><a class="text-link" href="#/services">All 10 services ${icon("arrow-right")}</a></div>${cards(services.filter((s) => ["assignment-formatting", "powerpoint-design", "website-development"].includes(s.id)))}${priceNote()}</section><section class="section why-section"><div class="container why-grid"><div><span class="eyebrow">THE DIGITAL LAB DIFFERENCE</span><h2>More than a service.<br>A partner in your progress.</h2><p>${esc(content.why)}</p><a class="btn outline" href="#/about">Meet the digital lab ${icon("arrow-up-right")}</a></div><div class="value-grid">${[
    [
      "scan-line",
      "Attention to detail",
      "Careful formatting, consistent design and work that feels considered.",
    ],
    [
      "messages-square",
      "Clear communication",
      "Understand the scope, the quote and the next step before work begins.",
    ],
    [
      "graduation-cap",
      "Student-friendly approach",
      "Practical support for academic documents, without doing your assessed work.",
    ],
    [
      "workflow",
      "One place, less friction",
      "Request a service, share your files and follow your project’s progress.",
    ],
  ]
    .map(
      ([i, t, d]) =>
        `<article class="value-card">${icon(i)}<h3>${t}</h3><p>${d}</p></article>`,
    )
    .join(
      "",
    )}</div></div></section><section class="section container"><div class="section-heading"><div><span class="eyebrow">TRUST, BUILT HONESTLY</span><h2>Real voices. When we’ve earned them.</h2><p>We don’t publish invented reviews or unverified business claims.</p></div></div><div class="testimonial-empty">${icon("quote")}<div><h3>Customer testimonials coming soon</h3><p>Clearly identified placeholder. Verified feedback will appear here with customers’ permission.</p></div><span class="badge">Awaiting real reviews</span></div></section>${cta()}`;
}
function cta() {
  return `<section class="container cta"><div><span class="eyebrow">LET’S MAKE IT HAPPEN</span><h2>Your next idea deserves<br>an amazing result.</h2><p>Tell us what you need. We’ll help you find the right next step.</p></div><a class="btn primary" href="#/order">Start your project ${icon("arrow-up-right")}</a></section>`;
}
function about() {
  return `<section class="container section">${heading("ABOUT THE LAB", "Clear thinking. Creative execution.", "A practical digital partner for the next chapter of your work.")}${ownerProfile()}<div class="two-col"><article class="panel about-panel"><span class="service-icon">${icon("braces")}</span><h2>Technology with a human touch.</h2><p>${esc(content.about)}</p><p>Led by ${esc(settings.owner)}, the lab focuses on accessible services, transparent expectations and responsible use of technology.</p><div class="button-row"><a class="btn primary" href="#/services">Discover our services ${icon("arrow-right")}</a></div></article><div class="stack"><article class="panel"><h3>Our purpose</h3><p>Make digital tasks clearer, save time on presentation and help customers communicate their ideas professionally.</p></article><article class="panel"><h3>Our approach</h3><p>Listen first. Agree a scope. Confirm a quotation. Deliver with care. Keep you updated along the way.</p></article><article class="panel"><h3>Academic integrity matters</h3><p>We format and present your original work. We do not write assessed assignments for submission, fabricate references or impersonate applicants.</p></article></div></div><article class="panel prose">${policies.aboutSections
    .slice(0, -1)
    .map(
      (s) =>
        `<section><h2>${esc(s.title)}</h2>${s.paragraphs.map((text) => `<p>${esc(text)}</p>`).join("")}</section>`,
    )
    .join("")}</article></section>${cta()}`;
}
function servicePage() {
  return `<section class="container section">${heading("OUR SERVICES", "One lab. Ten ways to move forward.", "Professional document craft, practical digital help and modern technology solutions.")}<div class="service-toolbar"><label class="search-field">${icon("search")}<input id="service-search" type="search" placeholder="Search services" aria-label="Search services"></label><span class="muted">10 launch services · flexible quotations</span></div><div id="service-list">${cards()}</div>${priceNote()}<div class="panel inline-panel"><div><h3>Not sure where to start?</h3><p>Describe your project and we’ll help identify the right service.</p></div><a class="btn outline" href="#/contact">Talk to the lab ${icon("arrow-up-right")}</a></div></section>`;
}
function pricing() {
  return `<section class="container section">${heading("TRANSPARENT PRICING", "Simple tasks. Clear rates. Bigger ideas. Custom quotes.", "A hybrid pricing model that matches the work — not a one-size-fits-all package.")}<div class="two-col pricing-intro"><article class="panel"><span class="service-icon">${icon("tag")}</span><h3>Fixed-price services</h3><p>A defined scope, a clear rate. Select the fixed option when your project fits the stated limits.</p></article><article class="panel"><span class="service-icon">${icon("messages-square")}</span><h3>Custom quotations</h3><p>For larger or specialised requests, we review your requirements and confirm a quote before work starts.</p></article></div>${priceNote()}<div class="pricing-table-wrap"><table class="pricing-table"><thead><tr><th>Service</th><th>Starting from</th><th>Fixed option</th><th>Typical delivery</th><th>Next step</th></tr></thead><tbody>${services.map((s) => `<tr><td><strong>${esc(s.name)}</strong><small>${esc(s.priceDescription)}</small>${!s.available ? badge("Unavailable") : ""}</td><td>${money(s.startingPrice)}</td><td>${s.fixedPrice != null ? money(s.fixedPrice) : "Not offered"}<small>${s.customQuote ? "Custom quote available" : "Defined scope only"}</small></td><td>${esc(s.deliveryTime)}</td><td><a href="#/order?service=${encodeURIComponent(s.id)}" class="btn small outline">${s.available ? "Request" : "Details"} ${icon("arrow-up-right")}</a></td></tr>`).join("")}</tbody></table></div><p class="muted fineprint">Delivery estimates are indicative, not guaranteed dates. Your confirmed quote and completion estimate appear in your order after review. No automatic payment processing is enabled.</p></section>`;
}
function field(label, name, type = "text", value = "", attrs = "") {
  return `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${attrs}><small class="field-error" data-error="${name}"></small></label>`;
}
function orderPage() {
  const s = serviceById(params().get("service"));
  return `<section class="container section narrow">${heading("PLACE AN ORDER", "Let’s bring your idea to life.", "Share the details. Review your request. Get a clear next step.")}<div class="steps"><span class="active">01 · Your details</span><span>02 · Review</span><span>03 · Confirmation</span></div>${!configured || !catalogReady || !legalReady ? `<div class="notice warning">${icon("plug-zap")}<span>${!configured ? "Backend setup is required. You can explore the form, but submission is disabled." : !catalogReady ? "The live service catalogue is unavailable. Submission is disabled until it loads." : "Business policies are still drafts. Production ordering is disabled until the owner approves the policies and completes launch checks."}</span></div>` : ""}<form id="order-form" class="panel" novalidate><div class="form-grid">${s ? `<div class="full confirmed-order-service"><input type="hidden" name="serviceId" value="${esc(s.id)}"><div class="selected-service"><div><span class="eyebrow">YOUR SELECTED SERVICE</span><h2>${esc(s.name)}</h2></div><button type="button" class="btn small outline" data-action="change-order-service">Change service</button></div><small data-error="serviceId" class="field-error"></small></div>` : `<label class="field full"><span>Select a service *</span><select name="serviceId" required><option value="">Choose your service</option>${services.map((x) => `<option value="${esc(x.id)}" ${s?.id === x.id ? "selected" : ""} ${!x.available ? "disabled" : ""}>${esc(x.name)} · ${money(x.startingPrice)}${!x.available ? " · Unavailable" : ""}</option>`).join("")}</select><small data-error="serviceId" class="field-error"></small></label>`}<div class="full service-summary" id="order-service-summary"></div>${field("Full name *", "fullName", "text", user && !user.isAnonymous ? accountName() : "", 'required autocomplete="name" maxlength="120"')}${field("Phone number *", "phone", "tel", "", 'required autocomplete="tel" placeholder="e.g. +254 …" maxlength="20"')}${field("Email address (optional)", "email", "email", !user?.isAnonymous ? user?.email || "" : "", 'autocomplete="email" maxlength="254"')}${field("Preferred delivery date *", "deliveryDate", "date", "", "required")}<label class="field full"><span>Your requirements *</span><textarea name="requirements" rows="5" minlength="10" maxlength="5000" required placeholder="Tell us about your project, scope, document length and any specific instructions."></textarea><small data-error="requirements" class="field-error"></small></label><label class="field full"><span>Pricing preference</span><select name="pricingMode"><option value="quote">Request a custom quotation</option><option value="fixed">Fixed-price scope, if available</option></select><small>We confirm the final quotation before starting work.</small></label><div class="field full"><span>Reference files (optional)</span><label class="upload-zone">${icon("cloud-upload")}<strong>Choose your reference documents</strong><small>PDF, Word, Excel, PowerPoint, JPG or PNG · 12 MB per file · up to 5 files</small><input id="order-files" type="file" multiple accept="${EXTENSIONS.map((e) => "." + e).join(",")}"></label><div id="selected-files"></div><small>Do not upload passwords, payment credentials or unnecessary identity documents.</small></div><label class="checkbox full"><input name="consent" type="checkbox" required><span>I agree to the <a href="#/terms" target="_blank" rel="noopener">terms of service</a>, acknowledge the <a href="#/privacy" target="_blank" rel="noopener">privacy policy</a> and confirm I may share these files.<small data-error="consent" class="field-error"></small></span></label></div><div class="form-footer"><span>${icon("lock-keyhole")} Your files stay private.</span><button class="btn primary" type="submit" ${!configured || !catalogReady || !legalReady ? "disabled" : ""}>Review my order ${icon("arrow-right")}</button></div></form><p class="muted fineprint">Guest orders receive a private verification code. Save it with your reference, or create an account in the same session to keep access in your dashboard.</p></section>`;
}
function updateServiceSummary() {
  const form = $("#order-form");
  if (!form) return;
  const s = serviceById(form.serviceId.value);
  $("#order-service-summary").innerHTML = s
    ? `${badge(s.available ? "Available" : "Unavailable")} <span>${money(s.startingPrice)} starting estimate · ${esc(s.deliveryTime)}</span><small>${esc(s.priceDescription)} </small>`
    : "";
  const fixed = form.pricingMode.querySelector('[value="fixed"]');
  fixed.disabled = !s || s.fixedPrice == null;
  if (fixed.disabled) form.pricingMode.value = "quote";
  form.pricingMode.querySelector('[value="quote"]').disabled = Boolean(
    s && !s.customQuote,
  );
  if (s && !s.customQuote && s.fixedPrice != null)
    form.pricingMode.value = "fixed";
}

function confirmServiceSelection(form) {
  const select = form.querySelector('select[name="serviceId"]');
  const chosen = serviceById(select?.value);
  if (!chosen) return;
  const label = select.closest(".field");
  label.innerHTML = `<input type="hidden" name="serviceId" value="${esc(chosen.id)}"><div class="selected-service"><div><span class="eyebrow">YOUR SELECTED SERVICE</span><h2>${esc(chosen.name)}</h2></div><button type="button" class="btn small outline" data-action="change-order-service">Change service</button></div><small data-error="serviceId" class="field-error"></small>`;
  label.classList.remove("field");
  updateServiceSummary();
}
document.addEventListener("change", (event) => {
  if (event.target.matches('#order-form select[name="serviceId"]')) confirmServiceSelection(event.target.form);
});

function reviewPage() {
  if (!reviewData) return go("/order");
  const s = serviceById(reviewData.serviceId);
  $("#main").innerHTML =
    `<section class="container section narrow">${heading("REVIEW YOUR REQUEST", "Everything look right?", "Your request is not submitted yet. Check the details before continuing.")}<div class="steps"><span>01 · Your details</span><span class="active">02 · Review</span><span>03 · Confirmation</span></div><article class="panel"><div class="section-heading"><h2>${esc(s.name)}</h2>${badge("Not submitted")}</div><dl class="detail-grid"><div><dt>Customer</dt><dd>${esc(reviewData.fullName)}</dd></div><div><dt>Phone</dt><dd>${esc(reviewData.phone)}</dd></div><div><dt>Email</dt><dd>${esc(reviewData.email || "Not provided")}</dd></div><div><dt>Preferred delivery</dt><dd>${fmtDate(reviewData.deliveryDate)}</dd></div><div><dt>Pricing preference</dt><dd>${reviewData.pricingMode === "fixed" ? money(s.fixedPrice) + " · subject to scope confirmation" : "Custom quotation"}</dd></div><div><dt>Files</dt><dd>${selectedFiles.length} attachments</dd></div></dl><h3>Requirements</h3><p class="preserve-text">${esc(reviewData.requirements)}</p><ul class="file-list">${selectedFiles.map((f) => `<li>${icon("file")} ${esc(f.name)} <small>${(f.size / 1024 / 1024).toFixed(2)} MB</small></li>`).join("")}</ul>${priceNote()}<div id="submit-progress" aria-live="polite"></div><div class="button-row form-footer"><button class="btn outline" data-action="edit-order">${icon("arrow-left")} Edit details</button><button class="btn primary" data-action="submit-order">Submit request ${icon("send")}</button></div></article></section>`;
  hydrate();
}
function confirmationPage() {
  if (!receipt)
    return `<section class="container section narrow">${heading("ORDER CONFIRMATION", "Your confirmation belongs here.")}<div class="empty-state">${icon("clipboard-list")}<h3>No recent submission in this session</h3><p>Track an existing order using its reference and private verification code.</p><a class="btn primary" href="#/track">Track my order</a></div></section>`;
  return `<section class="container section narrow"><div class="confirmation-icon">${icon("check")}</div>${heading("REQUEST RECEIVED", "Your project has a place in the lab.", "The database confirmed your request. We’ll review the scope before accepting work.")}<article class="panel"><div class="section-heading"><div><span class="eyebrow">YOUR ORDER REFERENCE</span><h2 class="reference">${esc(receipt.reference)}</h2></div>${badge(receipt.status)}</div><dl class="detail-grid"><div><dt>Selected service</dt><dd>${esc(serviceName(receipt.serviceId))}</dd></div><div><dt>Submitted</dt><dd>${fmtDate(receipt.createdAt)}</dd></div><div><dt>Payment status</dt><dd>Unpaid · quote pending</dd></div><div><dt>Next step</dt><dd>We review your requirements and confirm a quotation.</dd></div></dl><div class="notice warning"><span><strong>Save your private verification code</strong><code class="verification">${esc(receipt.trackingCode)}</code>You need both this code and your order reference to track a guest order. Do not share the code in WhatsApp or public messages.</span></div><div class="button-row"><button class="btn outline" data-action="save-receipt">${icon("download")} Save receipt</button><a class="btn primary" href="#/track">Track my order ${icon("arrow-right")}</a>${wa(`Hello, I would like to enquire about order ${receipt.reference}.`, "Discuss on WhatsApp")}</div></article><p class="muted">Want an account? <a href="#/dashboard?mode=signup">Register in this session</a> to connect this guest order to your customer dashboard.</p></section>`;
}
function trackPage() {
  return `<section class="container section narrow">${heading("TRACK MY ORDER", "Stay in the loop.", "Your order reference and private verification code keep your information protected.")}<form id="track-form" class="panel"><div class="form-grid">${field("Order reference *", "reference", "text", receipt?.reference || "", 'required placeholder="DBL-…" maxlength="50"')}${field("Private verification code *", "trackingCode", "password", receipt?.trackingCode || "", 'required autocomplete="off" maxlength="64"')}<div class="full"><button class="btn primary" type="submit">Find my order ${icon("search")}</button></div></div><p class="fineprint muted">Have an account? Your <a href="#/dashboard">customer dashboard</a> provides access without a code. Lost your code? Contact support; identity must be verified before access can be restored.</p></form><div id="tracking-result" class="result-space" aria-live="polite"></div></section>`;
}
function orderDetails(o, admin = false) {
  return `<article class="panel order-details"><div class="section-heading"><div><span class="eyebrow">ORDER DETAILS</span><h2 class="reference">${esc(o.reference)}</h2><p>${esc(o.serviceName || serviceName(o.serviceId))}</p></div>${badge(o.status)}</div><div class="progress-track">${["Pending", "Reviewed", "Accepted", "In Progress", "Completed"].map((s, i) => `<div class="${o.status === s ? "current" : STATUSES.indexOf(o.status) > STATUSES.indexOf(s) && o.status !== "Cancelled" ? "passed" : ""}"><span>${o.status === "Completed" || STATUSES.indexOf(o.status) > STATUSES.indexOf(s) ? icon("check") : i + 1}</span><small>${s}</small></div>`).join("")}</div>${["Awaiting Customer", "Cancelled"].includes(o.status) ? `<p class="notice">Current state: ${esc(o.status)}</p>` : ""}<dl class="detail-grid"><div><dt>Submission date</dt><dd>${fmtDate(o.createdAt)}</dd></div><div><dt>Payment status</dt><dd>${esc(o.paymentStatus)}</dd></div><div><dt>Preferred delivery</dt><dd>${fmtDate(o.deliveryDate)}</dd></div><div><dt>Estimated completion</dt><dd>${o.estimatedCompletion ? fmtDate(o.estimatedCompletion) : "To be confirmed after review"}</dd></div><div><dt>Confirmed quotation</dt><dd>${o.quotedPrice != null ? money(o.quotedPrice) : "Not yet confirmed"}</dd></div><div><dt>Pricing preference</dt><dd>${esc(o.pricingMode)}</dd></div></dl>${!o.limited ? `<h3>Requirements</h3><p class="preserve-text">${esc(o.requirements)}</p><h3>Documents</h3>${fileButtons(o)} ` : ""}<h3>Updates from the lab</h3>${o.updates?.length ? `<ol class="timeline">${o.updates.map((u) => `<li><span>${esc(u.message)}</span><small>${fmtDate(u.at)} · ${esc(u.status)}</small></li>`).join("")}</ol>` : '<p class="muted">No updates yet. Your request is waiting for review.</p>'}<div class="button-row">${wa(`Hello, I have a question about order ${o.reference}.`, "Order enquiry")}</div>${admin ? adminOrderForm(o) : ""}</article>`;
}
function fileButtons(o) {
  return o.files?.length
    ? `<ul class="file-list">${o.files.map((f) => `<li>${icon("file")}<span>${esc(f.name)}<small>${(f.size / 1024 / 1024).toFixed(2)} MB</small></span><button class="btn small outline" data-action="download-file" data-order="${esc(o.id)}" data-file="${esc(f.id)}">Download ${icon("download")}</button></li>`).join("")}</ul>`
    : '<p class="muted">No documents attached.</p>';
}
function authForm(admin = false) {
  const mode = params().get("mode") || "login";
  return `<section class="container section auth-width">${heading(admin ? "STAFF ACCESS" : "CUSTOMER PORTAL", admin ? "The lab, behind the scenes." : mode === "signup" ? "Make your projects feel connected." : mode === "reset" ? "Let’s recover your access." : "Welcome back to the lab.", admin ? "Administrator access is verified by the backend." : "Your documents, orders and updates — in one private place.")}<form id="auth-form" class="panel auth-card" data-mode="${mode}" data-admin="${admin}">${!configured ? '<div class="notice warning">Firebase is not configured. Authentication is unavailable.</div>' : ""}${mode === "signup" ? field("Full name", "name", "text", "", 'required autocomplete="name" maxlength="120"') : ""}${field("Email address", "email", "email", "", 'required autocomplete="email" maxlength="254"')}${mode !== "reset" ? field("Password", "password", "password", "", 'required minlength="12" autocomplete="' + (mode === "signup" ? "new-password" : "current-password") + '"') : ""}${mode === "signup" ? '<p class="muted fineprint">Use at least 12 characters. Registration sends an email verification link. An account created in the same guest session keeps its existing orders.</p><label class="checkbox"><input name="terms" type="checkbox" required><span>I agree to the <a href="#/terms">terms of service</a> and acknowledge the <a href="#/privacy">privacy policy</a>.</span></label>' : ""}${mode === "login" ? `<label class="checkbox google-consent"><input name="googleConsent" type="checkbox"><span>For Google sign-in, I agree to the <a href="#/terms">terms</a> and acknowledge the <a href="#/privacy">privacy policy</a>.</span></label>` : ""}${mode !== "reset" ? `<div class="auth-orbit" aria-hidden="true"><span>✦</span><span>✧</span><span>✦</span></div><button class="btn google-btn full-btn" type="button" data-action="google-auth" ${!configured ? "disabled" : ""}><span class="google-mark" aria-hidden="true">G</span> Continue with Google</button><div class="auth-divider"><span>or use email</span></div>` : ""}<button class="btn primary full-btn" type="submit" ${!configured ? "disabled" : ""}>${mode === "signup" ? "Create account" : mode === "reset" ? "Send reset email" : "Sign in"} ${icon("arrow-right")}</button><div class="auth-links">${mode === "login" ? `<a href="#/${admin ? "admin" : "dashboard"}?mode=reset">Forgot password?</a>${!admin ? '<a href="#/dashboard?mode=signup">Create an account</a>' : ""}` : `<a href="#/${admin ? "admin" : "dashboard"}">Back to sign in</a>`}</div><div id="auth-result" aria-live="polite"></div></form></section>`;
}
function customerShell() {
  return `<section class="container section">${heading("CUSTOMER DASHBOARD", `Welcome back, ${esc(accountName())}.`, "A clear view of your projects, documents and next steps.")}<div class="dashboard-layout"><aside class="dashboard-sidebar"><div class="profile-avatar avatar-initial"><span>${avatarInitial()}</span></div><strong>${esc(accountName())}</strong><small>${esc(user.email)}</small>${["orders", "documents", "notifications", "profile"].map((tab) => `<button class="sidebar-link ${dashboardTab === tab ? "active" : ""}" data-action="customer-tab" data-tab="${tab}">${icon({ orders: "clipboard-list", documents: "files", notifications: "bell", profile: "user-round" }[tab])}${tab === "orders" ? "My orders" : tab[0].toUpperCase() + tab.slice(1)}</button>`).join("")}<a class="sidebar-link" href="#/contact">${icon("life-buoy")} Contact support</a><button class="sidebar-link" data-action="logout">${icon("log-out")} Sign out</button>${ownerWorkspace() ? '<a class="sidebar-link owner-shortcut" href="#/admin">Administrator dashboard</a><a class="sidebar-link owner-shortcut" href="#/admin?tab=profile">Upload my profile photo</a>' : ""}</aside><div id="dashboard-body" class="dashboard-body"><div class="loading">Loading your private workspace…</div></div></div></section>`;
}
function empty(title, text, link = "/order", label = "Place an order") {
  return `<div class="empty-state">${icon("inbox")}<h3>${esc(title)}</h3><p>${esc(text)}</p>${link ? `<a class="btn primary" href="#${link}">${label} ${icon("arrow-right")}</a>` : ""}</div>`;
}
function ordersTable(orders, admin = false) {
  if (!orders.length)
    return empty(
      "No orders to show",
      admin
        ? "No requests match these filters."
        : "Your next project starts with a simple request.",
      admin ? null : "/order",
    );
  return `<div class="table-scroll"><table><thead><tr><th>Reference / service</th>${admin ? "<th>Customer</th>" : ""}<th>Submitted</th><th>Status</th><th>Payment</th><th></th></tr></thead><tbody>${orders.map((o) => `<tr><td><strong>${esc(o.reference)}</strong><small>${esc(o.serviceName || serviceName(o.serviceId))}</small></td>${admin ? `<td>${esc(o.fullName)}<small>${esc(o.phone)}</small></td>` : ""}<td>${fmtDate(o.createdAt)}</td><td>${badge(o.status)}</td><td>${esc(o.paymentStatus)}</td><td><button class="btn small outline" data-action="${admin ? "admin" : "customer"}-order" data-id="${esc(o.id)}">View ${icon("arrow-right")}</button></td></tr>`).join("")}</tbody></table></div>`;
}
let customerOrders = [],
  customerPageToken = null;
let customerViewSequence = 0;
async function loadCustomer(more = false) {
  const sequence = ++customerViewSequence;
  const body = $("#dashboard-body");
  if (!body) return;
  try {
    if (dashboardTab === "profile") {
      body.innerHTML = `<div class="profile-hero"><div class="profile-avatar avatar-initial"><span>${avatarInitial()}</span></div><div><span class="eyebrow">YOUR ACCOUNT</span><h2>${esc(accountName())}</h2><p>${esc(user.email || "")}</p></div></div><form id="profile-form" class="panel"><h2>Edit your details</h2><p class="muted">Your display name appears in your dashboard and helps personalise WhatsApp enquiries.</p><div class="form-grid">${field("Display name", "displayName", "text", accountName(), 'required autocomplete="name" maxlength="120"')}<label class="field"><span>Email address</span><input value="${esc(user.email || "")}" disabled><small>Email is managed securely by Firebase.</small></label></div><div class="button-row"><button class="btn primary" type="submit">Save my name ${icon("check")}</button><button class="btn outline" type="button" data-action="account-reset">Send password reset</button></div></form>${ownerWorkspace() ? `<article class="panel owner-edit-callout"><span class="service-icon">${icon("sparkles")}</span><div><h2>Your public founder profile</h2><p>Add your portrait, edit the name visitors see and manage your Instagram and X links.</p><a class="btn primary" href="#/admin?tab=profile">Open public profile editor ${icon("arrow-up-right")}</a></div></article>` : ""}`;
      hydrate();
      return;
    }
    const data = await api.call("myOrders", {
      cursor: more ? customerPageToken : null,
    });
    if (current() !== "/dashboard" || sequence !== customerViewSequence || !body.isConnected) return;
    customerOrders = more ? [...customerOrders, ...data.orders] : data.orders;
    customerPageToken = data.nextCursor;
    let html = "";
    if (dashboardTab === "orders") {
      const active = customerOrders.filter(
        (o) => !["Completed", "Cancelled"].includes(o.status),
      ).length;
      html = `<div class="mini-stats"><article><span>Orders loaded</span><strong>${customerOrders.length}</strong></article><article><span>Active in this view</span><strong>${active}</strong></article><article><span>Completed in this view</span><strong>${customerOrders.filter((o) => o.status === "Completed").length}</strong></article></div><div class="panel"><div class="section-heading"><h2>My orders & history</h2><a class="btn small primary" href="#/order">New order ${icon("plus")}</a></div>${ordersTable(customerOrders)}</div>`;
    } else if (dashboardTab === "documents") {
      const docs = customerOrders.filter((o) => o.files?.length);
      html = docs.length
        ? docs
            .map(
              (o) =>
                `<article class="panel"><h3>${esc(o.reference)}</h3>${fileButtons(o)}</article>`,
            )
            .join("")
        : empty(
            "No documents yet",
            "Documents uploaded with your orders appear here.",
          );
    } else {
      const updates = customerOrders
        .flatMap((o) =>
          (o.updates || []).map((u) => ({ ...u, reference: o.reference })),
        )
        .sort((a, b) => b.at.localeCompare(a.at));
      html = updates.length
        ? `<article class="panel"><h2>Order notifications</h2><p class="muted">Updates are shown in your dashboard; automated email and SMS notifications are not enabled.</p><ol class="timeline">${updates.map((u) => `<li><strong>${esc(u.reference)} · ${esc(u.status)}</strong><span>${esc(u.message)}</span><small>${fmtDate(u.at)}</small></li>`).join("")}</ol></article>`
        : empty(
            "You’re all caught up",
            "Administrator updates will appear here.",
            null,
          );
    }
    body.innerHTML =
      html +
      (customerPageToken
        ? '<button class="btn outline" data-action="more-customer">Load more history</button>'
        : "");
    hydrate();
  } catch (e) {
    if (sequence !== customerViewSequence || !body.isConnected) return;
    body.innerHTML = `<article class="panel"><h2>${dashboardTab === "notifications" ? "Your notifications" : dashboardTab === "documents" ? "Your documents" : "Your orders"}</h2><p class="muted">Your account is signed in. This request failed; it does not mean your history is empty.</p></article>` + requestProblem("Could not load private history", e, "reload-customer");
    hydrate();
  }
}
function adminShell() {
  return `<section class="container section admin-section">${heading("ADMINISTRATION", "Your lab. Under control.", "Live operational data, customer requests and business settings.")}<div class="owner-command-bar"><div><span class="eyebrow">YOUR OWNER WORKSPACE</span><h2>Dashboard, profile and launch controls</h2><p>No need to search the menus: add your portrait here.</p></div><div class="button-row"><a class="btn primary" href="#/admin?tab=profile">Upload my profile photo ${icon("camera")}</a><button class="btn outline" data-action="admin-tab" data-tab="overview">Dashboard ${icon("layout-dashboard")}</button></div></div>${!isAdmin ? '<div class="notice warning">Owner workspace is open. Server-issued administrator access is not active yet. You can prepare your profile locally; publishing and private data remain protected. Use Activate owner access below.</div>' : ''}<div class="owner-launch panel"><button class="btn primary" data-action="owner-retry">Activate owner access</button><button class="btn outline" data-action="initialize-site">Initialize live catalogue</button><a class="btn outline" href="#/setup">Deployment checklist</a><p class="fineprint muted">Initialization safely adds missing catalogue records; it never overwrites your prices or approves draft policies.</p></div><div class="dashboard-layout"><aside class="dashboard-sidebar">${[
    ["overview", "layout-dashboard", "Overview"],
    ["orders", "clipboard-list", "Orders"],
    ["services", "layers", "Services & prices"],
    ["customers", "users-round", "Customers"],
    ["content", "file-pen-line", "Website content"],
    ["profile", "user-round", "My public profile"],
    ["settings", "settings-2", "Business settings"],
  ]
    .map(
      ([tab, i, l]) =>
        `<button class="sidebar-link" data-action="admin-tab" data-tab="${tab}">${icon(i)}${l}</button>`,
    )
    .join(
      "",
    )}<a class="sidebar-link" href="#/dashboard">${icon("user-round")} Customer portal</a><button class="sidebar-link" data-action="logout">${icon("log-out")} Sign out</button></aside><div id="admin-body" class="dashboard-body"><div class="loading">Verifying access and loading live data…</div></div></div></section>`;
}
function adminOrderForm(o) {
  return `<form id="admin-order-form" data-id="${esc(o.id)}" data-version="${o.version || 1}" class="admin-edit"><h3>Manage this request</h3><dl class="detail-grid"><div><dt>Customer</dt><dd>${esc(o.fullName)} · ${esc(o.phone)}</dd></div><div><dt>Email</dt><dd>${esc(o.email || "Not provided")}</dd></div></dl><div class="form-grid"><label class="field"><span>Order status</span><select name="status">${STATUSES.map((s) => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}</select></label><label class="field"><span>Payment status (manual record)</span><select name="paymentStatus">${PAYMENTS.map((s) => `<option ${s === o.paymentStatus ? "selected" : ""}>${s}</option>`).join("")}</select></label>${field("Estimated completion", "estimatedCompletion", "date", o.estimatedCompletion || "")}${field("Confirmed quotation (KSh)", "quotedPrice", "number", o.quotedPrice ?? "", 'min="0" step="1" max="10000000"')}<label class="field full"><span>Customer-visible update *</span><textarea name="message" required rows="3" maxlength="2000" placeholder="Explain the next step, quote or any change."></textarea></label><label class="field full"><span>Internal staff note (not visible to customers)</span><textarea name="internalNote" rows="3" maxlength="2000"></textarea></label></div><p class="muted fineprint">Use Accepted to accept or Cancelled to reject a request. Every change is recorded in the order history. A payment status is a manual record, not proof of a processed transaction.</p><button type="submit" class="btn primary">Save update ${icon("check")}</button></form><h3 class="history-heading">Internal history</h3><div id="internal-history"><span class="muted">Loading audit history…</span></div>`;
}
function trendPoints(values, w = 560, h = 150, scaleMax = 0) {
  if (!values.length) values = [0];
  const max = Math.max(...values, scaleMax, 1), step = values.length > 1 ? w / (values.length - 1) : 0;
  return values.map((v, i) => `${Math.round(i * step)},${Math.round(h - (v / max) * (h - 16) - 8)}`).join(" ");
}
function trendArea(values, w = 560, h = 150, scaleMax = 0) {
  const pts = trendPoints(values, w, h, scaleMax);
  return `M0,${h} L${pts.replaceAll(" ", " L")} L${w},${h} Z`;
}
function adminDashboard(data = {}, a) {
  data = { total: "—", active: "—", completed: "—", recent: null, ...data };
  const days = a?.days || [], weekly = a?.weeks || [], months = a?.months || [], top = a?.topServices || [];
  const dayValues = days.map((d) => d.orders), weekValues = weekly.map((d) => d.customers || 0);
  const dailyMax = Math.max(1, ...dayValues, ...days.map(d => d.customers || 0));
  const statuses = ["Pending", "Reviewed", "Accepted", "In Progress", "Awaiting Customer", "Completed", "Cancelled"];
  const colors = ["#fbbf24", "#a78bfa", "#60a5fa", "#22d3ee", "#f472b6", "#34d399", "#fb7185"];
  const totalStatus = Math.max(1, statuses.reduce((n, st) => n + (a?.statusCounts?.[st] || 0), 0));
  let cursor = 0;
  const hasStatus = statuses.some(st => (a?.statusCounts?.[st] || 0) > 0);
  const donut = colors.map((c, i) => { const n = a?.statusCounts?.[statuses[i]] || 0; const start = cursor; cursor += n / totalStatus * 100; return `${c} ${start}% ${cursor}%`; }).join(", ");
  const maxTop = Math.max(1, ...top.map((x) => x.count));
  const kpis = [
    ["Total orders", data.total, "clipboard-list", "across your workspace"],
    ["New this week", a?.totals?.newWeek ?? "—", "calendar-days", "account registrations"],
    ["Active work", data.active, "activity", "currently in progress"],
    ["Completed", data.completed, "badge-check", "successfully delivered"],
    ["Registered users", a?.totals?.customers ?? "—", "users-round", "synced account records"],
  ];
  return `<div class="admin-welcome"><div><span class="eyebrow">LIVE OPERATIONS</span><h2>Good to see you, ${esc(accountName())}.</h2><p>Here is how the lab is moving today.</p></div><div class="admin-live"><span></span> ${data.total === "—" ? "Awaiting connection" : "Loaded"} · ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div></div>
  <div class="kpi-grid">${kpis.map(([label, value, ico, note], i) => `<article class="kpi-card kpi-${i + 1}"><div class="kpi-icon">${icon(ico)}</div><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`).join("")}</div>
  <div class="analytics-grid">
    <article class="panel chart-panel wide"><div class="section-heading"><div><span class="eyebrow">REQUEST VOLUME</span><h3>Daily orders and registrations</h3></div><span class="chart-total">${dayValues.reduce((x, y) => x + y, 0)} in period</span></div>${a ? `<div class="chart-wrap"><svg viewBox="0 0 560 150" role="img" aria-label="Daily order trend"><defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa" stop-opacity=".45"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient></defs><path d="${trendArea(dayValues, 560, 150, dailyMax)}" fill="url(#areaFill)"/><polyline points="${trendPoints(dayValues, 560, 150, dailyMax)}" fill="none" stroke="#b794ff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${trendPoints(days.map(d => d.customers || 0), 560, 150, dailyMax)}" fill="none" stroke="#5eead4" stroke-width="2" stroke-dasharray="5 4"/></svg><div class="chart-series"><span><i class="orders-key"></i>Orders</span><span><i class="registrations-key"></i>Registrations</span></div><details class="chart-data"><summary>Daily figures · last 14 days</summary><div class="table-scroll"><table><thead><tr><th>Date</th><th>Orders</th><th>Registrations</th></tr></thead><tbody>${days.map(d => `<tr><td>${esc(d.day)}</td><td>${d.orders}</td><td>${d.customers || 0}</td></tr>`).join("")}</tbody></table></div></details><div class="chart-axis"><span>${days[0]?.day?.slice(5) || ""}</span><span>Today</span></div></div>` : '<div class="chart-empty">Deploy the updated backend functions to activate live trend charts.</div>'}</article>
    <article class="panel chart-panel"><div class="section-heading"><div><span class="eyebrow">WORKLOAD</span><h3>Status mix · last 90 days</h3></div></div>${a ? `<div class="donut-row"><div class="donut" style="background:conic-gradient(${hasStatus ? donut : "#2a2738 0 100%"})"><span><b>${a?.totals?.periodOrders || 0}</b><small>period orders</small></span></div><ul class="legend">${statuses.map((st, i) => `<li><i style="background:${colors[i]}"></i>${st}<b>${a.statusCounts?.[st] || 0}</b></li>`).join("")}</ul></div>` : '<div class="chart-empty">Status data will appear here.</div>'}</article>
    <article class="panel chart-panel"><div class="section-heading"><div><span class="eyebrow">DEMAND</span><h3>Most requested · last 90 days</h3></div></div>${top.length ? `<div class="bar-list">${top.map((x, i) => `<div class="bar-row"><span>${esc(x.name)}</span><b>${x.count}</b><div><i style="width:${x.count / maxTop * 100}%;animation-delay:${i * .08}s"></i></div></div>`).join("")}</div>` : '<div class="chart-empty">Service demand appears after the first confirmed orders.</div>'}</article>
    <article class="panel chart-panel"><div class="section-heading"><div><span class="eyebrow">GROWTH</span><h3>New registrations by week</h3></div></div>${a ? `<div class="week-bars">${weekly.map((w, i) => `<div><span>${w.customers || 0}</span><i style="height:${(w.customers || 0) / Math.max(1, ...weekValues) * 100}%;animation-delay:${i * .06}s"></i><small>${w.label}</small></div>`).join("")}</div>` : '<div class="chart-empty">Registration trends require the analytics function.</div>'}</article>
    <article class="panel chart-panel"><span class="eyebrow">WEEKLY REQUESTS</span><h3>Orders by week</h3><div class="bar-list">${weekly.map(w => `<div class="bar-row"><span>${esc(w.label)}</span><b>${w.orders}</b><div><i style="width:${w.orders / Math.max(1, ...weekly.map(x => x.orders)) * 100}%"></i></div></div>`).join("") || '<p class="muted">Deploy analytics to load weekly totals.</p>'}</div></article>
    <article class="panel chart-panel"><span class="eyebrow">MONTHLY ACTIVITY</span><h3>Orders and registrations</h3><div class="monthly-chart" role="img" aria-label="Monthly order and registration totals">${months.map(m => { const max = Math.max(1, ...months.flatMap(x => [x.orders, x.customers])); return `<div class="monthly-group"><div class="monthly-pair"><div><b>${m.orders}</b><i class="monthly-orders" style="height:${m.orders / max * 100}%"></i></div><div><b>${m.customers}</b><i class="monthly-registrations" style="height:${m.customers / max * 100}%"></i></div></div><small>${esc(m.label)}</small></div>`; }).join("")}</div><div class="chart-series"><span><i class="orders-key"></i>Orders</span><span><i class="registrations-key"></i>Registrations</span></div><div class="table-wrap"><table><thead><tr><th>Month</th><th>Orders</th><th>Registrations</th></tr></thead><tbody>${months.map(m => `<tr><td>${esc(m.label)}</td><td>${m.orders}</td><td>${m.customers}</td></tr>`).join("")}</tbody></table></div><p class="fineprint muted">Three calendar months; verified server records of account creation within the last 90 days.</p></article>
  </div>
  <article class="panel recent-panel"><div class="section-heading"><div><span class="eyebrow">ACTIVITY</span><h3>Latest requests</h3></div><a class="text-link" href="#/admin?tab=orders">Manage all orders ${icon("arrow-right")}</a></div>${data.recent ? ordersTable(data.recent, true) : '<div class="chart-empty">Recent orders have not loaded. They are not being reported as zero.</div>'}</article>`;
}
let adminViewSequence = 0;
function requestProblem(label, e, action = "admin-tab", tab = "overview") {
  return `<article class="request-problem notice warning" role="status"><strong>${esc(label)}</strong><p>${esc(friendlyError(e))}</p><small>Error: ${esc(e?.code || "unknown")} · Check Firebase Functions logs for the underlying cause.</small><div class="button-row"><button class="btn outline small" data-action="${action}" data-tab="${esc(tab)}">Retry</button><a class="btn outline small" href="#/admin?tab=profile">Open profile uploader</a><a class="btn outline small" href="#/setup">Setup checklist</a></div></article>`;
}
async function adminView(tab = "overview") {
  const body = $("#admin-body");
  if (!body) return;
  const sequence = ++adminViewSequence;
  document.querySelectorAll('[data-action="admin-tab"]').forEach(el => {
    el.classList.toggle("active", el.dataset.tab === tab);
    el.setAttribute("aria-current", el.dataset.tab === tab ? "page" : "false");
  });
  body.innerHTML = tab === "overview" ? adminDashboard({}, null) : '<div class="loading">Loading live data…</div>';
  hydrate();
  try {
    if (tab === "overview") {
      const [overview, analytics] = await Promise.allSettled([api.call("adminOverview"), api.call("adminAnalytics")]);
      if (sequence !== adminViewSequence || !body.isConnected) return;
      body.innerHTML = (overview.status === "rejected" ? requestProblem("Order summary could not connect", overview.reason) : "") +
        (analytics.status === "rejected" ? requestProblem("Analytics could not connect", analytics.reason) : "") +
        adminDashboard(overview.status === "fulfilled" ? overview.value : {}, analytics.status === "fulfilled" ? analytics.value : null);
    } else if (tab === "orders") {
      await loadAdminOrders();
      return;
    } else if (tab === "services") {
      body.innerHTML = `<article class="panel"><h2>Services & pricing</h2><p class="muted">All public prices are stored in Firestore. The initial catalogue contains exactly ten services.</p>${services.map((s) => `<form class="service-edit" data-id="${esc(s.id)}"><h3>${String(s.sort).padStart(2, "0")} · ${esc(s.name)}</h3><div class="form-grid"><label class="field full"><span>Description</span><textarea name="description" required maxlength="1000">${esc(s.description)}</textarea></label>${field("Service score (0–5, optional)", "rating", "number", s.rating ?? "", 'min="0" max="5" step="0.1"')}<p class="muted fineprint full">This is an owner-set service score, not a customer-review average. Leave blank to hide.</p>${field("Starting price (KSh)", "startingPrice", "number", s.startingPrice, 'required min="0" max="10000000" step="1"')}${field("Fixed price (blank = not offered)", "fixedPrice", "number", s.fixedPrice ?? "", 'min="0" max="10000000" step="1"')}${field("Pricing scope", "priceDescription", "text", s.priceDescription, 'required maxlength="500"')}${field("Estimated delivery", "deliveryTime", "text", s.deliveryTime, 'required maxlength="120"')}<label class="checkbox"><input type="checkbox" name="available" ${s.available ? "checked" : ""}>Available for orders</label><label class="checkbox"><input type="checkbox" name="customQuote" ${s.customQuote ? "checked" : ""}>Custom quotations enabled</label><label class="checkbox full"><input type="checkbox" name="placeholder" ${s.placeholder ? "checked" : ""}>Clearly label this as a placeholder rate</label></div><button class="btn small primary" type="submit">Save this service</button></form>`).join("")}</article>`;
    } else if (tab === "customers") {
      await loadCustomers();
      return;
    } else if (tab === "profile") {
      body.innerHTML = `<div class="profile-editor-head"><div><span class="eyebrow">PUBLIC FOUNDER PROFILE</span><h2>This is what visitors see</h2><p>Your name, portrait, bio and social links appear on the About page and footer.</p></div><a class="btn small outline" href="#/about">Preview on site ${icon("arrow-up-right")}</a></div><form id="profile-form" class="panel profile-editor"><div class="form-grid">${field("Public name", "profileName", "text", settings.profileName || settings.owner, 'required maxlength="120"')}${photoEditorMarkup(settings.profilePhotoUrl)}<label class="field full"><span>Short bio</span><textarea name="profileBio" rows="4" maxlength="1000">${esc(settings.profileBio || "")}</textarea></label>${field("Instagram handle", "instagram", "text", settings.instagram || "", 'maxlength="80" placeholder="_.encrypted_soul"')}${field("X / Twitter handle", "twitter", "text", settings.twitter || "", 'maxlength="80" placeholder="devbriann"')}${field("Public email", "email", "email", settings.email || "", 'maxlength="254"')}</div><p class="muted fineprint">Enter handles without @ or a full URL. Social links are encoded safely; photos are stored through the administrator-checked upload endpoint.</p><button class="btn primary" type="submit">Publish my profile ${icon("check")}</button><div id="profile-save-result" aria-live="polite"></div></form>`;
      initPhotoEditor(body);
    } else if (tab === "content") {
      body.innerHTML = `<form id="content-form" class="panel"><h2>Website content</h2>${field("Hero headline", "heroHeadline", "text", content.heroHeadline, 'required maxlength="160"')}<label class="field"><span>Hero description</span><textarea name="heroDescription" required maxlength="600">${esc(content.heroDescription)}</textarea></label><label class="field"><span>About the business</span><textarea name="about" rows="5" required maxlength="3000">${esc(content.about)}</textarea></label><label class="field"><span>Why choose us introduction</span><textarea name="why" required maxlength="1000">${esc(content.why)}</textarea></label><p class="muted fineprint">Testimonials and business metrics remain honest placeholders until a verified publishing workflow is added. Content is rendered as plain text, never executable HTML.</p><button class="btn primary" type="submit">Save website content</button></form>`;
    } else {
      body.innerHTML = `<form id="settings-form" class="panel"><h2>Business settings</h2><div class="form-grid">${field("Business name", "name", "text", settings.name, 'required maxlength="120"')}${field("Owner", "owner", "text", settings.owner, 'required maxlength="120"')}${field("Public profile name", "profileName", "text", settings.profileName || settings.owner, 'required maxlength="120"')}${photoEditorMarkup(settings.profilePhotoUrl)}<label class="field full"><span>Public profile bio</span><textarea name="profileBio" maxlength="1000">${esc(settings.profileBio || "")}</textarea><small>Add your own photo above. The founder badge is server-managed.</small></label>${field("Tagline", "tagline", "text", settings.tagline, 'required maxlength="160"')}${field("Location", "location", "text", settings.location, 'required maxlength="120"')}${field("WhatsApp number (international digits)", "whatsapp", "tel", settings.whatsapp, 'maxlength="20" placeholder="Not configured"')}${field("Business email", "email", "email", settings.email, 'maxlength="254" placeholder="Not configured"')}${field("Business hours", "hours", "text", settings.hours, 'maxlength="200" placeholder="Not configured"')}${field("Instagram handle", "instagram", "text", settings.instagram || "", 'maxlength="80"')}${field("X / Twitter handle", "twitter", "text", settings.twitter || "", 'maxlength="80"')}<label class="field"><span>Currency</span><input value="KSh" disabled><small>Prices use Kenyan shillings.</small></label></div><button class="btn primary" type="submit">Save business settings</button></form>`;
      initPhotoEditor(body);
    }
    hydrate();
  } catch (e) {
    if (sequence !== adminViewSequence || !body.isConnected) return;
    body.innerHTML = requestProblem("This section could not connect", e, "admin-tab", tab);
    hydrate();
  }
}
async function loadAdminOrders() {
  const sequence = adminViewSequence;
  const body = $("#admin-body");
  const data = await api.call("adminOrders", {
    search: adminSearch,
    status: adminFilter,
    sort: adminSort,
    cursor: adminCursor,
  });
  if (!body?.isConnected || sequence !== adminViewSequence) return;
  body.innerHTML =
    `<article class="panel"><div class="section-heading"><h2>Order management</h2><span class="muted">${data.orders.length} in this page</span></div><form id="admin-filter" class="filter-bar"><input type="search" name="search" placeholder="Search reference, name, email or phone" value="${esc(adminSearch)}" aria-label="Search orders"><select name="status" aria-label="Filter by status"><option value="">All statuses</option>${STATUSES.map((s) => `<option ${s === adminFilter ? "selected" : ""}>${s}</option>`).join("")}</select><select name="sort" aria-label="Sort orders"><option value="desc" ${adminSort === "desc" ? "selected" : ""}>Newest first</option><option value="asc" ${adminSort === "asc" ? "selected" : ""}>Oldest first</option></select><button class="btn small primary" type="submit">Apply</button></form><p class="muted fineprint">Search matches the beginning of a reference, name, email or phone. Every page is limited to 20 orders.</p>${ordersTable(data.orders, true)}<div class="pagination"><button class="btn small outline" data-action="admin-prev" ${!adminBack.length ? "disabled" : ""}>${icon("arrow-left")} Previous</button><button class="btn small outline" data-action="admin-next" data-cursor="${esc(data.nextCursor || "")}" ${!data.nextCursor ? "disabled" : ""}>Next ${icon("arrow-right")}</button></div></article>`;
  hydrate();
}
let customerCursor = null,
  customerBack = [],
  customerSearch = "";
async function loadCustomers() {
  const sequence = adminViewSequence;
  const body = $("#admin-body");
  const data = await api.call("adminCustomers", {
    cursor: customerCursor,
    search: customerSearch,
  });
  $("#admin-body").innerHTML =
    `<article class="panel"><h2>Customer directory</h2><form id="customer-filter" class="filter-bar"><input type="search" name="search" value="${esc(customerSearch)}" placeholder="Search name, phone or email" aria-label="Search customers"><button class="btn small primary">Search</button></form><p class="muted fineprint">Customer records are created when an order is submitted. Suspension blocks new requests, not access to existing records. Roles are granted only through the trusted owner setup script.</p>${data.customers.length ? `<div class="table-scroll"><table><thead><tr><th>Customer</th><th>Contact</th><th>Status</th><th>Actions</th></tr></thead><tbody>${data.customers.map((c) => `<tr><td>${esc(c.name)}<small>${esc(c.id)}</small></td><td>${esc(c.phone)}<small>${esc(c.email || "No email supplied")}</small></td><td>${badge(c.suspended ? "Suspended" : "Active")}</td><td><button class="btn small outline" data-action="customer-suspend" data-id="${esc(c.id)}" data-suspended="${!c.suspended}">${c.suspended ? "Restore ordering" : "Suspend ordering"}</button></td></tr>`).join("")}</tbody></table></div>` : empty("No customers match", "Records appear after a confirmed order.", null)}<div class="pagination"><button class="btn small outline" data-action="customers-prev" ${!customerBack.length ? "disabled" : ""}>Previous</button><button class="btn small outline" data-action="customers-next" data-cursor="${esc(data.nextCursor || "")}" ${!data.nextCursor ? "disabled" : ""}>Next</button></div></article>`;
  hydrate();
}
function contact() {
  return `<section class="container section">${heading("CONTACT US", "Good work starts with a conversation.", "Tell us what you’re planning. Let’s make the next step clear.")}<div class="two-col"><article class="panel"><h2>Talk to the digital lab</h2><dl class="contact-list"><div>${icon("map-pin")}<span><dt>Location</dt><dd>${esc(settings.location)} · Digital service enquiries</dd></span></div><div>${icon("mail")}<span><dt>Email</dt><dd>${settings.email ? `<a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a>` : "To be configured by the business owner"}</dd></span></div><div>${icon("clock-3")}<span><dt>Business hours</dt><dd>${esc(settings.hours || "To be configured")}</dd></span></div><div>${icon("message-circle")}<span><dt>WhatsApp</dt><dd>${esc(settings.whatsapp || "To be configured")}</dd></span></div></dl>${wa("Hello, I would like to discuss a digital services project.", "Chat on WhatsApp", "btn primary")}</article><form id="enquiry-form" class="panel"><h2>Make your enquiry clear</h2><p class="muted">This opens WhatsApp with your message. It does not create an order or submit to a database.</p>${field("Your name", "name", "text", !user?.isAnonymous ? user?.displayName || "" : "", 'required autocomplete="name" maxlength="120"')}${field("Email (optional, included only in your WhatsApp message)", "email", "email", !user?.isAnonymous ? user?.email || "" : "", 'autocomplete="email" maxlength="254"')}<label class="field"><span>Service of interest (optional)</span><select name="service"><option value="">General enquiry</option>${services.map((s) => `<option value="${esc(s.name)}">${esc(s.name)}</option>`).join("")}</select></label><label class="field"><span>Your message</span><textarea name="message" rows="5" required maxlength="3000" placeholder="What would you like help with?"></textarea></label><button class="btn outline" type="submit">Continue on WhatsApp ${icon("arrow-up-right")}</button><p class="fineprint muted">For tracked requests and document uploads, <a href="#/order">place an order</a>.</p></form></div></section>`;
}
function policyNavigation() {
  return `<nav class="button-row" aria-label="Business policies">${Object.values(
    policies.documents,
  )
    .map(
      (doc) =>
        `<a class="btn small outline" href="#${esc(doc.path)}">${esc(doc.title)}</a>`,
    )
    .join("")}</nav>`;
}
function policyPage(key) {
  const doc = policies.documents[key];
  return `<section class="container section narrow">${heading("BUSINESS POLICIES", doc.title, "Clear expectations for your documents, projects and personal information.")}<div class="notice warning"><span><strong>${esc(policies.meta.status)}</strong><br>Version: ${esc(policies.meta.version)} · Effective date: ${esc(policies.meta.effectiveDate)}<br>These are proposed policies. Missing legal identity, contacts, operating procedures and owner decisions must be completed before launch.</span></div>${policyNavigation()}<article class="panel prose">${doc.sections.map((s) => `<section><h2>${esc(s.title)}</h2>${s.paragraphs.map((text) => `<p>${esc(text)}</p>`).join("")}</section>`).join("")}<a class="btn outline" href="#/contact">Contact the business</a></article>${policyNavigation()}</section>`;
}
function terms() {
  return policyPage("terms");
}
function setupPage() {
  return `<section class="container section narrow">${heading("CONNECTION & LAUNCH", "A real backend. An honest setup state.", "This source package includes Firebase integration, private storage rules and server-enforced administration.")}<article class="panel prose"><h2>What’s available now</h2><p>The public site, responsive navigation, service catalogue preview, pricing layout and enquiry builder work without credentials. Example prices are visibly marked. No orders, logins or dashboards are simulated.</p><h2>Connect Firebase</h2><ol><li>Create a Firebase project, enable email/password and anonymous authentication, create Firestore and a Storage bucket.</li><li>Register the web application, configure App Check with reCAPTCHA Enterprise and set the public web settings in the supplied environment template.</li><li>Deploy the Cloud Functions, Firestore indexes and security rules. Seed the ten services and business settings using the supplied owner script.</li><li>Create your administrator account and grant its custom claim with the trusted script, never from the website.</li><li>Build and deploy the frontend on Cloudflare Pages or Firebase Hosting. Set business contacts and review the launch policies in the administrator dashboard.</li></ol><h2>Costs and verification</h2><p>Firebase Cloud Functions and Storage require a billing-enabled Blaze project; usage may fall within no-cost allowances but this is not a guaranteed free backend. Set budget alerts. Cloudflare can host the static frontend separately.</p><p>Read README.md, SECURITY.md and TESTING.md in the source package for exact setup commands, security boundaries and checks still required against your project.</p><a class="btn primary" href="#/services">Explore the frontend ${icon("arrow-right")}</a></article></section>`;
}
function render() {
  menuOpen = false;
  document.documentElement.dataset.theme = theme;
  shell();
  const path = current();
  document.title = `${{ "/": "Home", "/about": "About Us", "/services": "Our Services", "/pricing": "Pricing", "/order": "Place an Order", "/track": "Track My Order", "/contact": "Contact Us", "/dashboard": "Customer Dashboard", "/admin": "Administrator Dashboard", "/setup": "Setup Guide", "/terms": "Terms of Service", "/privacy": "Privacy Policy", "/refunds": "Cancellation & Refunds", "/acceptable-use": "Acceptable Use", "/confirmation": "Order Confirmation", "/review": "Review Order" }[path] || "Page not found"} | DEV BRIAN DIGITAL LAB`;
  const pages = {
    "/": home,
    "/about": about,
    "/services": servicePage,
    "/pricing": pricing,
    "/order": orderPage,
    "/track": trackPage,
    "/contact": contact,
    "/terms": terms,
    "/privacy": () => policyPage("privacy"),
    "/refunds": () => policyPage("refunds"),
    "/acceptable-use": () => policyPage("acceptable-use"),
    "/setup": setupPage,
    "/confirmation": confirmationPage,
  };
  if (path === "/review") {
    reviewPage();
    return;
  }
  if (path === "/dashboard") {
    if (!user || user.isAnonymous || params().has("mode"))
      $("#main").innerHTML = authForm();
    else {
      $("#main").innerHTML = customerShell();
      loadCustomer();
    }
  } else if (path === "/admin") {
    if (!user || user.isAnonymous || params().has("mode"))
      $("#main").innerHTML = authForm(true);
    else if (!ownerWorkspace())
      $("#main").innerHTML =
        `<section class="container section narrow">${heading("ADMINISTRATOR ACCESS", `Almost there, ${accountName()}.`)}<div class="notice warning">This account has not yet received the server-issued administrator role. If this is your designated owner account, activate it after the latest Firebase functions are deployed.</div><div class="button-row"><button class="btn primary" data-action="owner-retry">Activate owner access ${icon("badge-check")}</button><a class="btn outline" href="#/dashboard">Customer dashboard</a><a class="btn outline" href="#/setup">Setup guide</a></div><p class="fineprint muted">Owner approval is checked server-side against the verified email. A browser-supplied role cannot grant administration.</p></section>`;
    else {
      $("#main").innerHTML = adminShell();
      adminView(params().get("tab") || "overview");
    }
  } else
    $("#main").innerHTML = pages[path]
      ? pages[path]()
      : `<section class="container section narrow">${heading("404", "This page isn’t in the lab.")}<a class="btn primary" href="#/">Back home</a></section>`;
  if (path === "/order") {
    selectedFiles = [];
    draftId = null;
    submissionPending = false;
    updateServiceSummary();
    const date = $('[name="deliveryDate"]');
    if (date) date.min = new Date().toLocaleDateString("en-CA");
  }
  hydrate();
}
async function busy(button, fn) {
  const original = button?.innerHTML;
  if (button) {
    button.disabled = true;
    button.textContent = "Please wait…";
  }
  try {
    return await fn();
  } catch (e) {
    const result = button?.closest("#profile-form")?.querySelector("#profile-save-result");
    if (result) result.innerHTML = `<div class="notice warning"><strong>Profile was not fully published.</strong><p>${esc(friendlyError(e))}</p><small>Error: ${esc(e?.code || "unknown")}. Your form remains open. If the photo upload already completed, the server retains that photo.</small></div>`;
    toast(friendlyError(e), true);
  } finally {
    if (button?.isConnected) {
      button.disabled = false;
      button.innerHTML = original;
      hydrate();
    }
  }
}
function formData(form) {
  return Object.fromEntries(new FormData(form));
}
async function submitOrder(button) {
  await busy(button, async () => {
    if (!reviewData) throw new Error("Please review your order first.");
    await api.ensureUser();
    const p = $("#submit-progress");
    if (submissionPending && draftId) {
      const confirmed = await api.call("submitOrder", { orderId: draftId });
      receipt = confirmed;
      selectedFiles = [];
      draftId = null;
      reviewData = null;
      submissionPending = false;
      go("/confirmation");
      return;
    }
    if (!draftId) {
      p.textContent = "Creating a private upload draft…";
      const draft = await api.call("createOrderDraft", reviewData);
      draftId = draft.orderId;
    }
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      p.textContent = `Preparing file ${i + 1} of ${selectedFiles.length}: ${file.name}`;
      const prepared = await api.call("prepareUpload", {
        orderId: draftId,
        name: file.name,
        size: file.size,
      });
      if (prepared.status === "validated") continue;
      if (!prepared.uploaded)
        await api.upload(draftId, prepared.fileId, file, (percent) => {
          p.innerHTML = `<label class="upload-progress">Uploading ${esc(file.name)} · ${percent}%<progress value="${percent}" max="100"></progress></label>`;
        });
      p.textContent = `Checking ${file.name} on the server…`;
      await api.call("validateUpload", {
        orderId: draftId,
        fileId: prepared.fileId,
      });
    }
    p.textContent = "Waiting for database confirmation…";
    submissionPending = true;
    const confirmed = await api.call("submitOrder", { orderId: draftId });
    receipt = confirmed;
    selectedFiles = [];
    draftId = null;
    reviewData = null;
    submissionPending = false;
    go("/confirmation");
  });
}
document.addEventListener("submit", async (e) => {
  const form = e.target;
  e.preventDefault();
  const button =
    form.querySelector('[type="submit"]') || form.querySelector("button");
  const d = formData(form);
  if (form.id === "order-form") {
    const errors = validateOrder({ ...d, consent: form.consent.checked });
    form
      .querySelectorAll("[data-error]")
      .forEach((el) => (el.textContent = errors[el.dataset.error] || ""));
    if (Object.keys(errors).length) {
      form.querySelector(`[name="${Object.keys(errors)[0]}"]`)?.focus();
      return;
    }
    if (!legalReady) {
      toast(
        "Owner policy approval is required before production ordering.",
        true,
      );
      return;
    }
    const s = serviceById(d.serviceId);
    if (!s?.available) {
      toast("This service is not available for orders.", true);
      return;
    }
    reviewData = { ...d, consent: true, policyVersion: policies.meta.version };
    go("/review");
    return;
  }
  await busy(button, async () => {
    if (form.id === "track-form") {
      $("#tracking-result").innerHTML = "";
      await api.ensureUser();
      const result = await api.call("trackOrder", {
        reference: d.reference.trim().toUpperCase(),
        trackingCode: d.trackingCode.trim(),
      });
      $("#tracking-result").innerHTML = orderDetails(result);
      hydrate();
    } else if (form.id === "auth-form") {
      const mode = form.dataset.mode;
      if (mode === "reset") {
        await api.reset(d.email);
        $("#auth-result").innerHTML =
          '<div class="notice">If an account exists, a password reset email will be sent. Check your inbox.</div>';
        return;
      }
      if (mode === "signup") {
        await api.signup(d.email, d.password, d.name);
        toast("Account created. Check your email for a verification link.");
      } else await api.login(d.email, d.password);
      const claims = await api.roles();
      isAdmin = claims.admin === true;
      user = await api.ensureUser();
      go(form.dataset.admin === "true" ? "/admin" : "/dashboard");
    } else if (form.id === "enquiry-form") {
      const link = whatsappLink(
        settings.whatsapp,
        webpageMessage(
          `${d.service ? "🛠️ Service: " + d.service + "\n" : ""}${d.email ? "📧 Reply email: " + d.email + "\n" : ""}${d.message}`,
          d.name,
        ),
      );
      if (!link)
        throw new Error(
          "The official WhatsApp number has not been configured. Please try again once the owner has supplied it.",
        );
      showWhatsAppComposer(link);
    } else if (form.id === "admin-filter") {
      adminSearch = d.search.trim();
      adminFilter = d.status;
      adminSort = d.sort;
      adminCursor = null;
      adminBack = [];
      await loadAdminOrders();
    } else if (form.id === "customer-filter") {
      customerSearch = d.search.trim();
      customerCursor = null;
      customerBack = [];
      await loadCustomers();
    } else if (form.id === "profile-form") {
      if (!form.elements.namedItem("displayName") && !isAdmin) {
        await api.provisionOwner();
        isAdmin = (await api.roles()).admin === true;
        if (!isAdmin) throw new Error("Administrator access is not active. Your local photo crop is unchanged.");
      }
      const photo = form.elements.namedItem("displayName") ? null : await croppedPhoto();
      if (photo) {
        const saved = await api.call("uploadProfilePhoto", { imageBase64: photo });
        settings.profilePhotoUrl = saved.url; clearPhotoEditor();
      }
      if (form.elements.namedItem("displayName")) {
        await api.updateDisplayName(form.displayName.value.trim());
        user = { ...user, displayName: form.displayName.value.trim() };
        toast("Your display name has been updated.");
        render();
        return;
      }
      await api.call("savePublicProfile", d);
      settings = { ...settings, ...d, profilePhotoUrl: settings.profilePhotoUrl };
      toast("Your public profile is updated. Visitors will see it on their next page load.");
      adminView("profile");
    } else if (form.id === "admin-order-form") {
      if (!confirm("Save this change and publish the update to the customer?"))
        return;
      await api.call("updateOrder", {
        ...d,
        orderId: form.dataset.id,
        version: Number(form.dataset.version),
        quotedPrice: d.quotedPrice === "" ? null : Number(d.quotedPrice),
      });
      toast("Order update confirmed by the database.");
      await showAdminOrder(form.dataset.id);
    } else if (form.classList.contains("service-edit")) {
      await api.call("saveService", {
        id: form.dataset.id,
        ...d,
        startingPrice: Number(d.startingPrice),
        fixedPrice: d.fixedPrice === "" ? null : Number(d.fixedPrice),
        rating: d.rating === "" ? null : Number(d.rating),
        available: form.available.checked,
        customQuote: form.customQuote.checked,
        placeholder: form.placeholder.checked,
      });
      await refreshPublic(false);
      toast("Service and pricing saved.");
    } else if (form.id === "content-form") {
      await api.call("saveContent", d);
      content = { ...content, ...d };
      toast("Website content saved.");
    } else if (form.id === "settings-form") {
      const photo = await croppedPhoto();
      if (photo) {
        const saved = await api.call("uploadProfilePhoto", { imageBase64: photo });
        settings.profilePhotoUrl = saved.url;
        clearPhotoEditor();
      }
      await api.call("saveSettings", d);
      settings = { ...settings, ...d };
      toast("Business settings saved. The public site updates on navigation.");
    }
  });
});
async function showAdminOrder(id) {
  const sequence = ++adminViewSequence;
  const body = $("#admin-body");
  const o = await api.call("getOrder", { orderId: id });
  if (!body?.isConnected || sequence !== adminViewSequence) return;
  body.innerHTML = orderDetails(o, true);
  hydrate();
  const history = await api.call("orderHistory", { orderId: id });
  if (!body.isConnected || sequence !== adminViewSequence || !$("#internal-history")) return;
  $("#internal-history").innerHTML = history.entries.length
    ? `<ol class="timeline">${history.entries.map((h) => `<li><strong>${esc(h.status)} · ${fmtDate(h.at)}</strong><span>${esc(h.message)}</span>${h.internalNote ? `<span class="internal-note">Staff only: ${esc(h.internalNote)}</span>` : ""}<small>Actor: ${esc(h.actor)}</small></li>`).join("")}</ol>`
    : '<p class="muted">No audit entries.</p>';
}
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  const a = el.dataset.action;
  if (a === "toggle-previews") {
    const paused = document.documentElement.dataset.previews !== "paused";
    document.documentElement.dataset.previews = paused ? "paused" : "playing";
    document.querySelectorAll('[data-action="toggle-previews"]').forEach((button) => {
      button.setAttribute("aria-pressed", String(paused));
      button.textContent = paused ? "Play previews" : "Pause previews";
    });
    return;
  }
  if (a === "change-order-service") {
    const form = $("#order-form");
    const wrapper = form.querySelector('[name="serviceId"]').parentElement;
    wrapper.innerHTML = `<span>Select a service *</span><select name="serviceId" required><option value="">Choose your service</option>${services.map((item) => `<option value="${esc(item.id)}" ${!item.available ? "disabled" : ""}>${esc(item.name)}</option>`).join("")} </select><small data-error="serviceId" class="field-error"></small>`;
    wrapper.classList.add("field");
    updateServiceSummary();
    form.serviceId.focus();
    return;
  }
  if (a === "remove-profile-photo") {
    if (!confirm("Remove the public founder photo?")) return;
    await busy(el, async () => { await api.call("removeProfilePhoto"); settings.profilePhotoUrl = ""; adminView($("#profile-form") ? "profile" : "settings"); });
    return;
  }
  if (a === "theme") {
    theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    el.setAttribute(
      "aria-label",
      `Switch to ${theme === "dark" ? "light" : "dark"} theme`,
    );
    el.innerHTML = icon(theme === "dark" ? "sun" : "moon");
    hydrate();
    return;
  }
  if (a === "menu") {
    menuOpen = !menuOpen;
    $(".mobile-nav").classList.toggle("open", menuOpen);
    el.setAttribute("aria-expanded", menuOpen);
    el.innerHTML = icon(menuOpen ? "x" : "menu");
    hydrate();
    return;
  }
  if (a === "unconfigured-contact") {
    toast(
      "The official WhatsApp number has not been configured. No message was sent.",
    );
    return;
  }
  if (a === "edit-order") {
    const previous = reviewData;
    const files = [...selectedFiles];
    go(`/order?service=${encodeURIComponent(previous?.serviceId || "")}`);
    setTimeout(() => {
      const form = $("#order-form");
      if (form && previous) {
        Object.entries(previous).forEach(([k, v]) => {
          if (form.elements[k])
            form.elements[k].type === "checkbox"
              ? (form.elements[k].checked = Boolean(v))
              : (form.elements[k].value = v);
        });
        selectedFiles = files;
        renderFiles();
        updateServiceSummary();
      }
    }, 0);
    return;
  }
  if (a === "remove-file") {
    selectedFiles.splice(Number(el.dataset.index), 1);
    renderFiles();
    return;
  }
  if (a === "submit-order") {
    await submitOrder(el);
    return;
  }
  if (a === "save-receipt") {
    const text = `DEV BRIAN DIGITAL LAB\nOrder reference: ${receipt.reference}\nPrivate verification code: ${receipt.trackingCode}\nService: ${serviceName(receipt.serviceId)}\nSubmitted: ${receipt.createdAt}\nStatus: ${receipt.status}\nKeep this code private. Track your request on the website.\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${receipt.reference}-receipt.txt`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  await busy(el, async () => {
    if (a === "initialize-site") {
      await busy(el, async () => {
        if (!isAdmin) { await api.provisionOwner(); isAdmin = (await api.roles()).admin === true; }
        const result = await api.call("initializeSite");
        await refreshPublic(false);
        toast(`Catalogue initialized: ${result.createdServices} missing services added. Your prices were preserved.`);
        render();
      });
      return;
    }
    if (a === "owner-retry") {
      await busy(el, async () => {
        await api.provisionOwner();
        isAdmin = (await api.roles()).admin === true;
        if (!isAdmin) throw new Error("Owner role was not issued. Confirm the verified owner email and updated functions.");
        toast("Owner access activated. Welcome back.");
        if (!$("#profile-form")) render();
      });
      return;
    }
    if (a === "google-auth" || a === "google-redirect") {
      const form = $("#auth-form");
      if (form?.dataset.mode === "signup" && !form.terms.checked)
        throw new Error(
          "Please agree to the terms and acknowledge the privacy policy before registration.",
        );
      if (form?.dataset.mode === "login" && !form.googleConsent.checked)
        throw new Error(
          "Please agree to the terms and acknowledge the privacy policy before continuing with Google.",
        );
      let result;
      try { result = await api.google(a === "google-redirect"); }
      catch (error) {
        if (error.code === "auth/popup-blocked") {
          $("#auth-result").innerHTML = '<button type="button" class="btn outline full-btn" data-action="google-redirect">Try Google in this tab</button>';
        }
        throw error;
      }
      if (result?.user) {
        user = result.user;
        isAdmin = (await api.roles()).admin === true;
        go(form?.dataset.admin === "true" ? "/admin" : "/dashboard");
      }
    } else if (a === "logout") {
      await api.logout();
      user = null;
      ownerSyncUid = null;
      isAdmin = false;
      go("/");
    } else if (a === "account-reset") {
      await api.reset(user.email);
      toast("Password reset requested. Check your inbox.");
    } else if (a === "customer-tab") {
      dashboardTab = el.dataset.tab;
      render();
    } else if (a === "reload-customer") {
      await loadCustomer();
    } else if (a === "more-customer") {
      await loadCustomer(true);
    } else if (a === "customer-order") {
      const o = await api.call("getOrder", { orderId: el.dataset.id });
      $("#dashboard-body").innerHTML =
        `<button class="btn small outline back-button" data-action="reload-customer">${icon("arrow-left")} All orders</button>${orderDetails(o)}`;
      hydrate();
    } else if (a === "download-file") {
      const result = await api.call("getFileLink", {
        orderId: el.dataset.order,
        fileId: el.dataset.file,
      });
      if (
        !/^https:\/\//.test(result.url) &&
        !/^http:\/\/127\.0\.0\.1:9199\//.test(result.url)
      )
        throw new Error("Invalid download link returned by the server.");
      const link = document.createElement("a");
      link.href = result.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
    } else if (a === "admin-tab") {
      adminCursor = null;
      adminBack = [];
      history.replaceState(null, "", `#/admin?tab=${encodeURIComponent(el.dataset.tab)}`);
      await adminView(el.dataset.tab);
    } else if (a === "admin-order") {
      await showAdminOrder(el.dataset.id);
    } else if (a === "admin-next") {
      adminBack.push(adminCursor);
      adminCursor = el.dataset.cursor;
      await loadAdminOrders();
    } else if (a === "admin-prev") {
      adminCursor = adminBack.pop() || null;
      await loadAdminOrders();
    } else if (a === "customers-next") {
      customerBack.push(customerCursor);
      customerCursor = el.dataset.cursor;
      await loadCustomers();
    } else if (a === "customers-prev") {
      customerCursor = customerBack.pop() || null;
      await loadCustomers();
    } else if (a === "customer-suspend") {
      if (!confirm("Change this customer’s permission to submit new orders?"))
        return;
      await api.call("manageCustomer", {
        uid: el.dataset.id,
        suspended: el.dataset.suspended === "true",
      });
      await loadCustomers();
      toast("Customer status updated.");
    } else if (a === "reload-data") {
      await refreshPublic();
    }
  });
});
function renderFiles() {
  if (!$("#selected-files")) return;
  $("#selected-files").innerHTML = selectedFiles
    .map(
      (f, i) =>
        `<div class="selected-file">${icon("file")}<span>${esc(f.name)}<small>${(f.size / 1024 / 1024).toFixed(2)} MB</small></span><button type="button" class="icon-btn" data-action="remove-file" data-index="${i}" aria-label="Remove ${esc(f.name)}">${icon("x")}</button></div>`,
    )
    .join("");
  hydrate();
}
document.addEventListener("change", (e) => {
  if (e.target.matches('[name="serviceId"]')) updateServiceSummary();
  if (e.target.id === "order-files") {
    const files = [...e.target.files];
    for (const file of files) {
      const error = validateFile(file);
      if (error) {
        toast(`${file.name}: ${error}`, true);
        continue;
      }
      if (selectedFiles.length >= MAX_FILES) {
        toast("Up to 5 files are allowed.", true);
        break;
      }
      if (
        !selectedFiles.some((f) => f.name === file.name && f.size === file.size)
      )
        selectedFiles.push(file);
    }
    e.target.value = "";
    renderFiles();
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "service-search") {
    const q = e.target.value.toLowerCase();
    const list = services.filter((s) =>
      (s.name + " " + s.description).toLowerCase().includes(q),
    );
    $("#service-list").innerHTML = list.length
      ? cards(list)
      : empty("No services found", "Try a different search term.", null);
    hydrate();
  }
});
window.addEventListener("hashchange", () => {
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  $("#main")?.focus({ preventScroll: true });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuOpen) {
    menuOpen = false;
    $(".mobile-nav")?.classList.remove("open");
    $(".menu-toggle")?.setAttribute("aria-expanded", "false");
  }
});
async function refreshPublic(repaint = true) {
  if (!configured) return;
  try {
    catalogueState = "loading";
    if (repaint && !$("#auth-form") && !$("#profile-form") && !$("#settings-form") && !$("#order-form")) render();
    const live = await api.publicData();
    if (live.services.length !== 10 || !live.settings || !live.content)
      throw new Error("Database not seeded. Complete the setup guide.");
    services = live.services.sort((a, b) => a.sort - b.sort);
    settings = {
      ...BRAND,
      ...live.settings,
      whatsapp: live.settings.whatsapp || BRAND.whatsapp,
      email: live.settings.email || BRAND.email,
    };
    content = { ...INITIAL_CONTENT, ...live.content };
    catalogReady = true;
    catalogueState = "ready";
    if (repaint && !$("#auth-form") && !$("#profile-form") && !$("#settings-form") && !$("#order-form")) render();
  } catch (e) {
    catalogReady = false;
    catalogueState = "error";
    catalogueProblem = catalogueIssue(e);
    console.warn("Public catalogue load failed", { code: e?.code || "catalogue/not-seeded", message: e?.message });
    if (repaint && !$("#auth-form") && !$("#profile-form") && !$("#settings-form") && !$("#order-form")) render();
  }
}
render();
refreshPublic();
let ownerSyncUid = null;
api.completeGoogleRedirect().catch((e) => toast(friendlyError(e), true));
api.watchAuth(async (next) => {
  user = next;
  isAdmin = false;
  if (next && !next.isAnonymous) api.call("syncRegistration").catch(e => console.warn("Registration sync unavailable", {code:e?.code || "unknown"}));
  // Show the designated owner's tools immediately, not after network requests.
  if (designatedOwner(next) && ["/dashboard", "/admin"].includes(current()) && !$("#profile-form")) render();
  try {
    let claims = await api.roles();
    if (
      next?.emailVerified &&
      next.email?.toLowerCase() === "devbriannova@gmail.com" &&
      claims.verifiedOwner !== true &&
      ownerSyncUid !== next.uid
    ) {
      ownerSyncUid = next.uid;
      try {
        await api.provisionOwner();
        claims = await api.roles();
        await refreshPublic(false);
      } catch (e) {
        toast(
          "Owner access could not be provisioned. Deploy the updated Firebase functions and verify App Check, then sign in again. " +
            friendlyError(e),
          true,
        );
      }
    }
    isAdmin = claims.admin === true;
  } catch {}
  if (
    ["/dashboard", "/admin"].includes(current()) &&
    (next || !$("#auth-form")) &&
    user?.uid === next?.uid && !$("#profile-form") && !$("#settings-form")
  )
    render();
});
