export interface ClassProgression {
  headers: string[];
  rows: string[][];
}

export interface ClassBasics {
  hitPoints: string | null;
  trainedSkills: string | null;
  classSkills: string | null;
  bonusTalents: string | null;
}

export interface ClassContentTable {
  headers: string[];
  rows: string[][];
}

export interface ClassSection {
  title: string | null;
  level?: number;
  paragraphs: string[];
  tables: ClassContentTable[];
}

export type ClassBbaType = 'full' | 'half' | 'three-quarters';

export interface ClassTalentForm {
  name: string;
  traits: string[];
}

export interface ClassTalent {
  id: string;
  name: string;
  prerequisite: string | null;
  prerequisiteLevel: number | null;
  paragraphs: string[];
  forms?: ClassTalentForm[];
}

export type ClassOrigin = 'tormenta-1.3' | 'homebrew';

export interface ClassDetail {
  kind?: 'basic' | 'prestige';
  origin?: ClassOrigin;
  author?: string;
  reviewIssue?: number;
  bbaType?: ClassBbaType;
  slug: string;
  name: string;
  family: string;
  sourceDocId: string;
  sourceTitle: string;
  status: 'complete' | 'wip' | 'incomplete_source';
  editorialNotes: string[];
  requirements?: string[];
  basics: ClassBasics;
  progression: ClassProgression;
  sections: ClassSection[];
  classTalents: ClassTalent[];
}
