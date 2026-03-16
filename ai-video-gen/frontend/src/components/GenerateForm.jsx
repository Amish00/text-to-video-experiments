import React, { useState, useEffect } from "react";
import {
  Wand2, ChevronDown, ChevronUp, Info, Sparkles
} from "lucide-react";
import { apiModels, apiGenerate } from "../hooks/useApi";

const EXAMPLE_PROMPTS = [
  "A serene lake at sunrise with mist rising from the water",
  "A futuristic city at night with flying cars and neon lights",
  "A lone wolf running through a snowy forest",
  "Ocean waves crashing on a rocky shore at sunset",
  "A hummingbird hovering near a flower in slow motion",
  "A campfire burning under a starry night sky",
  "Autumn leaves falling from a tree in a park",
  "A rocket launching into space leaving a trail of fire",
];

export default function GenerateForm({ onJobCreated }) {
  const [prompt, setPrompt]           = useState("");
  const [negPrompt, setNegPrompt]     = useState("low quality, blurry, distorted, ugly");
  const [model, setModel]             = useState("auto");
  const [models, setModels]           = useState([]);
  const [advanced, setAdvanced]       = useState(false);
  const [generating, setGenerating]   = useState(false);
  const [error, setError]             = useState("");

  // Advanced params
  const [numFrames,    setNumFrames]    = useState(16);
  const [numSteps,     setNumSteps]     = useState(25);
  const [guidance,     setGuidance]     = useState(7.5);
  const [fps,          setFps]          = useState(8);
  const [width,        setWidth]        = useState(256);
  const [height,       setHeight]       = useState(256);

  useEffect(() => {
    apiModels().then(d => {
      setModels(d.models || []);
    }).catch(() => {});
  }, []);

  const randomPrompt = () => {
    const p = EXAMPLE_PROMPTS[Math.floor(Math.random() * EXAMPLE_PROMPTS.length)];
    setPrompt(p);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) { setError("Please enter a prompt"); return; }
    setError("");
    setGenerating(true);
    try {
      const result = await apiGenerate({
        prompt,
        negative_prompt: negPrompt,
        model,
        num_frames:  numFrames,
        num_steps:   numSteps,
        guidance_scale: guidance,
        fps,
        width,
        height,
      });
      if (result.error) {
        setError(result.error);
      } else {
        onJobCreated(result.job_id);
        setPrompt("");
      }
    } catch (e) {
      setError("Cannot reach the backend. Is the Python server running?");
    }
    setGenerating(false);
  };

  return (
    <div className="rounded-2xl p-6 glass">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Prompt */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold" style={{ color: "#e4e4e7" }}>
              Describe your video
            </label>
            <button type="button" onClick={randomPrompt}
              className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full transition-colors"
              style={{ background: "#27272a", color: "#a1a1aa" }}
              onMouseEnter={e => { e.currentTarget.style.background = "#3f3f46"; e.currentTarget.style.color = "#fafafa"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "#27272a"; e.currentTarget.style.color = "#a1a1aa"; }}>
              <Sparkles size={11} /> Random
            </button>
          </div>
          <textarea
            className="w-full rounded-xl px-4 py-3 text-sm resize-none transition-colors"
            style={{
              background: "#18181b",
              border: "1px solid #3f3f46",
              color: "#fafafa",
              minHeight: 100,
            }}
            placeholder="A majestic eagle soaring over misty mountains at golden hour…"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            onFocus={e => e.target.style.borderColor = "#6366f1"}
            onBlur={e => e.target.style.borderColor = "#3f3f46"}
          />
        </div>

        {/* Model selector */}
        <div>
          <label className="text-sm font-medium mb-2 block" style={{ color: "#a1a1aa" }}>
            Model
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {models.map(m => (
              <button type="button" key={m.id}
                disabled={!m.available}
                onClick={() => m.available && setModel(m.id)}
                className="text-left p-3 rounded-xl border transition-all"
                style={{
                  background: model === m.id ? "#1e1b4b" : "#18181b",
                  borderColor: model === m.id ? "#6366f1" : "#3f3f46",
                  opacity: m.available ? 1 : 0.45,
                  cursor: m.available ? "pointer" : "not-allowed",
                }}>
                <p className="text-xs font-semibold" style={{ color: model === m.id ? "#818cf8" : "#e4e4e7" }}>
                  {m.name}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "#71717a", lineHeight: 1.4 }}>
                  {m.description}
                </p>
                {!m.available && (
                  <p className="text-xs mt-1" style={{ color: "#f97316" }}>
                    Needs {m.min_vram_gb}GB VRAM
                  </p>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Advanced toggle */}
        <button type="button"
          className="flex items-center gap-2 text-xs transition-colors w-full"
          style={{ color: "#71717a" }}
          onMouseEnter={e => e.currentTarget.style.color = "#a1a1aa"}
          onMouseLeave={e => e.currentTarget.style.color = "#71717a"}
          onClick={() => setAdvanced(v => !v)}>
          {advanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          Advanced settings
        </button>

        {advanced && (
          <div className="rounded-xl p-4 space-y-4" style={{ background: "#18181b", border: "1px solid #27272a" }}>
            {/* Negative prompt */}
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: "#71717a" }}>
                Negative Prompt
              </label>
              <input className="w-full rounded-lg px-3 py-2 text-xs"
                style={{ background: "#09090b", border: "1px solid #27272a", color: "#a1a1aa" }}
                value={negPrompt}
                onChange={e => setNegPrompt(e.target.value)}
                onFocus={e => e.target.style.borderColor = "#6366f1"}
                onBlur={e => e.target.style.borderColor = "#27272a"}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <SliderField label="Frames" min={8} max={48} step={4}
                value={numFrames} onChange={setNumFrames}
                tip="More frames = longer video but much slower" />
              <SliderField label="Steps" min={10} max={50} step={5}
                value={numSteps} onChange={setNumSteps}
                tip="More steps = better quality but slower" />
              <SliderField label="Guidance" min={1} max={15} step={0.5}
                value={guidance} onChange={setGuidance}
                tip="How closely to follow the prompt" />
              <SliderField label="FPS" min={4} max={24} step={2}
                value={fps} onChange={setFps} tip="Output video frame rate" />
              <SliderField label="Width" min={128} max={576} step={64}
                value={width} onChange={setWidth} tip="Video width in pixels" />
              <SliderField label="Height" min={128} max={320} step={64}
                value={height} onChange={setHeight} tip="Video height in pixels" />
            </div>

            <div className="flex items-start gap-2 text-xs rounded-lg p-3"
              style={{ background: "#0c0c0e", color: "#71717a", border: "1px solid #27272a" }}>
              <Info size={12} className="mt-0.5 shrink-0" />
              <span>
                <strong style={{ color: "#a1a1aa" }}>CPU mode tip:</strong> Keep frames ≤16, steps ≤20, and resolution at 256×256.
                Generation takes 3–15 minutes on CPU. On a GPU it's 30–90 seconds.
              </span>
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs rounded-lg px-3 py-2"
            style={{ background: "#1c0a09", color: "#f87171", border: "1px solid #450a0a" }}>
            {error}
          </p>
        )}

        <button type="submit" disabled={generating}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition-all"
          style={{
            background: generating ? "#312e81" : "#4f46e5",
            color: "#fff",
            cursor: generating ? "not-allowed" : "pointer",
            opacity: generating ? 0.7 : 1,
          }}
          onMouseEnter={e => { if (!generating) e.currentTarget.style.background = "#4338ca"; }}
          onMouseLeave={e => { if (!generating) e.currentTarget.style.background = "#4f46e5"; }}>
          <Wand2 size={16} />
          {generating ? "Submitting…" : "Generate Video"}
        </button>
      </form>
    </div>
  );
}

function SliderField({ label, min, max, step, value, onChange, tip }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-medium" style={{ color: "#71717a" }}>{label}</label>
        <span className="text-xs font-mono" style={{ color: "#a1a1aa" }}>{value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(+e.target.value)}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
        style={{ accentColor: "#6366f1" }}
        title={tip}
      />
    </div>
  );
}
