import {districts as areas} from "../state/districts.js";
export const JOB_MODULE_NAME = "Jobs & Employment";

export const JOB_MODULE_SLUG = "jobs";

export const JOB_MODULE_PATH = "/jobs";


export const jobCategories = [
  {
    name: "IT & Computer",
    slug: "it-computer",
    icon: "💻",
  },
  {
    name: "Teaching & Education",
    slug: "teaching-education",
    icon: "🎓",
  },
  {
    name: "Office & Administration",
    slug: "office-administration",
    icon: "💼",
  },
  {
    name: "Sales & Marketing",
    slug: "sales-marketing",
    icon: "📈",
  },
  {
    name: "Retail & Store Operations",
    slug: "retail-store",
    icon: "🏪",
  },
  {
    name: "Accounts & Finance",
    slug: "accounts-finance",
    icon: "🧮",
  },
  {
    name: "Healthcare",
    slug: "healthcare",
    icon: "🏥",
  },
  {
    name: "Delivery & Logistics",
    slug: "delivery-logistics",
    icon: "🚚",
  },
  {
    name: "Hospitality & Restaurants",
    slug: "hospitality-restaurants",
    icon: "🍽️",
  },
  {
    name: "Technical & Maintenance",
    slug: "technical-maintenance",
    icon: "🛠️",
  },
  {
    name: "Customer Support",
    slug: "customer-support",
    icon: "🎧",
  },
  {
    name: "Agriculture",
    slug: "agriculture",
    icon: "🌱",
  },
  {
    name: "Manufacturing",
    slug: "manufacturing",
    icon: "🏭",
  },
  {
    name: "Internships & Apprenticeships",
    slug: "internships-apprenticeships",
    icon: "📚",
  },
  {
    name: "Other Jobs",
    slug: "other-jobs",
    icon: "📋",
  },
];


export const jobDistricts = [...areas];


export function getJobCategory(slug) {
  return jobCategories.find(
    (category) => category.slug === slug
  ) || null;
}


export function isJobCategory(slug) {
  return Boolean(getJobCategory(slug));
}


export function getJobCategoryName(slug) {
  return getJobCategory(slug)?.name || "Other Jobs";
}


export default jobCategories;