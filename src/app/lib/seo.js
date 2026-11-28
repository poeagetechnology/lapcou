export const publicSeo = {
  "/": {
    title: "Free E-Learning Platform for Institutions in India | Lapcou",
    description: "Lapcou is a free e-learning platform for schools, colleges, polytechnics, academies and educational institutions across India.",
  },
  "/about": {
    title: "About Lapcou | Free E-Learning Platform in India",
    description: "Learn about Lapcou, a Poeage Group e-learning platform started in 2025 for educators, learners and institutions across India.",
  },
  "/courses": {
    title: "Explore Courses | Lapcou E-Learning India",
    description: "Explore the Lapcou course catalog for learners, schools, colleges, polytechnics and academies in India.",
  },
  "/instructors": {
    title: "Instructors and Educators | Lapcou India",
    description: "Discover educators on Lapcou, a free learning platform for institutions and learners across India.",
  },
  "/pricing": {
    title: "Free E-Learning Platform | Lapcou Pricing",
    description: "Lapcou is free for schools, colleges, polytechnics, academies and learners across India.",
  },
  "/institutions": {
    title: "Free Learning Platform for Schools and Colleges | Lapcou",
    description: "Discover Lapcou for schools, colleges, polytechnic colleges, academies and education institutes across India.",
  },
  "/contact": {
    title: "Contact Lapcou | E-Learning Platform India",
    description: "Contact the Lapcou team about the free e-learning platform for educational institutions across India.",
  },
  "/terms": {
    title: "Terms and Conditions | Lapcou",
    description: "Read the terms and conditions for using the Lapcou e-learning platform.",
  },
  "/privacy": {
    title: "Privacy Policy | Lapcou",
    description: "Read the Lapcou e-learning platform privacy policy.",
  },
};

export function seoForPath(path) {
  const normalized = path === "/" ? path : path.replace(/\/+$/, "");
  return publicSeo[normalized] || {
    title: "Lapcou E-Learning",
    description: "Lapcou is an e-learning platform for institutions and learners in India.",
    noindex: true,
  };
}
