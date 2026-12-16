export type TechnicalMarkupFacts = {
  documentLanguageDeclared: boolean;
  untitledFrames: number;
  zoomRestricted: boolean;
  amp: boolean;
  ampRuntimePresent: boolean;
  ampAlternates: Array<string | null>;
};

export type SecurityHeaderFacts = {
  https: boolean;
  hsts: boolean;
  nosniff: boolean;
};

export type RenderedPageFacts = {
  url: string;
  title: string | null;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  h1: string | null;
};
