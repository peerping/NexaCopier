import rawPlatforms from './supportedPlatformsSeo.json';

export interface PlatformFaqItem {
  q: string;
  a: string;
}

export interface SupportedPlatformSeoItem {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  copierTitle: string;
  cardHeading: string;
  logoUrl: string;
  seoTitle: string;
  metaDescription: string;
  heroSubtitle: string;
  cardSummary: string;
  directAnswer: string;
  rolesSupported: string;
  avgLatency: string;
  connectionMethod: string;
  markets: string;
  popularBrokers: string[];
  copyRoutes: string[];
  specRows: [string, string][];
  brokerTechExample: string;
  faqs: PlatformFaqItem[];
}

export const SUPPORTED_PLATFORMS_SEO: SupportedPlatformSeoItem[] =
  rawPlatforms as unknown as SupportedPlatformSeoItem[];

export function getSupportedPlatformBySlug(slug: string): SupportedPlatformSeoItem | undefined {
  return SUPPORTED_PLATFORMS_SEO.find((p) => p.slug === slug);
}
