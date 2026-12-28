import rawSolutions from './seoSolutions.json';

export interface SolutionLandingPage {
  slug: string;
  navLabel: string;
  badge: string;
  title: string;
  h1: string;
  h1Accent: string;
  metaDescription: string;
  updatedDate: string;
  readTime: string;
  directAnswer: string;
  heroStats: { label: string; value: string }[];
  comparisonTitle: string;
  comparisonColumns: string[];
  comparisonRows: string[][];
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
  stepsTitle: string;
  steps: string[];
  faqs: { q: string; a: string }[];
}

export const SEO_SOLUTIONS: SolutionLandingPage[] = rawSolutions as SolutionLandingPage[];

export const SEO_SOLUTION_SLUGS = new Set(SEO_SOLUTIONS.map((s) => s.slug));

export function getSolutionBySlug(slug: string): SolutionLandingPage | null {
  return SEO_SOLUTIONS.find((s) => s.slug === slug) || null;
}
