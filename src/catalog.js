export const BRAND = {
  name: "DEV BRIAN DIGITAL LAB",
  tagline: "Making Everything Clear & Amazing.",
  owner: "Dev Brian",
  location: "Kenya",
  currency: "KSh",
  whatsapp: "254748950572",
  email: "devbriannova@gmail.com",
  hours: "",
  profileName: "Dev Brian",
  profilePhotoUrl: "",
  profileBio: "Digital services, thoughtful design and practical technology in Kenya.",
  instagram: "_.encrypted_soul",
  twitter: "devbriann",
  ownerVerified: false,
};
export const STATUSES = [
  "Pending",
  "Reviewed",
  "Accepted",
  "In Progress",
  "Awaiting Customer",
  "Completed",
  "Cancelled",
];
export const PAYMENTS = [
  "Unpaid",
  "Awaiting Payment",
  "Paid",
  "Refunded",
  "Not Required",
];
export const EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "jpg",
  "jpeg",
  "png",
];
export const MAX_FILE_SIZE = 12 * 1024 * 1024;
export const MAX_FILES = 5;
const rows = [
  [
    "assignment-formatting",
    "ASSIGNMENT FORMATTING",
    "Professional academic document formatting, layout correction, headings, spacing, page numbering and references formatting.",
    "file-text",
    200,
    350,
    "Up to 10 pages; formatting only.",
    "1–2 business days",
  ],
  [
    "cover-page-design",
    "COVER PAGE DESIGN",
    "Attractive academic cover pages and professional document layouts.",
    "layers",
    150,
    250,
    "One cover page with one revision.",
    "1 business day",
  ],
  [
    "powerpoint-design",
    "POWERPOINT DESIGN",
    "Professional presentation slides for academic and business presentations.",
    "presentation",
    600,
    null,
    "Quotation depends on slide count and complexity.",
    "2–4 business days",
  ],
  [
    "cv-creation",
    "CV CREATION",
    "Professional CV and resume preparation, editing and formatting.",
    "briefcase-business",
    500,
    800,
    "A two-page CV using information you provide.",
    "1–3 business days",
  ],
  [
    "pdf-services",
    "PDF SERVICES",
    "PDF merging, splitting, compression, conversion and document organisation.",
    "files",
    100,
    200,
    "Basic processing of up to three supplied files.",
    "1 business day",
  ],
  [
    "typing-services",
    "TYPING SERVICES",
    "Conversion of handwritten documents and notes into editable digital documents.",
    "keyboard",
    100,
    null,
    "Starting estimate per page; legibility affects cost.",
    "1–3 business days",
  ],
  [
    "online-registration-assistance",
    "ONLINE REGISTRATION ASSISTANCE",
    "Assistance with online applications, registration forms and digital application processes.",
    "mouse-pointer-2",
    200,
    null,
    "Assistance fee only; third-party fees are separate.",
    "By agreed appointment",
  ],
  [
    "website-development",
    "WEBSITE DEVELOPMENT",
    "Responsive personal, portfolio, business and organisational websites.",
    "code-xml",
    8000,
    null,
    "Scope, integrations and hosting are quoted separately.",
    "1–4 weeks",
  ],
  [
    "video-editing",
    "VIDEO EDITING",
    "Promotional videos, educational videos, personal clips and social media content.",
    "clapperboard",
    1000,
    null,
    "Quotation depends on footage, runtime and revisions.",
    "3–7 business days",
  ],
  [
    "spreadsheet-services",
    "SPREADSHEET SERVICES",
    "Microsoft Excel spreadsheets, attendance systems, calculations, records and data organisation.",
    "sheet",
    500,
    null,
    "Complex calculations and automation require a quotation.",
    "2–5 business days",
  ],
];
export const INITIAL_SERVICES = rows.map(
  (
    [
      id,
      name,
      description,
      icon,
      startingPrice,
      fixedPrice,
      priceDescription,
      deliveryTime,
    ],
    i,
  ) => ({
    id,
    name,
    description,
    icon,
    startingPrice,
    fixedPrice,
    priceDescription,
    deliveryTime,
    available: true,
    customQuote: true,
    sort: i + 1,
    placeholder: true,
    rating: null,
    ratingLabel: "Owner-set service score",
  }),
);
export const INITIAL_CONTENT = {
  heroHeadline: "Your Ideas. Our Technology. Amazing Results.",
  heroDescription:
    "From professional academic documents to modern digital solutions, we transform your ideas into quality results.",
  about:
    "DEV BRIAN DIGITAL LAB helps college and university students, individuals and small businesses turn their ideas and original content into clear, useful digital results. Based in Kenya and led by Dev Brian, the lab brings document preparation, creative design and practical technology services into one place.",
  why: "Clear scope, thoughtful design and reliable communication — from the first request to the final delivery.",
};
export function money(value) {
  return value == null
    ? "Custom quote"
    : `KSh ${Number(value).toLocaleString("en-KE")}`;
}
export function validateFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (!EXTENSIONS.includes(ext)) return "Unsupported file type.";
  if (file.size < 1 || file.size > MAX_FILE_SIZE)
    return "Each file must be non-empty and no larger than 12 MB.";
  return "";
}
export function validateOrder(data, now = new Date()) {
  const errors = {};
  if (!data.serviceId) errors.serviceId = "Select a service.";
  if (
    !data.fullName ||
    data.fullName.trim().length < 2 ||
    data.fullName.length > 120
  )
    errors.fullName = "Enter your full name (2–120 characters).";
  if (!/^\+?[0-9][0-9 ()-]{6,19}$/.test(data.phone || ""))
    errors.phone = "Enter a valid phone number, including your country code.";
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
    errors.email = "Enter a valid email address.";
  if (
    !data.requirements ||
    data.requirements.trim().length < 10 ||
    data.requirements.length > 5000
  )
    errors.requirements = "Describe your requirements (10–5,000 characters).";
  const today = now.toLocaleDateString("en-CA");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(data.deliveryDate || "") ||
    data.deliveryDate < today
  )
    errors.deliveryDate = "Choose today or a future delivery date.";
  if (!data.consent) errors.consent = "Agree to the service and privacy terms.";
  return errors;
}
export function whatsappLink(
  phone,
  message = "Hello Dev Brian Digital Lab, I would like to enquire about your services.",
) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  return digits.length >= 8 && digits.length <= 15
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : "";
}
