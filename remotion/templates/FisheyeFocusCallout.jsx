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

export const FisheyeFocusCallout = (rawProps) => {
  const props = FisheyeCalloutPropsSchema.parse(rawProps || {});
  const bk = props.brandkit;
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;
  const targetSrc = resolveMediaSrc(props.targetImage);
  const logoSrc = resolveMediaSrc(props.brandLogo);
  const sfxSrc = resolveMediaSrc(props.sfxAudio);

  // Smooth optical push-in from 1.0x to props.zoomScale centered on (focusX, focusY)
  const pushProgress = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 20, stiffness: 55, mass: 1.1 },
  });
  const zoom = interpolate(pushProgress, [0, 1], [1.0, props.zoomScale]);
  const driftTilt = interpolate(frame, [0, 180], [-1.1, 1.1]);
  const shiftX = (0.5 - props.focusX) * width * (zoom - 1) * 0.72;
  const shiftY = (0.5 - props.focusY) * height * (zoom - 1) * 0.72;

  const reticleSpring = spring({ frame: Math.max(0, frame - 36), fps, config: { damping: 14, stiffness: 130 } });
  const calloutSpring = spring({ frame: Math.max(0, frame - 52), fps, config: { damping: 15, stiffness: 115 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bk.background,
        color: bk.foreground,
        fontFamily: bk.bodyFont,
        overflow: "hidden",
      }}
    >
      {/* Optical stage with subtle barrel curvature framing */}
      <AbsoluteFill
        style={{
          transform: `translate3d(${shiftX}px, ${shiftY}px, 0) scale(${zoom}) rotate(${driftTilt}deg)`,
          transformOrigin: "center center",
        }}
      >
        {targetSrc ? (
          <Img
            src={targetSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : (
          <AbsoluteFill
            style={{
              background: `radial-gradient(circle at ${props.focusX * 100}% ${props.focusY * 100}%, ${bk.surface} 0%, ${bk.background} 78%)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "76%",
                height: "64%",
                borderRadius: 28,
                border: `2px dashed ${bk.primary}55`,
                background: `${bk.surface}aa`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 16,
              }}
            >
              <div style={{ fontSize: 20, fontWeight: 700, color: bk.primary, letterSpacing: 2 }}>
                FISHEYE TARGET FRAME
              </div>
              <div style={{ fontSize: 28, color: `${bk.foreground}cc`, textAlign: "center", padding: "0 40px" }}>
                绑定任意 OpenMotion 画面或产品截图以启用推镜聚焦效果
              </div>
            </div>
          </AbsoluteFill>
        )}
      </AbsoluteFill>

      {/* Optical scanlines / moire texture */}
      {props.showScanlines ? (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 4px)",
            opacity: 0.65,
          }}
        />
      ) : null}

      {/* Fisheye lens vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: `radial-gradient(ellipse at center, transparent 42%, rgba(0, 0, 0, ${props.vignetteStrength * 0.92}) 100%)`,
        }}
      />

      {/* Focal Reticle */}
      <div
        style={{
          position: "absolute",
          left: `${props.focusX * 100}%`,
          top: `${props.focusY * 100}%`,
          width: 112,
          height: 112,
          marginLeft: -56,
          marginTop: -56,
          borderRadius: 999,
          border: `3px solid ${bk.primary}`,
          boxShadow: `0 0 0 8px ${bk.primary}22`,
          transform: `scale(${interpolate(reticleSpring, [0, 1], [1.9, 1])})`,
          opacity: reticleSpring,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 12,
            height: 12,
            marginLeft: -6,
            marginTop: -6,
            borderRadius: 99,
            background: bk.primary,
          }}
        />
      </div>

      {/* Top Title Overlay */}
      <div
        style={{
          position: "absolute",
          top: isPortrait ? 60 : 48,
          left: isPortrait ? 48 : 64,
          right: isPortrait ? 48 : 64,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div
          style={{
            padding: "16px 24px",
            borderRadius: 16,
            background: `${bk.background}dd`,
            border: `1px solid ${bk.foreground}24`,
            maxWidth: isPortrait ? 840 : 980,
          }}
        >
          <div style={{ fontSize: isPortrait ? 34 : 34, fontWeight: 900, color: bk.foreground, fontFamily: bk.headingFont }}>
            {props.title}
          </div>
          <div style={{ fontSize: 18, color: `${bk.foreground}b8`, marginTop: 6 }}>
            {props.subtitle}
          </div>
        </div>
        {logoSrc ? (
          <Img
            src={logoSrc}
            style={{
              width: 60,
              height: 60,
              objectFit: "contain",
              borderRadius: 14,
              background: `${bk.background}dd`,
              padding: 8,
              border: `1px solid ${bk.primary}55`,
            }}
          />
        ) : null}
      </div>

      {/* High-contrast Slide-In Callout Card */}
      <div
        style={{
          position: "absolute",
          left: isPortrait ? 48 : 64,
          right: isPortrait ? 48 : undefined,
          bottom: isPortrait ? 84 : 64,
          width: isPortrait ? undefined : 680,
          padding: "26px 32px",
          borderRadius: 20,
          background: bk.primary,
          color: bk.onPrimary,
          boxShadow: "0 26px 70px rgba(0,0,0,0.6)",
          transform: `translateY(${interpolate(calloutSpring, [0, 1], [120, 0])}px)`,
          opacity: calloutSpring,
        }}
      >
        <div
          style={{
            fontSize: 14,
            fontWeight: 900,
            letterSpacing: 2.2,
            opacity: 0.78,
            marginBottom: 8,
          }}
        >
          {props.calloutTag} · ZOOM {zoom.toFixed(2)}×
        </div>
        <div style={{ fontSize: isPortrait ? 38 : 34, fontWeight: 900, lineHeight: 1.15, fontFamily: bk.headingFont }}>
          {props.calloutTitle}
        </div>
        <div style={{ fontSize: isPortrait ? 24 : 21, fontWeight: 600, lineHeight: 1.45, marginTop: 10, opacity: 0.9 }}>
          {props.calloutBody}
        </div>
      </div>

      {sfxSrc ? <Audio src={sfxSrc} volume={props.sfxVolume} /> : null}
    </AbsoluteFill>
  );
};
