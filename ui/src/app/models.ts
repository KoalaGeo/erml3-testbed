import type { TypeName } from './config';

/** View models parsed from ERML 3.0 GML (WFS 2.0 GetFeature documents in the static snapshot). */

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

/** A fully parsed feature, shown in the information pane. */
export interface FeatureHit {
  typeName: TypeName;
  gmlId: string;
  name: string;
  lonLat?: [number, number];
  detail: FeatureInfo;
}

/**
 * A feature as listed in the snapshot's GeoJSON index: enough to draw, search and list it.
 * Opening it loads the full ERML 3.0 document (FeatureHit).
 */
export interface FeatureRef {
  typeName: TypeName;
  gmlId: string;
  identifier: string;
  name: string;
  lonLat: [number, number];
  /** er:MineralOccurrence: er:type slug, e.g. "deposit" */
  type?: string;
  /** er:MineralOccurrence: first commodity slug, e.g. "gold" */
  commodity?: string;
  /** er:MineralOccurrence: identifier of the er:parent occurrence */
  parent?: string;
  /** er:Mine: most recent er:MineStatus slug, e.g. "operating" */
  status?: string;
  /** er:Mine: other er:mineName values */
  names?: string[];
}

/** manifest.json written by tools/export_static.py. */
export interface Manifest {
  title: string;
  generated: string;
  generator: string;
  sample: boolean;
  partial: boolean;
  source: { wfs: string; srsName: string };
  layers: Record<string, { geojson: string; count: number; gml?: string }>;
  schema: string;
}
