JOB_MODULE_NAME = "Jobs & Employment"
JOB_MODULE_SLUG = "jobs"


JOB_CATEGORIES = [
    {
        "name": "IT & Computer",
        "slug": "it-computer",
        "icon": "laptop",
        "description": "Software, computer operations and IT support.",
        "sort_order": 1,
    },
    {
        "name": "Teaching & Education",
        "slug": "teaching-education",
        "icon": "graduation-cap",
        "description": "Teaching, tutoring and educational administration.",
        "sort_order": 2,
    },
    {
        "name": "Office & Administration",
        "slug": "office-administration",
        "icon": "briefcase-business",
        "description": "Office assistants, reception and administration.",
        "sort_order": 3,
    },
    {
        "name": "Sales & Marketing",
        "slug": "sales-marketing",
        "icon": "megaphone",
        "description": "Sales, marketing and business development.",
        "sort_order": 4,
    },
    {
        "name": "Retail & Store Operations",
        "slug": "retail-store",
        "icon": "store",
        "description": "Retail assistants, cashiers and store management.",
        "sort_order": 5,
    },
    {
        "name": "Accounts & Finance",
        "slug": "accounts-finance",
        "icon": "calculator",
        "description": "Accounting, bookkeeping and finance operations.",
        "sort_order": 6,
    },
    {
        "name": "Healthcare",
        "slug": "healthcare",
        "icon": "heart-pulse",
        "description": "Healthcare administration and qualified medical roles.",
        "sort_order": 7,
    },
    {
        "name": "Delivery & Logistics",
        "slug": "delivery-logistics",
        "icon": "truck",
        "description": "Logistics coordination and eligible delivery roles.",
        "sort_order": 8,
    },
    {
        "name": "Hospitality & Restaurants",
        "slug": "hospitality-restaurants",
        "icon": "utensils",
        "description": "Hospitality, restaurant and guest services.",
        "sort_order": 9,
    },
    {
        "name": "Technical & Maintenance",
        "slug": "technical-maintenance",
        "icon": "wrench",
        "description": "Qualified technical and maintenance professionals.",
        "sort_order": 10,
    },
    {
        "name": "Customer Support",
        "slug": "customer-support",
        "icon": "headset",
        "description": "Customer assistance and service operations.",
        "sort_order": 11,
    },
    {
        "name": "Agriculture",
        "slug": "agriculture",
        "icon": "sprout",
        "description": "Agricultural administration and eligible farming roles.",
        "sort_order": 12,
    },
    {
        "name": "Manufacturing",
        "slug": "manufacturing",
        "icon": "factory",
        "description": "Qualified production and manufacturing roles.",
        "sort_order": 13,
    },
    {
        "name": "Internships & Apprenticeships",
        "slug": "internships-apprenticeships",
        "icon": "book-open",
        "description": "Supervised learning and eligible training opportunities.",
        "sort_order": 14,
    },
    {
        "name": "Other Jobs",
        "slug": "other-jobs",
        "icon": "layers",
        "description": "Other legitimate employment opportunities.",
        "sort_order": 15,
    },
]


JOB_CATEGORY_MAP = {
    category["slug"]: category
    for category in JOB_CATEGORIES
}


def get_job_category(slug):
    return JOB_CATEGORY_MAP.get(slug)


def is_valid_job_category(slug):
    return slug in JOB_CATEGORY_MAP


def get_job_category_name(slug):
    category = get_job_category(slug)

    return category["name"] if category else None