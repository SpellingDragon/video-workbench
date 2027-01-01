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
import { CliTyperPropsSchema } from "./catalog.js";
import { resolveMediaSrc } from "./mediaUrl.js";

export const CliTyperDemo = (rawProps) => {
  const props = CliTyperPropsSchema.parse(rawProps || {});
  const bk = props.brandkit;
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isPortrait = height > width;
  const previewSrc = resolveMediaSrc(props.previewImage);
  const logoSrc = resolveMediaSrc(props.brandLogo);
  const bgmSrc = resolveMediaSrc(props.bgmAudio);

  const headerSpring = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const windowSpring = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 15, stiffness: 110 } });

  const typeStart = 18;
  const typeEnd = 86;
  const typedChars = Math.floor(
    interpolate(frame, [typeStart, typeEnd], [0, props.commandText.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const visibleCommand = props.commandText.slice(0, typedChars);
  const cursorVisible = frame < typeEnd + 18 ? Math.floor(frame / 8) % 2 === 0 : false;
  const outputLines = Array.isArray(props.outputLines) ? props.outputLines : [];
  const previewReveal = spring({
    frame: Math.max(0, frame - 122),
    fps,
    config: { damping: 15, stiffness: 110 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bk.background,
        color: bk.foreground,
        fontFamily: bk.bodyFont,
        padding: isPortrait ? "76px 52px" : "58px 72px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 80% 18%, ${bk.primary}26 0%, transparent 52%), radial-gradient(circle at 18% 82%, ${bk.accent}20 0%, transparent 48%)`,
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [-24, 0])}px)`,
          opacity: headerSpring,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {logoSrc ? (
            <Img
              src={logoSrc}
              style={{
                width: 48,
                height: 48,
                objectFit: "contain",
                borderRadius: 12,
                background: bk.surface,
                padding: 6,
              }}
            />
          ) : null}
          <h1
            style={{
              margin: 0,
              fontFamily: bk.headingFont,
              fontSize: isPortrait ? 44 : 44,
              fontWeight: 800,
              lineHeight: 1.15,
              color: bk.foreground,
            }}
          >
            {props.headline}
          </h1>
        </div>
        <div
          style={{
            padding: "10px 20px",
            borderRadius: 999,
            background: `${bk.primary}22`,
            border: `1px solid ${bk.primary}66`,
            color: bk.primary,
            fontWeight: 800,
            fontSize: 15,
            letterSpacing: 1.8,
            flexShrink: 0,
          }}
        >
          {props.badgeText}
        </div>
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 2,
          flex: 1,
          margin: "34px 0 26px",
          display: "flex",
          flexDirection: isPortrait ? "column" : "row",
          gap: 32,
          minHeight: 0,
        }}
      >
        <div
          style={{
            flex: previewSrc ? (isPortrait ? "1 1 56%" : "1 1 62%") : "1 1 100%",
            borderRadius: 22,
            background: bk.surface,
            border: `1.5px solid ${bk.foreground}24`,
            boxShadow: "0 28px 80px rgba(0, 0, 0, 0.45)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            transform: `translateY(${interpolate(windowSpring, [0, 1], [40, 0])}px) scale(${interpolate(windowSpring, [0, 1], [0.97, 1])})`,
            opacity: windowSpring,
          }}
        >
          <div
            style={{
              height: 54,
              padding: "0 22px",
              background: `${bk.background}bb`,
              borderBottom: `1px solid ${bk.foreground}16`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", gap: 10 }}>
              <span style={{ width: 13, height: 13, borderRadius: 99, background: "#ef4444" }} />
              <span style={{ width: 13, height: 13, borderRadius: 99, background: "#f59e0b" }} />
              <span style={{ width: 13, height: 13, borderRadius: 99, background: "#22c55e" }} />
            </div>
            <div style={{ fontSize: 15, fontWeight: 600, color: `${bk.foreground}88`, fontFamily: "'JetBrains Mono Variable', monospace" }}>
              {props.windowTitle}
            </div>
            <div style={{ width: 48 }} />
          </div>

          <div
            style={{
              flex: 1,
              padding: isPortrait ? "32px 28px" : "36px 38px",
              fontFamily: "'JetBrains Mono Variable', ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: isPortrait ? 22 : 24,
              lineHeight: 1.65,
            }}
          >
            <div style={{ marginBottom: 24 }}>
              <span style={{ color: bk.primary, fontWeight: 700 }}>{props.promptPrefix} </span>
              <span style={{ color: bk.foreground, fontWeight: 600, wordBreak: "break-word" }}>{visibleCommand}</span>
              {cursorVisible ? (
                <span
                  style={{
                    display: "inline-block",
                    width: 13,
                    height: 26,
                    background: bk.primary,
                    marginLeft: 4,
                    verticalAlign: "middle",
                  }}
                />
              ) : null}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {outputLines.map((line, i) => {
                const startF = 94 + i * 16;
                const lineSpring = spring({
                  frame: Math.max(0, frame - startF),
                  fps,
                  config: { damping: 18, stiffness: 150 },
                });
                if (frame < startF) return null;
                const isPass = line.includes("PASSED") || line.includes("OK");
                return (
                  <div
                    key={i}
                    style={{
                      padding: "12px 16px",
                      borderRadius: 12,
                      background: `${bk.background}99`,
                      borderLeft: `4px solid ${isPass ? "#22c55e" : bk.accent}`,
                      color: isPass ? "#bbf7d0" : `${bk.foreground}e0`,
                      fontSize: isPortrait ? 19 : 21,
                      transform: `translateY(${interpolate(lineSpring, [0, 1], [16, 0])}px)`,
                      opacity: lineSpring,
                    }}
                  >
                    {line}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {previewSrc ? (
          <div
            style={{
              flex: isPortrait ? "0 0 42%" : "0 0 38%",
              borderRadius: 22,
              background: bk.surface,
              border: `1.5px solid ${bk.primary}55`,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              transform: `translateX(${interpolate(previewReveal, [0, 1], [48, 0])}px) scale(${interpolate(previewReveal, [0, 1], [0.95, 1])})`,
              opacity: previewReveal,
            }}
          >
            <div
              style={{
                padding: "14px 20px",
                borderBottom: `1px solid ${bk.foreground}16`,
                fontSize: 14,
                fontWeight: 700,
                color: bk.primary,
                letterSpacing: 1.5,
              }}
            >
              RENDERED OUTPUT PREVIEW
            </div>
            <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
              <Img src={previewSrc} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          </div>
        ) : null}
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 17,
          color: `${bk.foreground}88`,
        }}
      >
        <span>{props.footerNote}</span>
        <span style={{ color: bk.primary, fontWeight: 700 }}>Vibe Motion · Remotion</span>
      </div>

      {bgmSrc ? <Audio src={bgmSrc} volume={props.bgmVolume} /> : null}
    </AbsoluteFill>
  );
};
