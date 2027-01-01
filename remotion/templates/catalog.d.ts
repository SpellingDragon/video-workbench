import type { ZodTypeAny } from "zod";

export interface AspectPreset {
  key: string;
  label: string;
  width: number;
  height: number;
}

export interface TemplateAssetSlot {
  key: string;
  label: string;
  accepts: string[];
  description: string;
}

export interface TemplateEntry {
  id: string;
  name: string;
  enName: string;
  vibeSource: string;
  category: string;
  description: string;
  fps: number;
  durationInFrames: number;
  reviewFrames: number[];
  aspects: string[];
  schema: ZodTypeAny;
  defaultProps: Record<string, unknown>;
  assetSlots: TemplateAssetSlot[];
  fields: Array<Record<string, unknown>>;
}

export declare const ASPECT_PRESETS: Record<string, AspectPreset>;
export declare const TEMPLATE_CATALOG: TemplateEntry[];
export declare function getTemplateById(id: string): TemplateEntry | null;
export declare function parseCompositionId(compositionId: string): { template: TemplateEntry; aspect: AspectPreset } | null;
export declare function getAllCompositions(): Array<Record<string, unknown>>;
export declare function getSerializableCatalog(): Array<Record<string, unknown>>;
