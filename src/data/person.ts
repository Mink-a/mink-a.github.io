import { resume } from "./resume";
import { stack } from "./stack";

/** Min's photo, shown on /about/ and named as the Person's image. */
export const headshot = "/assets/min-khant-kyaw.webp";

/** The headshot as a schema.org ImageObject; pages name it as their primaryImageOfPage by @id. */
export const headshotImage = {
  "@type": "ImageObject",
  "@id": "https://minkhantkyaw.com/#headshot",
  url: `https://minkhantkyaw.com${headshot}`,
  contentUrl: `https://minkhantkyaw.com${headshot}`,
  width: 1086,
  height: 1448,
  caption: "Min Khant Kyaw",
};

/**
 * Min as a schema.org Person. /about/ (a ProfilePage) and Home emit it in full;
 * posts and projects point at its @id.
 */
export const person = {
  "@type": "Person",
  "@id": "https://minkhantkyaw.com/#person",
  name: "Min Khant Kyaw",
  jobTitle: "Full-stack Software Engineer",
  description:
    "Full-stack software engineer in Yangon, Myanmar, working in TypeScript and focused on frontend, API design, and system architecture.",
  url: "https://minkhantkyaw.com/",
  image: headshotImage,
  email: "mailto:hello@minkhantkyaw.com",
  address: { "@type": "PostalAddress", addressLocality: "Yangon", addressCountry: "MM" },
  knowsLanguage: ["en", "my"],
  worksFor: { "@type": "Organization", name: "Meeeetup", url: "https://meeeetup.com" },
  // Only finished studies; an in-progress degree is not an alumni relation.
  alumniOf: resume.education
    .filter((e) => !e.date.includes("expected"))
    .map((e) => ({ "@type": "EducationalOrganization", name: e.school })),
  knowsAbout: stack.flatMap((g) => g.items.map((i) => i.name)),
  sameAs: ["https://github.com/mink-a", "https://www.linkedin.com/in/min-khant-kyaw-56b05724b/", "https://t.me/mkhant"],
};
