declare module "@remotion-templates/index.js" {
  import type React from "react";
  export const ASPECT_PRESETS: Record<string, { key: string; label: string; width: number; height: number }>;
  export const TEMPLATE_COMPONENTS: Record<string, React.ComponentType<Record<string, unknown>>>;
}
