/**
 * How /projects groups the projects collection: by where each one was built,
 * in this order. Employer groups name an `experience` entry, which supplies
 * their years and role line. Every project id should appear exactly once; one
 * that doesn't (e.g. added later in Pages CMS) lands in a trailing "More"
 * group and the build logs a warning (src/lib/projectGroups.ts).
 */
export interface ProjectGroupDef {
  id: string;
  name: string;
  /** Label for the jump link, when the name is long. */
  short?: string;
  /** `experience` collection id; gives the group its years and role. */
  experience?: string;
  /** Appended to the role line (or the whole line without `experience`). */
  note?: string;
  /** `projects` collection ids, in display order. */
  items: string[];
}

export const projectGroups: ProjectGroupDef[] = [
  {
    id: "meeeetup",
    name: "Meeeetup",
    experience: "01-meeeetup",
    note: "remote, for the Japanese market",
    items: ["01-event-recognition", "02-coworking-platform"],
  },
  {
    id: "kbz",
    name: "KBZ Bank",
    experience: "03-kbz-bank",
    note: "Myanmar's largest private bank",
    items: ["03-kbz-cash-management", "07-kbz-payroll-h2h", "06-kbz-nps"],
  },
  {
    id: "mit",
    name: "Myanmar Information Technology",
    short: "MIT",
    experience: "04-mit",
    note: "Odoo builds for clients",
    items: ["11-mit-hotel-management", "10-mit-odoo-pos"],
  },
  {
    id: "freelance",
    name: "Freelance",
    experience: "02-freelance",
    note: "sites, portals and internal tools for clients",
    items: ["08-burmauni", "12-myanhealth", "09-master-care"],
  },
  {
    id: "side",
    name: "On the side",
    note: "Personal projects and a hackathon",
    items: ["14-ai-document-management", "04-cobudget", "13-madebyksk", "05-textify"],
  },
];
