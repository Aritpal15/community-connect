export const SITE_NAME = "Community Connect";
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export const CAUSES = [
  "Teaching",
  "Tree Planting",
  "First Aid",
  "Food Distribution",
  "Animal Welfare",
] as const;

export const NAV_LINKS = [
  { href: "/projects", label: "Projects" },
  { href: "/applications", label: "Applications" },
  { href: "/organize", label: "Organize" },
] as const;

export const EDITORIAL_EASE_OUT: [number, number, number, number] = [
  0.23, 1, 0.32, 1,
];

export function formatIndianDate(dateIso: string): string {
  const parsed = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateIso;
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function getSlotStamp(
  openSlots: number,
  totalSlots: number
): { label: string; tone: "open" | "low" | "full" } {
  if (openSlots <= 0) {
    return { label: "Full", tone: "full" };
  }
  const ratio = totalSlots > 0 ? openSlots / totalSlots : 0;
  if (openSlots <= 6 || ratio <= 0.25) {
    return { label: `${openSlots} left`, tone: "low" };
  }
  return { label: `${openSlots} open`, tone: "open" };
}
