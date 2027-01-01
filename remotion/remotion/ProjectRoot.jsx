import React from "react";
import { Composition } from "remotion";
import { ACTIVE_COMPOSITION } from "../motion/project.js";
import { CompositionRoot } from "./CompositionRoot.jsx";
import { ASPECT_PRESETS, TEMPLATE_CATALOG, TEMPLATE_COMPONENTS } from "../templates/index.js";

export const ProjectRoot = () => {
  return (
    <>
      {TEMPLATE_CATALOG.flatMap((tpl) =>
        tpl.aspects.map((aspectKey) => {
          const aspect = ASPECT_PRESETS[aspectKey];
          const Component = TEMPLATE_COMPONENTS[tpl.id];
          return (
            <Composition
              key={`${tpl.id}-${aspectKey}`}
              id={`${tpl.id}-${aspectKey}`}
              component={Component}
              fps={tpl.fps}
              durationInFrames={tpl.durationInFrames}
              width={aspect.width}
              height={aspect.height}
              schema={tpl.schema}
              defaultProps={tpl.defaultProps}
            />
          );
        })
      )}
      <CompositionRoot
        compositionId={ACTIVE_COMPOSITION.id}
        fps={ACTIVE_COMPOSITION.fps}
        plugin={ACTIVE_COMPOSITION.plugin}
      />
    </>
  );
};
