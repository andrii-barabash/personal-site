import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;
export type Post = CollectionEntry<'writing'>;

/** URL slug: frontmatter override, else the filename. */
export const projectSlug = (p: Project): string => p.data.slug ?? p.id;
export const postSlug = (p: Post): string => p.data.slug ?? p.id;

/** "2025–" for ongoing work, otherwise the year. */
export const projectYear = (p: Project): string =>
  p.data.status === 'ongoing' ? `${p.data.year}–` : String(p.data.year);

/** All projects, newest first. */
export async function allProjects(): Promise<Project[]> {
  const projects = await getCollection('projects');
  return projects.sort((a, b) => b.data.year - a.data.year);
}

export async function featuredProjects(): Promise<Project[]> {
  return (await allProjects()).filter((p) => p.data.featured);
}

/** Published posts, newest first. Drafts are excluded everywhere. */
export async function allPosts(): Promise<Post[]> {
  const posts = await getCollection('writing', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const formatDate = (date: Date): string =>
  new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
