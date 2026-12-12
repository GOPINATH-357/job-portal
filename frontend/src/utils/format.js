export const EMPLOYMENT_TYPES = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
  FREELANCE: "Freelance",
};

export const WORK_MODES = { ONSITE: "On-site", REMOTE: "Remote", HYBRID: "Hybrid" };

export const STATUS = {
  APPLIED: { label: "Applied", tone: "blue" },
  UNDER_REVIEW: { label: "Under review", tone: "violet" },
  SHORTLISTED: { label: "Shortlisted", tone: "teal" },
  INTERVIEW: { label: "Interview", tone: "amber" },
  OFFERED: { label: "Offered", tone: "green" },
  HIRED: { label: "Hired", tone: "green" },
  REJECTED: { label: "Not selected", tone: "red" },
  WITHDRAWN: { label: "Withdrawn", tone: "grey" },
};

/** The forward path an application moves along. */
export const PIPELINE = ["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "OFFERED", "HIRED"];

export const RECRUITER_ACTIONS = ["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "OFFERED", "HIRED", "REJECTED"];

const compact = (n, currency) => {
  if (currency === "INR") {
    if (n >= 100000) return `${+(n / 100000).toFixed(1)}L`;
    if (n >= 1000) return `${Math.round(n / 1000)}K`;
    return `${n}`;
  }
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return `${n}`;
};

export function formatSalary(min, max, currency = "INR") {
  const sym = currency === "INR" ? "₹" : currency === "USD" ? "$" : `${currency} `;
  if (min == null && max == null) return "Salary not disclosed";
  if (min != null && max != null) return `${sym}${compact(min, currency)} – ${sym}${compact(max, currency)} a year`;
  if (min != null) return `From ${sym}${compact(min, currency)} a year`;
  return `Up to ${sym}${compact(max, currency)} a year`;
}

export function formatExperience(min, max) {
  if (!min && max == null) return "Freshers welcome";
  if (max == null) return `${min}+ years`;
  return `${min}–${max} years`;
}

export function timeAgo(iso) {
  if (!iso) return "";
  const date = new Date(iso.endsWith("Z") ? iso : `${iso}Z`);
  const s = Math.max(0, (Date.now() - date.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = s / 60, h = m / 60, d = h / 24;
  if (m < 60) return `${Math.floor(m)} min ago`;
  if (h < 24) return `${Math.floor(h)} h ago`;
  if (d < 30) return `${Math.floor(d)} d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDate(iso) {
  if (!iso) return "";
  const date = new Date(iso.endsWith("Z") ? iso : `${iso}Z`);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export const initials = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

export const EDUCATION_SUGGESTIONS = [
  "Any graduate",
  "B.E./B.Tech in Computer Science or related",
  "B.E./B.Tech or MCA",
  "B.Sc./BCA",
  "Master's degree",
  "Diploma",
  "12th pass",
];

/** Split a multi-line text field into clean list items. */
export const lines = (text) => (text || "").split("\n").map((l) => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);

/** Parse a "YYYY-MM-DD" date as a local calendar day. */
const parseDay = (d) => {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day);
};

export function deadlineInfo(deadline) {
  if (!deadline) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = parseDay(deadline);
  const days = Math.round((end - today) / 86400000);
  const date = end.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  if (days < 0) return { date, label: "Applications closed", tone: "red", urgent: true };
  if (days === 0) return { date, label: "Closes today", tone: "red", urgent: true };
  if (days <= 7) return { date, label: `Closes in ${days} ${days === 1 ? "day" : "days"}`, tone: "amber", urgent: true };
  return { date, label: `Apply by ${date}`, tone: "grey", urgent: false };
}

/** Today's date as "YYYY-MM-DD" for <input type="date" min>. */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
