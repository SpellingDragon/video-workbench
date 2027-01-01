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

const GridBackdrop = ({ primary, accent, frame, width, height }) => {
  const shiftX = (frame * 0.9) % 80;
  const shiftY = (frame * 0.45) % 80;
  const glowScale = interpolate(Math.sin(frame / 28), [-1, 1], [0.92, 1.12]);
  return (
    <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          inset: -120,
          backgroundImage: `linear-gradient(to right, ${primary}14 1px, transparent 1px), linear-gradient(to bottom, ${primary}14 1px, transparent 1px)`,
          backgroundSize: "80px 80px",
          transform: `translate3d(${shiftX}px, ${shiftY}px, 0)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: Math.max(width, height) * 0.72,
          height: Math.max(width, height) * 0.72,
          right: -width * 0.16,
          top: -height * 0.2,
          borderRadius: "9999px",
          background: `radial-gradient(circle, ${primary}38 0%, ${accent}16 38%, transparent 72%)`,
          transform: `scale(${glowScale})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: Math.max(width, height) * 0.55,
          height: Math.max(width, height) * 0.55,
          left: -width * 0.14,
          bottom: -height * 0.22,
          borderRadius: "9999px",
          background: `radial-gradient(circle, ${accent}2e 0%, transparent 70%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const TopHudBar = ({ brandName, eyebrow, logoSrc, bk, frame, totalFrames, isPortrait }) => {
  const progress = interpolate(frame, [0, totalFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        top: isPortrait ? 52 : 40,
        left: isPortrait ? 56 : 72,
        right: isPortrait ? 56 : 72,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        zIndex: 20,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {logoSrc ? (
          <Img
            src={logoSrc}
            style={{
              width: 40,
              height: 40,
              objectFit: "contain",
              borderRadius: 10,
              background: `${bk.surface}`,
              padding: 4,
              border: `1px solid ${bk.primary}44`,
            }}
          />
        ) : (
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: bk.primary,
              color: bk.onPrimary,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 18,
            }}
          >
            {(brandName || "V").slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: bk.foreground, letterSpacing: 0.4 }}>
            {brandName}
          </div>
          <div style={{ fontSize: 12, fontWeight: 600, color: bk.primary, letterSpacing: 1.8 }}>
            {eyebrow}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: isPortrait ? 140 : 210,
            height: 6,
            borderRadius: 999,
            background: `${bk.foreground}1f`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${progress * 100}%`,
              height: "100%",
              background: `linear-gradient(90deg, ${bk.primary}, ${bk.accent})`,
            }}
          />
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, color: `${bk.foreground}99`, fontVariantNumeric: "tabular-nums" }}>
          {String(Math.floor(frame)).padStart(3, "0")}F
        </div>
      </div>
    </div>
  );
};

