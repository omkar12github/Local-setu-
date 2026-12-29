import {districts as areas} from "../state/districts.js";
export const pages = {
  ...Object.fromEntries(areas.map(d=>["/district/"+d.toLowerCase().replaceAll(" ","-"),
    ["Explore "+d+" – Businesses, Shopping & Jobs", "Find local services in "+d+", Jharkhand."]])),
  "/": ["Local Businesses, Jobs & Services in Jharkhand", "Find businesses, shops, jobs, property and services across all 24 districts of Jharkhand."],
  "/explore": ["Explore Jharkhand", "Explore local businesses, services and opportunities."],
  "/explore/businesses": ["Find Local Businesses", "Discover businesses in Jharkhand."],
  "/explore/services": ["Find Local Services", "Explore local service listings."],
  "/shopping": ["Local Shopping in Jharkhand", "Discover local shopping and offers."],
  "/shopping/shops": ["Find Local Shops", "Explore local shops and retailers."],
  "/shopping/products": ["Discover Local Products", "Browse products from local businesses."],
  "/jobs": ["Jobs in Jharkhand", "Explore local employment opportunities."],
  "/jobs/listings": ["Local Job Opportunities", "Browse available job listings."],
  "/property": ["Property in Jharkhand", "Find homes, land and commercial property for rent or sale across Jharkhand."],
  "/property/listings": ["Property Listings in Jharkhand", "Browse properties by district, price and listing type across Jharkhand."],
  "/privacy": ["Privacy Policy", "How LocalSetu uses account, listing and support information."],
  "/terms": ["Terms of Use", "Guidelines for accounts, listings, reviews and enquiries."],
  "/disclaimer": ["Disclaimer", "What to check before contacting a seller, employer or property owner."],
  "/support": ["Contact & Help Centre", "Get help with your account, listings and reports."],
  "/about": ["About Us", "Learn about the Local Setu platform."]
};
