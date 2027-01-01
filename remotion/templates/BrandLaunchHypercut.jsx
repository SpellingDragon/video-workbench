import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BrandLaunchPropsSchema } from "./catalog.js";
import { resolveMediaSrc } from "./mediaUrl.js";

const Crosshair = ({ style }) => (
  <svg width="28" height="28" viewBox="0 0 28 28" style={style}>
    <circle cx="14" cy="14" r="8" fill="none" stroke="#1E1E1E" strokeOpacity="0.4" strokeWidth="1.5" />
    <path d="M 1 14 H 27 M 14 1 V 27" stroke="#1E1E1E" strokeOpacity="0.4" strokeWidth="1.5" />
  </svg>
);

const PosterFrame = ({ src, ink, accent, shadow, ratio = "16 / 9" }) => (
  <div style={{ width: "100%", background: "#FFFDF8", border: "2.5px solid " + ink, borderRadius: 22, overflow: "hidden", boxShadow: "12px 12px 0 " + shadow }}>
    <div style={{ padding: "10px 16px", borderBottom: "2px solid " + ink, display: "flex", alignItems: "center", justifyContent: "space-between", background: accent }}>
      <div style={{ display: "flex", gap: 6 }}>
        <span style={{ width: 10, height: 10, borderRadius: 99, background: "#FF5A36", border: "1px solid " + ink }} />
        <span style={{ width: 10, height: 10, borderRadius: 99, background: "#FFFDF8", border: "1px solid " + ink }} />
      </div>
      <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 12, fontWeight: 700, color: ink, letterSpacing: 1.2 }}>OPENMOTION · ASSET</span>
    </div>
    <div style={{ width: "100%", aspectRatio: ratio, background: "#F6F2EA" }}>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    </div>
  </div>
);

const TopHudBar = ({ brandName, eyebrow, logoSrc, bk, frame, totalFrames, isPortrait }) => {
  const progress = interpolate(frame, [0, totalFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: isPortrait ? 46 : 34, left: isPortrait ? 56 : 76, right: isPortrait ? 56 : 76, display: "flex", alignItems: "center", justifyContent: "space-between", zIndex: 30 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {logoSrc ? <Img src={logoSrc} style={{ width: 42, height: 42, objectFit: "contain" }} /> : null}
        <span style={{ fontSize: 19, fontWeight: 800, color: bk.foreground }}>{brandName}</span>
        <span style={{ padding: "3px 10px", borderRadius: 6, background: "#FFFDF8", border: "1.5px solid " + bk.foreground, fontSize: 12, fontWeight: 700, color: bk.primary, fontFamily: "ui-monospace, monospace" }}>{eyebrow}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 140, height: 8, borderRadius: 99, background: "#FFFDF8", border: "1.5px solid " + bk.foreground, overflow: "hidden" }}>
          <div style={{ width: (progress * 100) + "%", height: "100%", background: bk.primary }} />
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: bk.foreground, fontFamily: "ui-monospace, monospace" }}>{String(Math.floor(frame)).padStart(3, "0")}F</span>
      </div>
    </div>
  );
};

