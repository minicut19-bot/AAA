"use client";
import { useRef, useState, useCallback } from "react";

type Lang = "th" | "en";
type Step = 1 | 2 | 3 | 4;
type PipeState = "" | "active" | "done";

interface Hook { text: string; trend_ref?: string; tip: string }
interface Scene { frame_index: number; description: string }
interface AnalysisResult {
  trend_insights: string[];
  video_summary: string;
  scenes: Scene[];
  hooks: Hook[];
  opening_style: { name: string; description: string; steps: string[] };
}

interface LangStrings {
  s1t: string; s1s: string; upt: string; ups: string;
  chg: string; fl: string; fex: string;
  fc: (n: number, d: number) => string;
  n1: string; s2t: string; pl: string; vl: string;
  el: string; ep: string; bk: string; an: string;
  p1: string; p2: string; p3: string;
  lm: string[][];
  s4t: string; rm: (n: number, p: string) => string;
  tl: string; sl: string; hl: string; stl: string;
  cp: string; cpd: string; rs: string; er: string;
}

const S: Record<Lang, LangStrings> = {
  th: {
    s1t: "อัปโหลดวิดีโอ\nที่ตัดต่อมาแล้ว",
    s1s: "AI วิเคราะห์ footage จริง + แนะนำ trending hook patterns",
    upt: "แตะเพื่อเลือกวิดีโอ", ups: "MP4, MOV, AVI · ทุกขนาดไฟล์",
    chg: "เปลี่ยนวิดีโอ", fl: "Frame ที่ AI จะวิเคราะห์",
    fex: "กำลังดึง frame...",
    fc: (n, d) => `ดึง ${n} frame จากวิดีโอ ${Math.round(d)} วินาที`,
    n1: "ถัดไป →", s2t: "แพลตฟอร์ม\nและ style ของคุณ",
    pl: "แพลตฟอร์ม (เลือกได้หลายอัน)", vl: "Vibe ของคลิปคุณ",
    el: "ข้อมูลเพิ่มเติม (ถ้ามี)", ep: "เช่น: ท่องเที่ยวคนเดียว, สอนทำอาหาร...",
    bk: "← กลับ", an: "วิเคราะห์ด้วย AI ✦",
    p1: "วิเคราะห์ trending hook patterns",
    p2: "วิเคราะห์ footage ของคุณ",
    p3: "สร้าง hook จาก trend + footage",
    lm: [
      ["วิเคราะห์ trending patterns...", "ดูว่า pattern ไหน viral บน platform ที่เลือก"],
      ["กำลังดู footage ของคุณ...", "AI วิเคราะห์แต่ละ scene"],
      ["กำลังเขียน hook...", "รวม trend + footage จริงของคุณ"],
      ["เกือบเสร็จแล้ว...", "จัดเรียงผลลัพธ์"],
    ],
    s4t: "ผลวิเคราะห์\nfootage ของคุณ ✦",
    rm: (n, p) => `${n} frames วิเคราะห์ · ${p}`,
    tl: "🔍 Trending Hook Patterns", sl: "AI เห็นอะไรในวิดีโอ",
    hl: "Hook", stl: "✦ Opening Style ที่แนะนำ",
    cp: "📋 คัดลอก hook นี้", cpd: "✓ คัดลอกแล้ว!",
    rs: "สร้างใหม่ ↩", er: "เกิดข้อผิดพลาด กรุณาลองใหม่ 🙏",
  },
  en: {
    s1t: "Upload your\nedited video",
    s1s: "AI analyzes your actual footage + recommends trending hook patterns",
    upt: "Tap to select video", ups: "MP4, MOV, AVI · Any file size",
    chg: "Change video", fl: "Frames AI will analyze",
    fex: "Extracting frames...",
    fc: (n, d) => `Extracted ${n} frames from ${Math.round(d)}s video`,
    n1: "Next →", s2t: "Platform\n& your style",
    pl: "Platform (select multiple)", vl: "Clip vibe",
    el: "Additional context (optional)", ep: "e.g. solo travel, cooking tutorial...",
    bk: "← Back", an: "Analyze with AI ✦",
    p1: "Analyzing trending hook patterns",
    p2: "Analyzing your footage",
    p3: "Generating hooks from trend + footage",
    lm: [
      ["Analyzing trending patterns...", "Studying what goes viral on your platforms"],
      ["Reviewing your footage...", "AI is scanning each scene"],
      ["Writing your hooks...", "Combining trends with your footage"],
      ["Almost done...", "Putting it all together"],
    ],
    s4t: "Your footage\nanalysis ✦",
    rm: (n, p) => `${n} frames analyzed · ${p}`,
    tl: "🔍 Trending Hook Patterns", sl: "What AI sees in your video",
    hl: "Hook", stl: "✦ Recommended Opening Style",
    cp: "📋 Copy this hook", cpd: "✓ Copied!",
    rs: "Start over ↩", er: "Something went wrong. Please try again 🙏",
  },
};

