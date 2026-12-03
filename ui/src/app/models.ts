/** View models parsed from ERML 3.0 GML (WFS 2.0 GetFeature responses). */

export interface Ref {
  href?: string;
  title?: string;
}

export interface Qty {
  value: number;
  uom?: string;
}

export interface CommodityInfo {
  gmlId: string;
  label: string;
  uri?: string;
  rank?: number;
}

export interface GradeInfo {
  commodity: string;
  grade?: Qty;
  amount?: Qty;
}

export interface OreMeasureInfo {
  kind: string; // Reserve | Resource | ...
  category?: Ref;
  ore?: Qty;
  includesReserves?: boolean;
  grades: GradeInfo[];
}

export interface OreEstimateInfo {
  date?: string;
  method?: Ref;
  source?: string;
  measures: OreMeasureInfo[];
}

export interface ExplorationInfo {
  type?: Ref;
  begin?: string;
  end?: string;
  result?: Ref;
}

export interface CompositionInfo {
  role?: Ref;
  lithology?: Ref;
  proportion?: string;
}

export interface MineralOccurrenceInfo {
  kind: 'MineralOccurrence';
  gmlId: string;
  identifier?: string;
  name: string;
  lonLat?: [number, number];
  type?: Ref;
  depositModel?: Ref;
  observationMethod?: string;
  positionalAccuracy?: Qty;
  expression: string[];
  form: string[];
  shape: string[];
  parent?: Ref;
  /** identifiers of er:child occurrences */
  children: string[];
  citations: string[];
  commodities: CommodityInfo[];
  estimates: OreEstimateInfo[];
  composition: CompositionInfo[];
  exploration: ExplorationInfo[];
  resourceExtraction: string[];
}

export interface ProductInfo {
  product?: Ref;
  production?: Qty;
  grades: GradeInfo[];
}

export interface ActivityInfo {
  identifier?: string;
  begin?: string;
  end?: string;
  miningType?: Ref;
  oreProcessed?: Qty;
  products: ProductInfo[];
  waste: { type?: Ref; storage?: Ref; impact?: Ref }[];
}

export interface MineInfo {
  kind: 'Mine';
  gmlId: string;
  identifier?: string;
  name: string;
  lonLat?: [number, number];
  names: { name: string; preferred: boolean }[];
  statuses: { status?: Ref; startDate?: string; endDate?: string }[];
  relatedMines: Ref[];
  activities: ActivityInfo[];
  observationMethod?: string;
  positionalAccuracy?: Qty;
}

export type FeatureInfo = MineralOccurrenceInfo | MineInfo;

/** A lightweight hit for search results and multi-feature clicks. */
export interface FeatureHit {
  typeName: string;
  gmlId: string;
  name: string;
  lonLat?: [number, number];
  detail: FeatureInfo;
}

/** The mine worked on an occurrence, from the ERML-Lite views (erl:MineralOccurrenceView.mine_uri -> erl:MineView). */
export interface MineLink {
  identifier: string;
  name?: string;
  status?: Ref;
  /** end of the status period */
  endDate?: string;
  /** identifier and name of the occurrence the link comes from: itself, or an ancestor deposit/project */
  via: string;
  viaName?: string;
}

export interface ChildOccurrence {
  identifier: string;
  name: string;
  type?: Ref;
  lonLat?: [number, number];
}

/** One contribution to a server-side yearly total (amounts in tonnes). */
export interface ResourceTotalPart {
  occurrence: string;
  identifier: string;
  /** the occurrence it is grouped under (normally its deposit), when not itself */
  group?: string;
  category: string;
  method: string;
  date: string;
  amountTonnes: number | null;
  oreTonnes: number | null;
  derived: boolean;
}

/** A yearly total for one series (kind, or kind + category); classification codes are summed. */
export interface ResourceTotal {
  year: number;
  time: number;
  date: string;
  series: string;
  label: string;
  kind: string;
  /** classification codes (JORC code, NI 43-101, ...) of the parts, most used first */
  methods: { label: string; parts: number }[];
  category?: string;
  parts: number;
  amount: { tonnes: number | null; parts: number };
  ore: { tonnes: number | null; parts: number };
  grade: { amountTonnes: number | null; oreTonnes: number | null; parts: number };
  /** parts calculated as ore × grade / carried from an earlier year */
  derived: number;
  carried: number;
  /** the largest contributions */
  largest: ResourceTotalPart[];
}

/** Result of the erml:ResourceTotals WPS process. */
export interface ResourceTotals {
  /** occurrences matching the filter / with their descendants / reporting the commodity */
  selected: number;
  occurrences: number;
  reporting: number;
  commodity: string | null;
  combine: boolean;
  commodities: { label: string; occurrences: number }[];
  units: { amount: string[]; ore: string[]; grade: string[] };
  totals: ResourceTotal[];
}
