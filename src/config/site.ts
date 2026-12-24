/** Everything you need to change to make this project your own is in this file. */
export const site = {
  name: "Tare",
  title: "Tare: weigh your prompt before you pay for it",
  description: "Count tokens, compare model prices, improve prompts and test them. A free lab for people who work with AI.",
  /** The address of the live site, used for link previews and the sitemap. */
  url: "https://tare-promptlab.vercel.app",
  repo: "https://github.com/Fhiroj93/tare-promptlab",
  author: {
    name: "Fhiroj Shaik",
    brand: "Learn with Fhiroj",
    github: "https://github.com/Fhiroj93",
    email: "fhirojshaik231@gmail.com",
    courses: "https://learn-with-fhiroj-courses.netlify.app/",
    youtube: "https://www.youtube.com/@lwf_123f",
    instagram: "https://www.instagram.com/learn.with.fhiroj/",
  },
} as const;

export const contactLinks = [
  { label: "GitHub", href: site.author.github },
  { label: "Email", href: `mailto:${site.author.email}` },
  { label: "Free AI courses", href: site.author.courses },
  { label: "YouTube", href: site.author.youtube },
  { label: "Instagram", href: site.author.instagram },
] as const;