const PLATFORMS = [
  { id: "TikTok", icon: "🎵", bg: "#ff004433", sub: "9:16 vertical" },
  { id: "Instagram Reels", icon: "📱", bg: "#e040fb22", sub: "Short form" },
  { id: "YouTube", icon: "▶️", bg: "#ff000022", sub: "Long / Shorts" },
  { id: "Facebook", icon: "📘", bg: "#1877f222", sub: "Feed / Reels" },
];

const VIBES = [
  { th: "สนุกขำขัน", en: "Funny", icon: "😄" },
  { th: "ให้ข้อมูล", en: "Educational", icon: "📚" },
  { th: "ดราม่า", en: "Drama", icon: "😢" },
  { th: "ไลฟ์สไตล์", en: "Lifestyle", icon: "✨" },
  { th: "Shock", en: "Shock", icon: "😱" },
  { th: "แรงบันดาลใจ", en: "Inspirational", icon: "🔥" },
];

async function extractFrames(video: HTMLVideoElement): Promise<string[]> {
  const dur = video.duration;
  const step = Math.max(dur / 10, 2);
  const times: number[] = [];
  for (let t = 0; t < dur; t += step) times.push(t);
  if (!times.length) times.push(0);
  const canvas = document.createElement("canvas");
  canvas.width = 320; canvas.height = 180;
  const ctx = canvas.getContext("2d")!;
  const result: string[] = [];
  for (const t of times) {
    await new Promise<void>((res) => { video.currentTime = t; video.onseeked = () => res(); });
    ctx.drawImage(video, 0, 0, 320, 180);
    result.push(canvas.toDataURL("image/jpeg", 0.7));
  }
  return result;
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("th");
  const [step, setStep] = useState<Step>(1);
  const [frames, setFrames] = useState<string[]>([]);
  const [videoName, setVideoName] = useState("");
  const [frameStatus, setFrameStatus] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [selectedVibe, setSelectedVibe] = useState("");
  const [extra, setExtra] = useState("");
  const [pipes, setPipes] = useState<PipeState[]>(["", "", ""]);
  const [loadMsg, setLoadMsg] = useState<string[]>(["", ""]);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [resultMeta, setResultMeta] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dur, setDur] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const s = S[lang];

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("video/")) return;
    const url = URL.createObjectURL(file);
    setVideoName(file.name);
    setFrames([]);
    setFrameStatus(S[lang].fex);
    const vid = videoRef.current!;
    vid.src = url;
    await new Promise<void>((res) => { vid.onloadedmetadata = () => res(); });
    setDur(vid.duration);
    const f = await extractFrames(vid);
    setFrames(f);
    setFrameStatus(S[lang].fc(f.length, vid.duration));
  }, [lang]);

  const togglePlatform = (id: string) =>
    setSelectedPlatforms((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

  const analyze = useCallback(async () => {
    setStep(3);
    setError("");
    setPipes(["active", "", ""]);
    const msgs = S[lang].lm;
    let mi = 0;
    setLoadMsg(msgs[0]);
    const iv = setInterval(() => { mi = (mi + 1) % msgs.length; setLoadMsg(msgs[mi]); }, 2200);
    const t1 = setTimeout(() => setPipes(["done", "active", ""]), 2000);
    const t2 = setTimeout(() => setPipes(["done", "done", "active"]), 4500);
    const plat = selectedPlatforms.length ? selectedPlatforms.join(", ") : "TikTok, Instagram Reels, YouTube";
    const vb = selectedVibe || (lang === "th" ? "ไลฟ์สไตล์" : "Lifestyle");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          frames: frames.map((f) => f.split(",")[1]),
          platforms: selectedPlatforms,
          vibe: vb, extra, lang,
        }),
      });
      clearInterval(iv); clearTimeout(t1); clearTimeout(t2);
      setPipes(["done", "done", "done"]);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setResult(data);
      setResultMeta(S[lang].rm(frames.length, plat));
      setStep(4);
    } catch (e: unknown) {
      clearInterval(iv); clearTimeout(t1); clearTimeout(t2);
      setError(e instanceof Error ? e.message : String(e));
      setStep(4);
    }
  }, [frames, selectedPlatforms, selectedVibe, extra, lang]);

  const reset = () => {
    setStep(1); setFrames([]); setVideoName(""); setDur(0);
    setFrameStatus(""); setSelectedPlatforms([]); setSelectedVibe("");
    setExtra(""); setResult(null); setError("");
    if (videoRef.current) videoRef.current.src = "";
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const copyHook = (text: string, idx: number) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(idx);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  const pipeStyle = (state: PipeState): React.CSSProperties => ({
    display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
    borderRadius: 12,
    border: `1px solid ${state === "active" ? "rgba(200,255,87,0.4)" : state === "done" ? "rgba(124,92,255,0.3)" : "rgba(255,255,255,0.07)"}`,
    background: state === "active" ? "rgba(200,255,87,0.05)" : state === "done" ? "rgba(124,92,255,0.05)" : "#13131a",
    transition: "all 0.4s",
  });

  const pipeLabelStyle = (state: PipeState): React.CSSProperties => ({
    fontSize: 13,
    color: state === "active" ? "#c8ff57" : state === "done" ? "#b8a0ff" : "#888899",
    transition: "color 0.3s",
  });

  const pipeIcons = ["🔍", "🎬", "✦"];
  const pipeLabels = [s.p1, s.p2, s.p3];

  return (
    <div style={{ display: "flex", justifyContent: "center", minHeight: "100vh", background: "#0a0a0f" }}>
      <div style={{ width: "100%", maxWidth: 420, minHeight: "100vh", background: "#0a0a0f", display: "flex", flexDirection: "column" }}>

        {/* Topbar */}
        <div style={{ padding: "20px 20px 0", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ fontWeight: 800, fontSize: 22, letterSpacing: -0.5, color: "#f0f0f5" }}>
            Opening<span style={{ color: "#c8ff57" }}>AI</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ display: "flex", background: "#13131a", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 20, padding: 3, gap: 2 }}>
              {(["th", "en"] as Lang[]).map((l) => (
                <button key={l} onClick={() => setLang(l)} style={{
                  fontSize: 12, fontWeight: 600, padding: "4px 10px", borderRadius: 16,
                  border: "none", cursor: "pointer",
                  background: lang === l ? "#c8ff57" : "transparent",
                  color: lang === l ? "#0a0a0f" : "#888899",
                  transition: "all 0.2s",
                }}>{l === "th" ? "ไทย" : "ENG"}</button>
              ))}
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, background: "rgba(200,255,87,0.1)", border: "1px solid rgba(200,255,87,0.25)", color: "#c8ff57", padding: "4px 10px", borderRadius: 20 }}>v4</div>
          </div>
        </div>

        {/* Step dots */}
        <div style={{ display: "flex", gap: 6, padding: "16px 20px 0", flexShrink: 0 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{
              height: 3, flex: 1, borderRadius: 2,
              background: i < step && step <= 4 ? "#7c5cff" : i === Math.min(step, 3) ? "#c8ff57" : "rgba(255,255,255,0.07)",
              transition: "background 0.3s",
            }} />
          ))}
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: 20, flex: 1, overflowY: "auto", paddingBottom: 32 }}>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.25, letterSpacing: -0.5, whiteSpace: "pre-line", color: "#f0f0f5" }}>{s.s1t}</div>
              <div style={{ fontSize: 14, color: "#888899", lineHeight: 1.6, marginTop: 6 }}>{s.s1s}</div>
            </div>
            {frames.length === 0 && (
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${dragging ? "#c8ff57" : "rgba(200,255,87,0.25)"}`,
                  borderRadius: 18, padding: "36px 20px",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 12,
                  cursor: "pointer", textAlign: "center",
                  background: dragging ? "rgba(200,255,87,0.08)" : "rgba(200,255,87,0.03)",
                  transition: "all 0.2s",
                }}
              >
                <input ref={fileInputRef} type="file" accept="video/*" style={{ display: "none" }}
                  onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
                <div style={{ fontSize: 36 }}>🎬</div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{s.upt}</div>
                <div style={{ fontSize: 12, color: "#888899" }}>{s.ups}</div>
              </div>
            )}
            <video ref={videoRef} muted playsInline controls
              style={{ display: frames.length > 0 ? "block" : "none", width: "100%", borderRadius: 14, background: "#000", maxHeight: 200, objectFit: "contain" }} />
            {frames.length > 0 && (
              <>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ fontSize: 13, color: "#888899", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 220 }}>{videoName}</div>
                  <button onClick={() => { setFrames([]); setVideoName(""); setFrameStatus(""); if (videoRef.current) videoRef.current.src = ""; if (fileInputRef.current) fileInputRef.current.value = ""; }}
                    style={{ fontSize: 12, color: "#7c5cff", background: "none", border: "none", cursor: "pointer" }}>{s.chg}</button>
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#888899", letterSpacing: 0.5, textTransform: "uppercase" }}>{s.fl}</div>
                <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4 }}>
                  {frames.map((f, i) => <img key={i} src={f} alt="" style={{ width: 58, height: 58, borderRadius: 8, objectFit: "cover", flexShrink: 0, border: "1.5px solid rgba(255,255,255,0.07)" }} />)}
                </div>
                <div style={{ fontSize: 12, color: "#888899" }}>{frameStatus}</div>
              </>
            )}
            {frames.length === 0 && frameStatus && <div style={{ fontSize: 12, color: "#888899" }}>{frameStatus}</div>}
            <button disabled={frames.length === 0} onClick={() => setStep(2)} style={{
              background: "#c8ff57", color: "#0a0a0f", fontWeight: 700, fontSize: 16,
              border: "none", borderRadius: 16, padding: "16px 24px", width: "100%",
              cursor: frames.length > 0 ? "pointer" : "not-allowed",
              opacity: frames.length > 0 ? 1 : 0.35, transition: "all 0.2s",
            }}>{s.n1}</button>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: 20, flex: 1, overflowY: "auto", paddingBottom: 32 }}>
            <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.25, letterSpacing: -0.5, whiteSpace: "pre-line", color: "#f0f0f5" }}>{s.s2t}</div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#888899", letterSpacing: 0.5, textTransform: "uppercase" }}>{s.pl}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {PLATFORMS.map((p) => {
                const sel = selectedPlatforms.includes(p.id);
                return (
                  <div key={p.id} onClick={() => togglePlatform(p.id)} style={{
                    background: sel ? "rgba(200,255,87,0.07)" : "#13131a",
                    border: `1.5px solid ${sel ? "#c8ff57" : "rgba(255,255,255,0.07)"}`,
                    borderRadius: 14, padding: "12px 14px",
                    display: "flex", alignItems: "center", gap: 10,
                    cursor: "pointer", transition: "all 0.2s",
                  }}>
                    <div style={{ width: 28, height: 28, borderRadius: 8, background: p.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>{p.icon}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#f0f0f5" }}>{p.id}</div>
                      <div style={{ fontSize: 11, color: "#888899" }}>{p.sub}</div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#888899", letterSpacing: 0.5, textTransform: "uppercase" }}>{s.vl}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {VIBES.map((v) => {
                const label = lang === "th" ? v.th : v.en;
                const sel = selectedVibe === label;
                return (
                  <div key={v.en} onClick={() => setSelectedVibe(sel ? "" : label)} style={{
                    background: sel ? "rgba(124,92,255,0.12)" : "#13131a",
                    border: `1.5px solid ${sel ? "#7c5cff" : "rgba(255,255,255,0.07)"}`,
                    color: sel ? "#b8a0ff" : "#f0f0f5",
                    borderRadius: 50, padding: "6px 14px", fontSize: 13, cursor: "pointer", transition: "all 0.2s",
                  }}>{v.icon} {label}</div>
                );
              })}
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#888899", letterSpacing: 0.5, textTransform: "uppercase" }}>{s.el}</div>
            <textarea value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={s.ep} rows={2} style={{
              background: "#13131a", border: "1.5px solid rgba(255,255,255,0.07)",
              borderRadius: 14, color: "#f0f0f5", fontSize: 15,
              padding: "12px 14px", width: "100%", resize: "none", outline: "none", lineHeight: 1.5, fontFamily: "inherit",
            }} />
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setStep(1)} style={{ flex: "0 0 auto", background: "transparent", color: "#888899", border: "1.5px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 20px", cursor: "pointer", fontSize: 14, fontFamily: "inherit" }}>{s.bk}</button>
              <button onClick={analyze} style={{ flex: 1, background: "#c8ff57", color: "#0a0a0f", fontWeight: 700, fontSize: 16, border: "none", borderRadius: 16, padding: "16px 24px", cursor: "pointer", fontFamily: "inherit" }}>{s.an}</button>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: "40px 20px", flex: 1, textAlign: "center" }}>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
            <div style={{ width: 72, height: 72, borderRadius: "50%", border: "3px solid rgba(255,255,255,0.07)", borderTopColor: "#c8ff57", animation: "spin 0.9s linear infinite" }} />
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#f0f0f5" }}>{loadMsg[0]}</div>
              <div style={{ fontSize: 13, color: "#888899", marginTop: 6 }}>{loadMsg[1]}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%", maxWidth: 300 }}>
              {pipeLabels.map((label, i) => (
                <div key={i} style={pipeStyle(pipes[i] as PipeState)}>
                  <div style={{ fontSize: 16, width: 24, textAlign: "center" }}>{pipeIcons[i]}</div>
                  <div style={pipeLabelStyle(pipes[i] as PipeState)}>{label}</div>
                  <span style={{ marginLeft: "auto", fontSize: 12, color: "#b8a0ff", opacity: pipes[i] === "done" ? 1 : 0, transition: "opacity 0.3s", flexShrink: 0 }}>✓</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center", maxWidth: 240 }}>
              {frames.slice(0, 5).map((f, i) => <img key={i} src={f} alt="" style={{ width: 48, height: 48, borderRadius: 8, objectFit: "cover", border: "1.5px solid rgba(255,255,255,0.07)", opacity: 0.6 }} />)}
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, padding: 20, flex: 1, overflowY: "auto", paddingBottom: 32 }}>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.25, letterSpacing: -0.5, whiteSpace: "pre-line", color: "#f0f0f5" }}>{s.s4t}</div>
              <div style={{ fontSize: 14, color: "#888899", marginTop: 6 }}>{resultMeta}</div>
            </div>
            {error && (
              <div style={{ background: "rgba(255,92,138,0.1)", border: "1.5px solid rgba(255,92,138,0.25)", borderRadius: 14, padding: 16, fontSize: 14, color: "#ff9ab5", lineHeight: 1.6 }}>
                {s.er}<br /><small style={{ opacity: 0.5, fontSize: 11 }}>{error}</small>
              </div>
            )}
            {result && <>
              {result.trend_insights?.length > 0 && (
                <div style={{ background: "#13131a", border: "1.5px solid rgba(200,255,87,0.2)", borderRadius: 18, padding: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: "#c8ff57", marginBottom: 10 }}>{s.tl}</div>
                  {result.trend_insights.map((t, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 8 }}>
                      <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#c8ff57", marginTop: 6, flexShrink: 0 }} />
                      <div style={{ fontSize: 13, color: "#888899", lineHeight: 1.55 }}>{t}</div>
                    </div>
                  ))}
                </div>
              )}
              {result.video_summary && (
                <div style={{ background: "#13131a", border: "1.5px solid rgba(255,255,255,0.07)", borderRadius: 18, padding: 16 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: "#888899", marginBottom: 10 }}>{s.sl}</div>
                  <div style={{ fontSize: 14, lineHeight: 1.6, color: "#f0f0f5" }}>{result.video_summary}</div>
                  {result.scenes?.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
                      {result.scenes.map((sc, i) => {
                        const src = frames[Math.min(sc.frame_index || 0, frames.length - 1)];
                        return (
                          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                            {src && <img src={src} alt="" style={{ width: 48, height: 48, borderRadius: 8, objectFit: "cover", flexShrink: 0, border: "1px solid rgba(255,255,255,0.07)" }} />}
                            <div style={{ fontSize: 13, color: "#888899", lineHeight: 1.5, paddingTop: 2 }}>{sc.description}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              {result.hooks?.map((hook, i) => (
                <div key={i} style={{ background: "#13131a", border: "1.5px solid rgba(255,255,255,0.07)", borderRadius: 18, overflow: "hidden" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px 10px" }}>
                    <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: "#888899" }}>{s.hl} {i + 1}</div>
                    <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#1c1c26", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#c8ff57" }}>{i + 1}</div>
                  </div>
                  <div style={{ padding: "0 16px 14px", fontSize: 16, fontWeight: 500, lineHeight: 1.5, color: "#f0f0f5" }}>{hook.text}</div>
                  {hook.trend_ref && <div style={{ margin: "0 16px 10px", fontSize: 11, color: "#c8ff57", opacity: 0.8, letterSpacing: 0.3 }}>{hook.trend_ref}</div>}
                  <div style={{ height: 1, background: "rgba(255,255,255,0.07)", margin: "0 16px" }} />
                  <div style={{ padding: "12px 16px", display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ width: 20, height: 20, borderRadius: 6, background: "rgba(124,92,255,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, flexShrink: 0, color: "#b8a0ff" }}>💡</div>
                    <div style={{ fontSize: 13, color: "#888899", lineHeight: 1.55 }}>{hook.tip}</div>
                  </div>
                  <button onClick={() => copyHook(hook.text, i)} style={{
                    margin: "0 16px 14px", background: "#1c1c26", border: "none", borderRadius: 10,
                    color: copied === i ? "#c8ff57" : "#888899", fontSize: 13, padding: "8px 14px",
                    cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontWeight: 500, fontFamily: "inherit",
                  }}>{copied === i ? s.cpd : s.cp}</button>
                </div>
              ))}
              {result.opening_style && (
                <div style={{ background: "linear-gradient(135deg,rgba(124,92,255,0.15),rgba(200,255,87,0.08))", border: "1.5px solid rgba(124,92,255,0.3)", borderRadius: 18, padding: "18px 16px" }}>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: "#b8a0ff", marginBottom: 8 }}>{s.stl}</div>
                  <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 8, color: "#f0f0f5" }}>{result.opening_style.name}</div>
                  <div style={{ fontSize: 13, color: "#888899", lineHeight: 1.6 }}>{result.opening_style.description}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
                    {result.opening_style.steps.map((st, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                        <div style={{ width: 22, height: 22, borderRadius: "50%", border: "1px solid rgba(200,255,87,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#c8ff57", flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                        <div style={{ fontSize: 13, color: "#888899", lineHeight: 1.55 }}>{st}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>}
            <button onClick={reset} style={{ background: "transparent", color: "#888899", border: "1.5px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "13px 24px", cursor: "pointer", fontSize: 14, fontFamily: "inherit", marginTop: 4 }}>{s.rs}</button>
          </div>
        )}
      </div>
    </div>
  );
}
