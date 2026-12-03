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

export interface ChildOccurrence {
  identifier: string;
  name: string;
  type?: Ref;
  lonLat?: [number, number];
}
