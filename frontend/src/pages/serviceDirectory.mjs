// These are text matches, not credentials or owner-provided classifications.
export const directories = {
  food: {
    title: "Food & restaurants",
    intro: "Find a place to eat, order a tiffin or plan a catered meal.",
    groups: {
      Restaurants: ["restaurant", "restaurants", "dhaba", "dining", "ढाबा", "रेस्टोरेंट"],
      Cafés: ["cafe", "café", "coffee", "tea", "चाय"],
      "Bakeries & sweets": ["bakery", "cake", "cakes", "sweets", "mithai", "मिठाई"],
      "Tiffin & catering": ["tiffin", "catering", "caterers", "टिफिन"]
    }
  },
  healthcare: {
    title: "Healthcare",
    intro: "Find local facilities and contact them to confirm services and timings.",
    groups: {
      Clinics: ["clinic", "clinics", "doctor", "dental", "क्लिनिक"],
      Hospitals: ["hospital", "hospitals", "nursing home", "अस्पताल"],
      Pharmacies: ["pharmacy", "chemist", "medical store", "दवा"],
      Diagnostics: ["diagnostic", "diagnostics", "pathology", "lab", "labs", "लैब"]
    }
  },
  education: {
    title: "Education",
    intro: "Explore schools, colleges and classes in your community.",
    groups: {
      Schools: ["school", "schools", "विद्यालय", "स्कूल"],
      Colleges: ["college", "university", "कॉलेज", "महाविद्यालय"],
      "Coaching & tuition": ["coaching", "tuition", "tutor", "कोचिंग"],
      "Skill training": ["training", "vocational", "computer classes", "प्रशिक्षण"]
    }
  },
  transport: {
    title: "Transport",
    intro: "Find local rides, vehicle rentals and goods transport providers.",
    groups: {
      "Cabs & autos": ["taxi", "cab", "cabs", "auto rickshaw", "टैक्सी", "ऑटो"],
      Buses: ["bus", "buses", "बस"],
      Rentals: ["rental", "rentals", "hire", "किराया"],
      "Goods & parcels": ["freight", "logistics", "courier", "cargo", "movers", "मालवाहक"]
    }
  },
  services: {
    title: "Local services",
    intro: "Find people who can help with repairs, maintenance and home care.",
    groups: {
      Electrical: ["electrician", "electrical", "wiring", "बिजली"],
      Plumbing: ["plumber", "plumbing", "प्लंबर"],
      Repairs: ["repair", "repairs", "mechanic", "carpenter", "मरम्मत"],
      Cleaning: ["cleaner", "cleaning", "housekeeping", "सफाई"]
    }
  }
};

function words(value) {
  return " " + value.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ") + " ";
}

export function groupMatches(row, terms) {
  const text = words([row.name, row.details].filter(Boolean).join(" "));
  return terms.some(term => text.includes(words(term)));
}

export function serviceOptions(directory, rows) {
  const groups = Object.entries(directory.groups).map(([name, terms]) => ({
    name, members: rows.filter(row => groupMatches(row, terms))
  }));
  const towns = [...new Set(rows.map(row => row.location?.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  return { groups, towns };
}