const BeatOneHero = ({ props, bk, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120, mass: 0.85 } });
  const subEnter = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 16, stiffness: 110 } });
  const exitOpacity = interpolate(frame, [46, 59], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const heroSrc = resolveMediaSrc(props.heroImage);
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: isPortrait ? "160px 64px 120px" : "120px 110px 80px",
        opacity: exitOpacity,
      }}
    >
      {heroSrc ? (
        <AbsoluteFill style={{ opacity: 0.2 }}>
          <Img
            src={heroSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${interpolate(frame, [0, 60], [1.06, 1.16], { extrapolateRight: "clamp" })})`,
            }}
          />
        </AbsoluteFill>
      ) : null}
      <div style={{ position: "relative", zIndex: 2, maxWidth: isPortrait ? 920 : 1420, textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 22px",
            borderRadius: 999,
            background: `${bk.primary}22`,
            border: `1px solid ${bk.primary}66`,
            color: bk.primary,
            fontSize: isPortrait ? 20 : 18,
            fontWeight: 700,
            letterSpacing: 2,
            marginBottom: 28,
            transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px)`,
            opacity: enter,
          }}
        >
          <span>●</span>
          <span>{props.eyebrow}</span>
        </div>
        <h1
          style={{
            margin: 0,
            fontFamily: bk.headingFont,
            fontSize: isPortrait ? 86 : 96,
            lineHeight: 1.08,
            fontWeight: 900,
            color: bk.foreground,
            letterSpacing: -1.5,
            transform: `translateY(${interpolate(enter, [0, 1], [54, 0])}px) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
            opacity: enter,
          }}
        >
          {props.headline}
        </h1>
        <p
          style={{
            margin: "28px auto 0",
            maxWidth: isPortrait ? 820 : 1080,
            fontFamily: bk.bodyFont,
            fontSize: isPortrait ? 32 : 30,
            lineHeight: 1.45,
            fontWeight: 500,
            color: `${bk.foreground}cc`,
            transform: `translateY(${interpolate(subEnter, [0, 1], [28, 0])}px)`,
            opacity: subEnter,
          }}
        >
          {props.subheadline}
        </p>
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

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: isPortrait ? "column" : "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: isPortrait ? 44 : 56,
        padding: isPortrait ? "168px 60px 100px" : "130px 76px 76px",
        opacity: exitOpacity,
      }}
    >
      <div
        style={{
          flex: isPortrait ? "0 0 auto" : "1 1 54%",
          width: "100%",
          height: isPortrait ? 640 : 760,
          borderRadius: bk.radius,
          background: bk.surface,
          border: `1.5px solid ${bk.primary}55`,
          overflow: "hidden",
          position: "relative",
          boxShadow: `0 28px 90px ${bk.background}cc`,
          transform: `translateX(${interpolate(cardSpring, [0, 1], [-60, 0])}px) scale(${interpolate(cardSpring, [0, 1], [0.94, 1])})`,
          opacity: cardSpring,
        }}
      >
        {heroSrc ? (
          <Img
            src={heroSrc}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${interpolate(frame, [0, 80], [1.02, 1.1], { extrapolateRight: "clamp" })})`,
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: 40,
              background: `linear-gradient(135deg, ${bk.surface} 0%, ${bk.background} 100%)`,
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: bk.primary, letterSpacing: 2 }}>
              OPENMOTION ASSET SLOT · HERO VISUAL
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 20,
                margin: "24px 0",
              }}
            >
              {[0.78, 0.92, 0.64, 0.88].map((bar, i) => (
                <div
                  key={i}
                  style={{
                    padding: 24,
                    borderRadius: 16,
                    background: `${bk.foreground}0b`,
                    border: `1px solid ${bk.primary}33`,
                  }}
                >
                  <div style={{ fontSize: 14, color: `${bk.foreground}88`, marginBottom: 12 }}>
                    LAYER 0{i + 1}
                  </div>
                  <div style={{ height: 10, borderRadius: 99, background: `${bk.foreground}1a`, overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${bar * interpolate(frame, [i * 5, i * 5 + 24], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}%`,
                        height: "100%",
                        background: i % 2 === 0 ? bk.primary : bk.accent,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 18, color: `${bk.foreground}99` }}>
              在工作台素材库点击任意 OpenMotion 或本地图片即可绑定到此画面
            </div>
          </div>
        )}
        {secSrc ? (
          <div
            style={{
              position: "absolute",
              right: 24,
              bottom: 24,
              width: isPortrait ? 220 : 250,
              height: isPortrait ? 140 : 155,
              borderRadius: 14,
              overflow: "hidden",
              border: `2px solid ${bk.primary}`,
              boxShadow: "0 16px 40px rgba(0,0,0,0.55)",
            }}
          >
            <Img src={secSrc} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ) : null}
      </div>

      <div style={{ flex: isPortrait ? "1 1 auto" : "1 1 46%", width: "100%" }}>
        <div
          style={{
            fontSize: 16,
            fontWeight: 700,
            color: bk.accent,
            letterSpacing: 2.2,
            marginBottom: 14,
          }}
        >
          MODULAR ARCHITECTURE
        </div>
        <h2
          style={{
            margin: "0 0 28px",
            fontFamily: bk.headingFont,
            fontSize: isPortrait ? 52 : 54,
            lineHeight: 1.15,
            fontWeight: 800,
            color: bk.foreground,
          }}
        >
          {props.featureTitle}
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {bullets.map((line, idx) => {
            const itemSpring = spring({
              frame: Math.max(0, frame - 8 - idx * 9),
              fps,
              config: { damping: 16, stiffness: 130 },
            });
            return (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  padding: "20px 24px",
                  borderRadius: 16,
                  background: `${bk.surface}ee`,
                  border: `1px solid ${bk.foreground}1a`,
                  transform: `translateY(${interpolate(itemSpring, [0, 1], [34, 0])}px)`,
                  opacity: itemSpring,
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: idx === 0 ? bk.primary : `${bk.primary}22`,
                    color: idx === 0 ? bk.onPrimary : bk.primary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: 16,
                    flexShrink: 0,
                  }}
                >
                  0{idx + 1}
                </div>
                <div style={{ fontSize: isPortrait ? 26 : 24, fontWeight: 600, color: bk.foreground, lineHeight: 1.35 }}>
                  {line}
                </div>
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
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: isPortrait ? "160px 64px" : "120px 120px",
        opacity: exitOpacity,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: isPortrait ? 920 : 1280,
          padding: isPortrait ? "76px 52px" : "72px 84px",
          borderRadius: 28,
          background: `linear-gradient(145deg, ${bk.surface} 0%, ${bk.background} 100%)`,
          border: `2px solid ${bk.primary}66`,
          textAlign: "center",
          transform: `scale(${interpolate(pop, [0, 1], [0.88, 1])})`,
          opacity: pop,
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 700, color: bk.accent, letterSpacing: 3, marginBottom: 16 }}>
          PRODUCTION SCALE
        </div>
        <div
          style={{
            fontFamily: bk.headingFont,
            fontSize: isPortrait ? 148 : 168,
            fontWeight: 900,
            lineHeight: 1,
            color: bk.primary,
            letterSpacing: -4,
          }}
        >
          {props.metricValue}
        </div>
        <div
          style={{
            marginTop: 22,
            fontSize: isPortrait ? 34 : 36,
            fontWeight: 700,
            color: bk.foreground,
          }}
        >
          {props.metricLabel}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BeatFourCta = ({ props, bk, logoSrc, isPortrait }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 125 } });
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: isPortrait ? "160px 64px" : "120px 100px",
      }}
    >
      <div
        style={{
          textAlign: "center",
          transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px)`,
          opacity: enter,
        }}
      >
        {logoSrc ? (
          <Img
            src={logoSrc}
            style={{
              width: 96,
              height: 96,
              objectFit: "contain",
              margin: "0 auto 28px",
              borderRadius: 20,
              background: bk.surface,
              padding: 12,
              border: `1px solid ${bk.primary}55`,
            }}
          />
        ) : null}
        <div
          style={{
            fontFamily: bk.headingFont,
            fontSize: isPortrait ? 72 : 82,
            fontWeight: 900,
            color: bk.foreground,
            lineHeight: 1.1,
            maxWidth: isPortrait ? 900 : 1280,
          }}
        >
          {props.ctaText}
        </div>
        <div
          style={{
            display: "inline-block",
            marginTop: 32,
            padding: "16px 34px",
            borderRadius: 999,
            background: bk.primary,
            color: bk.onPrimary,
            fontSize: isPortrait ? 26 : 24,
            fontWeight: 800,
            letterSpacing: 0.6,
          }}
        >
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
    <AbsoluteFill
      style={{
        backgroundColor: bk.background,
        color: bk.foreground,
        fontFamily: bk.bodyFont,
        overflow: "hidden",
      }}
    >
      <GridBackdrop primary={bk.primary} accent={bk.accent} frame={frame} width={width} height={height} />
      <TopHudBar
        brandName={props.brandName}
        eyebrow={props.eyebrow}
        logoSrc={logoSrc}
        bk={bk}
        frame={frame}
        totalFrames={durationInFrames}
        isPortrait={isPortrait}
      />
      <Sequence from={0} durationInFrames={60}>
        <BeatOneHero props={props} bk={bk} isPortrait={isPortrait} />
      </Sequence>
      <Sequence from={56} durationInFrames={80}>
        <BeatTwoShowcase props={props} bk={bk} isPortrait={isPortrait} />
      </Sequence>
      <Sequence from={132} durationInFrames={55}>
        <BeatThreeMetric props={props} bk={bk} isPortrait={isPortrait} />
      </Sequence>
      <Sequence from={184} durationInFrames={56}>
        <BeatFourCta props={props} bk={bk} logoSrc={logoSrc} isPortrait={isPortrait} />
      </Sequence>
      {bgmSrc ? <Audio src={bgmSrc} volume={props.bgmVolume} /> : null}
    </AbsoluteFill>
  );
};