// Editorial asymmetric magazine cover: serif title left, tilted film poster right
const BeatOneHero = ({ props, bk, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 110, mass: 0.9 } });
  const cardEnter = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 14, stiffness: 100 } });
  const exitOpacity = interpolate(frame, [46, 59], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const heroSrc = resolveMediaSrc(props.heroImage);

  return (
    <AbsoluteFill style={{ opacity: exitOpacity }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: isPortrait ? "column" : "row", alignItems: "center", justifyContent: "center", gap: isPortrait ? 42 : 72, padding: isPortrait ? "156px 60px 100px" : "118px 104px 70px" }}>
        <div style={{ flex: isPortrait ? "0 0 auto" : "1 1 52%", width: "100%", transform: "translateY(" + interpolate(enter, [0, 1], [36, 0]) + "px)", opacity: enter }}>
          <div style={{ display: "inline-block", padding: "8px 18px", borderRadius: 999, background: "#FFC83D", border: "2px solid " + bk.foreground, color: bk.foreground, fontSize: isPortrait ? 20 : 17, fontWeight: 800, marginBottom: 26, letterSpacing: 1 }}>
            ✦ VOL.01 · 灵感月刊
          </div>
          <h1 style={{ margin: 0, fontFamily: bk.headingFont, fontSize: isPortrait ? 66 : 82, lineHeight: 1.16, fontWeight: 900, color: bk.foreground, letterSpacing: -1 }}>
            {props.headline}
          </h1>
          <div style={{ width: 110, height: 8, background: bk.primary, margin: "28px 0 22px", borderRadius: 4 }} />
          <p style={{ margin: 0, fontFamily: bk.bodyFont, fontSize: isPortrait ? 26 : 25, lineHeight: 1.55, fontWeight: 500, color: bk.foreground + "d0", maxWidth: 760 }}>
            {props.subheadline}
          </p>
          <div style={{ marginTop: 30, fontFamily: "ui-monospace, monospace", fontSize: 14, fontWeight: 700, color: bk.accent, letterSpacing: 1.5 }}>
            SHOT 01 / 04  ·  F000–F056  ·  30 FPS
          </div>
        </div>

        {heroSrc ? (
          <div style={{ flex: isPortrait ? "0 0 48%" : "0 0 44%", width: "100%", position: "relative", transform: "translateY(" + interpolate(cardEnter, [0, 1], [50, 0]) + "px) rotate(" + interpolate(cardEnter, [0, 1], [8, 3]) + "deg) scale(" + interpolate(cardEnter, [0, 1], [0.92, 1]) + ")", opacity: cardEnter }}>
            <PosterFrame src={heroSrc} ink={bk.foreground} accent="#FFFDF8" shadow={bk.primary} />
            <div style={{ position: "absolute", top: -26, right: -22, width: 86, height: 86, borderRadius: 99, background: bk.accent, border: "2.5px solid " + bk.foreground, color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 24, fontFamily: "Georgia, serif", boxShadow: "3px 3px 0 " + bk.foreground }}>
              16:9
            </div>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const BeatTwoShowcase = ({ props, bk, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardSpring = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const exitOpacity = interpolate(frame, [66, 79], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const heroSrc = resolveMediaSrc(props.heroImage);
  const secSrc = resolveMediaSrc(props.secondaryImage);
  const bullets = Array.isArray(props.featureBullets) ? props.featureBullets.slice(0, 4) : [];
  const chipColors = [bk.primary, bk.accent, "#FFC83D", bk.primary];

  return (
    <AbsoluteFill style={{ opacity: exitOpacity, display: "flex", flexDirection: isPortrait ? "column" : "row", alignItems: "center", justifyContent: "space-between", gap: isPortrait ? 34 : 64, padding: isPortrait ? "152px 60px 88px" : "124px 96px 64px" }}>
      <div style={{ flex: isPortrait ? "0 0 54%" : "1 1 56%", width: "100%", height: isPortrait ? 760 : 760, position: "relative", transform: "translateX(" + interpolate(cardSpring, [0, 1], [-50, 0]) + "px)", opacity: cardSpring }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 24, border: "2.5px solid " + bk.foreground, background: "#FFFDF8", overflow: "hidden", boxShadow: "10px 10px 0 " + bk.accent, display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "12px 22px", borderBottom: "2px solid " + bk.foreground, background: "#F6F2EA", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontWeight: 800, fontSize: 16, color: bk.foreground }}>素材槽位预览 · heroImage</span>
            <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 12, fontWeight: 700, color: bk.accent }}>1920×1080 PNG</span>
          </div>
          <div style={{ flex: 1, background: "#FAF7F0", overflow: "hidden", position: "relative" }}>
            {heroSrc ? <Img src={heroSrc} style={{ width: "100%", height: "100%", objectFit: "contain", padding: 14, transform: "scale(" + interpolate(frame, [0, 80], [1.0, 1.04], { extrapolateRight: "clamp" }) + ")" }} /> : null}
          </div>
        </div>

        {secSrc ? (
          <div style={{ position: "absolute", right: -18, bottom: -18, width: isPortrait ? 260 : 296, background: "#FFFDF8", border: "2.5px solid " + bk.foreground, borderRadius: 16, overflow: "hidden", boxShadow: "6px 6px 0 " + bk.primary }}>
            <div style={{ padding: "5px 12px", background: "#FFC83D", borderBottom: "2px solid " + bk.foreground, fontSize: 11, fontWeight: 800, color: bk.foreground, fontFamily: "ui-monospace, monospace", letterSpacing: 1 }}>
              ★ 分镜参考卡
            </div>
            <div style={{ width: "100%", aspectRatio: "16 / 9", background: "#FAF7F0" }}>
              <Img src={secSrc} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </div>
          </div>
        ) : null}
      </div>

      <div style={{ flex: isPortrait ? "0 0 auto" : "1 1 44%", width: "100%" }}>
        <div style={{ display: "inline-block", padding: "4px 12px", background: "#FFFDF8", border: "1.5px solid " + bk.foreground, borderRadius: 6, fontSize: 13, fontWeight: 800, color: bk.accent, letterSpacing: 2, fontFamily: "ui-monospace, monospace", marginBottom: 18 }}>
          CHAPTER 02 · 拆解
        </div>
        <h2 style={{ margin: "0 0 28px", fontFamily: bk.headingFont, fontSize: isPortrait ? 46 : 52, lineHeight: 1.2, fontWeight: 900, color: bk.foreground }}>
          {props.featureTitle}
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {bullets.map((line, idx) => {
            const itemSpring = spring({ frame: Math.max(0, frame - 8 - idx * 9), fps, config: { damping: 16, stiffness: 130 } });
            const isYellow = chipColors[idx % chipColors.length] === "#FFC83D";
            return (
              <div key={idx} style={{ display: "flex", alignItems: "center", gap: 18, padding: "20px 22px", borderRadius: 16, background: "#FFFDF8", border: "2px solid " + bk.foreground, boxShadow: "4px 4px 0 " + bk.foreground, transform: "translateY(" + interpolate(itemSpring, [0, 1], [30, 0]) + "px)", opacity: itemSpring }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: chipColors[idx % chipColors.length], border: "2px solid " + bk.foreground, color: isYellow ? "#1E1E1E" : "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 17, flexShrink: 0 }}>
                  0{idx + 1}
                </div>
                <div style={{ fontSize: isPortrait ? 24 : 22, fontWeight: 600, color: bk.foreground, lineHeight: 1.42 }}>{line}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BeatThreeMetric = ({ props, bk, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 115 } });
  const exitOpacity = interpolate(frame, [42, 54], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: isPortrait ? "150px 60px" : "110px 120px", opacity: exitOpacity }}>
      <div style={{ width: "100%", maxWidth: isPortrait ? 900 : 1180, padding: isPortrait ? "64px 48px" : "70px 80px", borderRadius: 28, background: "#FFFDF8", border: "3px solid " + bk.foreground, boxShadow: "14px 14px 0 " + bk.primary, textAlign: "center", position: "relative", transform: "scale(" + interpolate(pop, [0, 1], [0.92, 1]) + ")", opacity: pop }}>
        <div style={{ display: "inline-block", padding: "6px 18px", borderRadius: 999, background: "#FFC83D", border: "2px solid " + bk.foreground, fontSize: 14, fontWeight: 800, letterSpacing: 2, marginBottom: 18 }}>
          OPENMOTION LIBRARY
        </div>
        <div style={{ fontFamily: "Georgia, 'Songti SC', serif", fontSize: isPortrait ? 136 : 164, fontWeight: 900, lineHeight: 1.05, color: bk.primary, letterSpacing: -3 }}>
          {props.metricValue}
        </div>
        <div style={{ marginTop: 20, fontSize: isPortrait ? 28 : 30, fontWeight: 700, color: bk.foreground }}>{props.metricLabel}</div>
      </div>
    </AbsoluteFill>
  );
};

const BeatFourCta = ({ props, bk, logoSrc, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 125 } });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: isPortrait ? "150px 60px" : "110px 100px" }}>
      <div style={{ width: "100%", maxWidth: isPortrait ? 920 : 1280, padding: isPortrait ? "64px 44px" : "70px 72px", borderRadius: 28, background: "#FFFDF8", border: "3px solid " + bk.foreground, boxShadow: "14px 14px 0 " + bk.accent, textAlign: "center", transform: "translateY(" + interpolate(enter, [0, 1], [40, 0]) + "px) scale(" + interpolate(enter, [0, 1], [0.95, 1]) + ")", opacity: enter }}>
        {logoSrc ? <Img src={logoSrc} style={{ width: 100, height: 100, objectFit: "contain", margin: "0 auto 24px" }} /> : null}
        <div style={{ fontFamily: bk.headingFont, fontSize: isPortrait ? 56 : 68, fontWeight: 900, color: bk.foreground, lineHeight: 1.2 }}>
          {props.ctaText}
        </div>
        <div style={{ display: "inline-block", marginTop: 32, padding: "14px 34px", borderRadius: 999, background: bk.primary, border: "2px solid " + bk.foreground, color: "#FFFFFF", fontSize: isPortrait ? 20 : 21, fontWeight: 800, boxShadow: "4px 4px 0 " + bk.foreground }}>
          {props.ctaSubtext}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const BrandLaunchHypercut = (rawProps) => {
  const props = BrandLaunchPropsSchema.parse(rawProps || {});
  const bk = props.brandkit;
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const isPortrait = height > width;
  const logoSrc = resolveMediaSrc(props.brandLogo);
  const bgmSrc = resolveMediaSrc(props.bgmAudio);

  return (
    <AbsoluteFill style={{ backgroundColor: bk.background, color: bk.foreground, fontFamily: bk.bodyFont, overflow: "hidden" }}>
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(" + bk.foreground + "14 1.4px, transparent 1.4px)", backgroundSize: "28px 28px" }} />
      <div style={{ position: "absolute", top: 120, right: -90, width: 280, height: 280, borderRadius: 999, background: bk.primary + "18", pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: -110, left: -80, width: 320, height: 320, borderRadius: 999, background: bk.accent + "14", pointerEvents: "none" }} />
      <TopHudBar brandName={props.brandName} eyebrow={props.eyebrow} logoSrc={logoSrc} bk={bk} frame={frame} totalFrames={durationInFrames} isPortrait={isPortrait} />
      <Crosshair style={{ position: "absolute", left: 22, bottom: 22 }} />
      <Crosshair style={{ position: "absolute", right: 22, bottom: 22 }} />
      <Sequence from={0} durationInFrames={60}><BeatOneHero props={props} bk={bk} isPortrait={isPortrait} /></Sequence>
      <Sequence from={56} durationInFrames={80}><BeatTwoShowcase props={props} bk={bk} isPortrait={isPortrait} /></Sequence>
      <Sequence from={132} durationInFrames={55}><BeatThreeMetric props={props} bk={bk} isPortrait={isPortrait} /></Sequence>
      <Sequence from={184} durationInFrames={56}><BeatFourCta props={props} bk={bk} logoSrc={logoSrc} isPortrait={isPortrait} /></Sequence>
      {bgmSrc ? <Audio src={bgmSrc} volume={props.bgmVolume} /> : null}
    </AbsoluteFill>
  );
};
