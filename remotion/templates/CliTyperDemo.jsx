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
  const windowSpring = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 15, stiffness: 110 } });

  const typeStart = 16;
  const typeEnd = 78;
  const typedChars = Math.floor(interpolate(frame, [typeStart, typeEnd], [0, props.commandText.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const visibleCommand = props.commandText.slice(0, typedChars);
  const cursorVisible = frame < typeEnd + 20 ? Math.floor(frame / 8) % 2 === 0 : true;
  const outputLines = Array.isArray(props.outputLines) ? props.outputLines : [];
  const previewReveal = spring({ frame: Math.max(0, frame - 118), fps, config: { damping: 15, stiffness: 110 } });

  return (
    <AbsoluteFill style={{ backgroundColor: bk.background, color: bk.foreground, fontFamily: bk.bodyFont, padding: isPortrait ? "70px 52px" : "52px 72px", display: "flex", flexDirection: "column", justifyContent: "space-between", overflow: "hidden" }}>
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(" + bk.foreground + "14 1.4px, transparent 1.4px)", backgroundSize: "26px 26px", pointerEvents: "none" }} />

      <div style={{ position: "relative", zIndex: 2, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 24, transform: "translateY(" + interpolate(headerSpring, [0, 1], [-24, 0]) + "px)", opacity: headerSpring }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {logoSrc ? <Img src={logoSrc} style={{ width: 52, height: 52, objectFit: "contain" }} /> : null}
          <h1 style={{ margin: 0, fontFamily: bk.headingFont, fontSize: isPortrait ? 42 : 44, fontWeight: 900, lineHeight: 1.15, color: bk.foreground }}>
            {props.headline}
          </h1>
        </div>
        <div style={{ padding: "10px 20px", borderRadius: 999, background: "#FFC83D", border: "2px solid " + bk.foreground, color: bk.foreground, fontWeight: 900, fontSize: 15, letterSpacing: 1.6, flexShrink: 0, boxShadow: "3px 3px 0 " + bk.foreground }}>
          {props.badgeText}
        </div>
      </div>

      <div style={{ position: "relative", zIndex: 2, flex: 1, margin: "34px 0 28px", display: "flex", flexDirection: isPortrait ? "column" : "row", gap: 34, minHeight: 0 }}>
        <div style={{ flex: previewSrc ? (isPortrait ? "1 1 58%" : "1 1 62%") : "1 1 100%", borderRadius: 22, background: "#FFFDF8", border: "2.5px solid " + bk.foreground, boxShadow: "10px 10px 0 " + bk.accent, display: "flex", flexDirection: "column", overflow: "hidden", transform: "translateY(" + interpolate(windowSpring, [0, 1], [40, 0]) + "px) scale(" + interpolate(windowSpring, [0, 1], [0.97, 1]) + ")", opacity: windowSpring }}>
          <div style={{ height: 56, padding: "0 22px", background: "#F6F2EA", borderBottom: "2px solid " + bk.foreground, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 9 }}>
              <span style={{ width: 14, height: 14, borderRadius: 99, background: "#FF5A36", border: "1.5px solid " + bk.foreground }} />
              <span style={{ width: 14, height: 14, borderRadius: 99, background: "#FFC83D", border: "1.5px solid " + bk.foreground }} />
              <span style={{ width: 14, height: 14, borderRadius: 99, background: "#22c55e", border: "1.5px solid " + bk.foreground }} />
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: bk.foreground, fontFamily: "ui-monospace, monospace" }}>{props.windowTitle}</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: bk.primary, fontFamily: "ui-monospace, monospace" }}>zsh</div>
          </div>

          <div style={{ flex: 1, padding: isPortrait ? "30px 28px" : "32px 36px", fontFamily: "ui-monospace, 'JetBrains Mono', Menlo, monospace", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "18px 20px", borderRadius: 14, background: "#F6F2EA", border: "1.5px solid " + bk.foreground, fontSize: isPortrait ? 21 : 22, lineHeight: 1.5, marginBottom: 24 }}>
              <span style={{ color: bk.primary, fontWeight: 800 }}>{props.promptPrefix} </span>
              <span style={{ color: bk.foreground, fontWeight: 700, wordBreak: "break-word" }}>{visibleCommand}</span>
              <span style={{ display: "inline-block", width: 12, height: 23, background: bk.primary, marginLeft: 4, verticalAlign: "middle", opacity: cursorVisible ? 1 : 0 }} />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 22, padding: '14px 16px', borderRadius: 14, background: '#FAF7F0', border: '1.5px solid ' + bk.foreground + '22' }}>
              {['doctor', 'assets', 'still', 'probe'].map((step, si) => {
                const doneFrame = [0, 88, 118, 148][si];
                const active = frame >= doneFrame;
                const bg = si === 3 ? (frame >= 148 ? bk.accent : '#E9EDFF') : (active ? bk.primary : '#EFE9DD');
                const fg = (si < 3 && active) || (si === 3 && active) ? '#FFFFFF' : bk.foreground;
                return (
                  <React.Fragment key={step}>
                    <div style={{ flex: 1, padding: '8px 10px', borderRadius: 9, background: bg, border: '1.5px solid ' + bk.foreground, color: fg, textAlign: 'center', fontSize: 14, fontWeight: 800, fontFamily: 'ui-monospace, monospace' }}>
                      {(si < 3 && active) || (si === 3 && active) ? '✓ ' : (si + 1) + '. '}{step}
                    </div>
                    {si < 3 ? <span style={{ color: bk.foreground + '66', fontWeight: 900 }}>→</span> : null}
                  </React.Fragment>
                );
              })}
            </div>

            <div style={{ fontSize: 12, fontWeight: 800, color: bk.foreground + "80", letterSpacing: 2, marginBottom: 12, fontFamily: bk.bodyFont }}>执行日志 · OUTPUT</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
              {outputLines.map((line, i) => {
                const startF = 88 + i * 15;
                const lineSpring = spring({ frame: Math.max(0, frame - startF), fps, config: { damping: 18, stiffness: 150 } });
                if (frame < startF) return null;
                const isPass = line.includes("PASS") || line.includes("[✓]") || line.includes("OK");
                const barColor = isPass ? "#0E9F6E" : i % 2 === 0 ? bk.accent : bk.primary;
                return (
                  <div key={i} style={{ padding: "14px 18px", borderRadius: 12, background: "#FFFDF8", border: "1.5px solid " + bk.foreground + "33", borderLeft: "6px solid " + barColor, color: bk.foreground, fontSize: isPortrait ? 19 : 20, fontWeight: 600, transform: "translateY(" + interpolate(lineSpring, [0, 1], [16, 0]) + "px)", opacity: lineSpring }}>
                    {line}
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: "auto", paddingTop: 22, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: bk.foreground + "88", fontFamily: bk.bodyFont }}>
              <span><b style={{ color: "#0E9F6E" }}>●</b> 就绪 · 帧驱动无漂移</span>
              <span style={{ fontFamily: "ui-monospace, monospace" }}>UTF-8 · {Math.round(Math.min(frame, 209))}f</span>
            </div>
          </div>
        </div>

        {previewSrc ? (
          <div style={{ flex: isPortrait ? "0 0 38%" : "0 0 38%", borderRadius: 22, background: "#FFFDF8", border: "2.5px solid " + bk.foreground, boxShadow: "10px 10px 0 #FFC83D", overflow: "hidden", display: "flex", flexDirection: "column", transform: "translateX(" + interpolate(previewReveal, [0, 1], [48, 0]) + "px) rotate(" + interpolate(previewReveal, [0, 1], [4, 0]) + "deg)", opacity: previewReveal }}>
            <div style={{ padding: "13px 20px", background: "#FFC83D", borderBottom: "2px solid " + bk.foreground, fontSize: 14, fontWeight: 800, color: bk.foreground, letterSpacing: 1.2, display: "flex", justifyContent: "space-between" }}>
              <span>成片预览</span>
              <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 12 }}>STILL PREVIEW</span>
            </div>
            <div style={{ flex: 1, background: "#FAF7F0", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
              <Img src={previewSrc} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </div>
          </div>
        ) : null}
      </div>

      <div style={{ position: "relative", zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 16, color: bk.foreground + "aa", fontWeight: 600 }}>
        <span>{props.footerNote}</span>
        <span style={{ color: bk.primary, fontWeight: 800 }}>Vibe Motion · Remotion</span>
      </div>

      {bgmSrc ? <Audio src={bgmSrc} volume={props.bgmVolume} /> : null}
    </AbsoluteFill>
  );
};
