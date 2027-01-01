import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FisheyeCalloutPropsSchema } from "./catalog.js";
import { resolveMediaSrc } from "./mediaUrl.js";

const Corner = ({ posStyle, borderStyle, ink }) => (
  <div style={{ position: "absolute", width: 34, height: 34, ...posStyle, ...borderStyle, filter: "drop-shadow(0 0 4px rgba(255,253,248,0.95))", outlineColor: ink }} />
);

export const FisheyeFocusCallout = (rawProps) => {
  const props = FisheyeCalloutPropsSchema.parse(rawProps || {});
  const bk = props.brandkit;
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;
  const targetSrc = resolveMediaSrc(props.targetImage);
  const logoSrc = resolveMediaSrc(props.brandLogo);
  const sfxSrc = resolveMediaSrc(props.sfxAudio);

  const pushProgress = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 20, stiffness: 55, mass: 1.1 } });
  const zoom = interpolate(pushProgress, [0, 1], [1.0, props.zoomScale]);
  const shiftX = (0.5 - props.focusX) * width * (zoom - 1) * 0.78;
  const shiftY = (0.5 - props.focusY) * height * (zoom - 1) * 0.78;

  const reticleSpring = spring({ frame: Math.max(0, frame - 34), fps, config: { damping: 14, stiffness: 130 } });
  const calloutSpring = spring({ frame: Math.max(0, frame - 52), fps, config: { damping: 15, stiffness: 115 } });

  return (
    <AbsoluteFill style={{ backgroundColor: bk.background, color: bk.foreground, fontFamily: bk.bodyFont, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: "translate3d(" + shiftX + "px, " + shiftY + "px, 0) scale(" + zoom + ")", transformOrigin: "center center" }}>
        {targetSrc ? (
          <Img src={targetSrc} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : (
          <AbsoluteFill style={{ background: bk.background, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ padding: "40px 56px", borderRadius: 24, background: "#FFFDF8", border: "2.5px dashed " + bk.primary, fontSize: 28, fontWeight: 700, color: bk.foreground }}>
              在素材槽位绑定一张图片，开启推镜聚焦
            </div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>

      {props.showScanlines ? (
        <AbsoluteFill style={{ pointerEvents: "none", backgroundImage: "repeating-linear-gradient(0deg, rgba(30,30,30,0.035) 0px, rgba(30,30,30,0.035) 1px, transparent 1px, transparent 4px)" }} />
      ) : null}

      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at center, transparent 46%, rgba(30, 26, 20, " + (props.vignetteStrength * 0.55).toFixed(3) + ") 100%)" }} />

      {/* Precision viewfinder reticle at (focusX, focusY) */}
      <div style={{ position: "absolute", left: (props.focusX * 100) + "%", top: (props.focusY * 100) + "%", width: 156, height: 156, marginLeft: -78, marginTop: -78, transform: "scale(" + interpolate(reticleSpring, [0, 1], [1.8, 1]) + ")", opacity: reticleSpring, pointerEvents: "none" }}>
        <Corner ink={bk.foreground} posStyle={{ left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5, borderColor: bk.primary, borderStyle: "solid", borderRadius: "10px 0 0 0" }} borderStyle={{}} />
        <Corner ink={bk.foreground} posStyle={{ right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5, borderColor: bk.primary, borderStyle: "solid", borderRadius: "0 10px 0 0" }} borderStyle={{}} />
        <Corner ink={bk.foreground} posStyle={{ left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5, borderColor: bk.primary, borderStyle: "solid", borderRadius: "0 0 0 10px" }} borderStyle={{}} />
        <Corner ink={bk.foreground} posStyle={{ right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5, borderColor: bk.primary, borderStyle: "solid", borderRadius: "0 0 10px 0" }} borderStyle={{}} />
        <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 2, marginLeft: -1, background: "linear-gradient(to bottom, transparent 0%, transparent 42%, " + bk.primary + " 42%, " + bk.primary + " 58%, transparent 58%, transparent 100%)", opacity: 0.7 }} />
        <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 2, marginTop: -1, background: "linear-gradient(to right, transparent 0%, transparent 42%, " + bk.primary + " 42%, " + bk.primary + " 58%, transparent 58%, transparent 100%)", opacity: 0.7 }} />
        <div style={{ position: "absolute", left: "50%", top: "50%", width: 12, height: 12, marginLeft: -6, marginTop: -6, borderRadius: 99, background: bk.primary, border: "2px solid #FFFDF8" }} />
        <div style={{ position: "absolute", left: "50%", bottom: -46, transform: "translateX(-50%)", padding: "4px 12px", borderRadius: 999, background: "#1E1E1E", color: "#FFC83D", fontFamily: "ui-monospace, monospace", fontSize: 12, fontWeight: 800, whiteSpace: "nowrap", letterSpacing: 1 }}>
          ZOOM {zoom.toFixed(2)}×
        </div>
      </div>

      {/* Top Title Card */}
      <div style={{ position: "absolute", top: isPortrait ? 56 : 44, left: isPortrait ? 48 : 64, right: isPortrait ? 48 : 64, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20 }}>
        <div style={{ padding: "16px 24px", borderRadius: 18, background: "#FFFDF8", border: "2px solid " + bk.foreground, boxShadow: "5px 5px 0 " + bk.foreground, maxWidth: isPortrait ? 840 : 900 }}>
          <div style={{ fontSize: isPortrait ? 32 : 32, fontWeight: 900, color: bk.foreground, fontFamily: bk.headingFont }}>{props.title}</div>
          <div style={{ fontSize: 17, fontWeight: 500, color: bk.foreground + "b8", marginTop: 4 }}>{props.subtitle}</div>
        </div>
        {logoSrc ? <Img src={logoSrc} style={{ width: 60, height: 60, objectFit: "contain" }} /> : null}
      </div>

      {/* Bottom Editorial Callout Card */}
      <div style={{ position: "absolute", left: isPortrait ? 48 : 64, right: isPortrait ? 48 : undefined, bottom: isPortrait ? 80 : 58, width: isPortrait ? undefined : 700, padding: "26px 32px 28px", borderRadius: 22, background: "#FFFDF8", color: bk.foreground, border: "2.5px solid " + bk.foreground, boxShadow: "10px 10px 0 " + bk.primary, transform: "translateY(" + interpolate(calloutSpring, [0, 1], [130, 0]) + "px)", opacity: calloutSpring }}>
        <div style={{ display: "inline-block", padding: "5px 14px", borderRadius: 999, background: bk.primary, color: "#FFFFFF", fontSize: 13, fontWeight: 800, letterSpacing: 1.4, marginBottom: 12 }}>
          {props.calloutTag}
        </div>
        <div style={{ fontSize: isPortrait ? 36 : 34, fontWeight: 900, lineHeight: 1.2, fontFamily: bk.headingFont, color: bk.foreground }}>
          {props.calloutTitle}
        </div>
        <div style={{ fontSize: isPortrait ? 22 : 20, fontWeight: 500, lineHeight: 1.5, marginTop: 10, color: bk.foreground + "cc" }}>
          {props.calloutBody}
        </div>
      </div>

      {sfxSrc ? <Audio src={sfxSrc} volume={props.sfxVolume} /> : null}
    </AbsoluteFill>
  );
};
