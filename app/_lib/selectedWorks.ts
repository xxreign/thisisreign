import { projects, type Project } from "../work/data";

// The Selected Works section on the homepage.
// Each inner list is one row, top to bottom; projects in a row run left to right.
// - To add, remove or reorder projects, edit the rows below. `slug` must match a project in app/work/data.ts,
//   which supplies the title, discipline, cover image and link (so nothing is repeated here).
// - `width` is the share of the row on desktop, e.g. 40 and 60. Leave it out for a full-width project.
// - `fit: "whole"` shows the entire cover, fading into black under the title, instead of cropping it to fill the tile.
//   Use it for covers on a black background whose artwork runs close to the sides.
// - `shade: "strong"` darkens the bottom of a bright or busy cover a little more so the title stays readable.
// - `cover` swaps in another image for the homepage only, e.g. a sharper one for a full-width row.
// - `tone: "silver"` shows the cover as dark silver monochrome; its real colors come in on hover.
export type SelectedWork = { slug: string; width?: number; cover?: string; fit?: "whole"; shade?: "strong"; tone?: "silver" };

export const selectedWorks: SelectedWork[][] = [
  [{ slug: "produce-r", cover: "/work/produce-r/opening-still.jpg" }],
  [{ slug: "dusk-til-dawn", width: 40, fit: "whole" }, { slug: "glitch-technology-festival", width: 60, shade: "strong", tone: "silver" }],
  [{ slug: "in-the-dark" }],
];

export type LinkedProject = Project & { image: string; url: string };

// Looks a project up in the Work data. A typo or a project without a cover or page stops the build with a clear message.
export function findProject(slug: string): LinkedProject {
  const project = projects.find((p) => p.slug === slug);
  if (!project?.image || !project.url) {
    throw new Error(`Selected Works: "${slug}" needs an entry with an image and a url in app/work/data.ts`);
  }
  return { ...project, image: project.image, url: project.url };
}
