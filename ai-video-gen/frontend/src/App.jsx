import React, { useState } from "react";
import { Film, Github, Sparkles } from "lucide-react";
import GenerateForm from "./components/GenerateForm";
import JobList from "./components/JobList";
import HardwareBadge from "./components/HardwareBadge";

export default function App() {
  const [jobIds, setJobIds] = useState([]);

  const onJobCreated = (id) => {
    setJobIds(prev => [...prev, id]);
  };
  const onDelete = (id) => {
    setJobIds(prev => prev.filter(j => j !== id));
  };

  return (
    <div className="min-h-screen" style={{ background: "#09090b" }}>
      {/* Header */}
      <header className="border-b" style={{ borderColor: "#18181b" }}>
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "#4f46e5" }}>
              <Film size={18} color="white" />
            </div>
            <div>
              <h1 className="font-bold text-base" style={{ color: "#fafafa" }}>AI Video Gen</h1>
              <p className="text-xs" style={{ color: "#71717a" }}>Local • Free • Open Source</p>
            </div>
          </div>
          <HardwareBadge />
        </div>
      </header>

      {/* Main */}
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {/* Intro */}
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold" style={{ color: "#fafafa" }}>
            Text → Video
          </h2>
          <p className="text-sm" style={{ color: "#71717a" }}>
            Generate short AI videos from text prompts using open-source models.
            Runs entirely on your machine — no API keys, no cloud.
          </p>
        </div>

        {/* Generate form */}
        <GenerateForm onJobCreated={onJobCreated} />

        {/* Job list */}
        <JobList jobIds={jobIds} onDelete={onDelete} />

        {/* Tips */}
        <div className="rounded-2xl p-5 space-y-3"
          style={{ background: "#18181b", border: "1px solid #27272a" }}>
          <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "#52525b" }}>
            Tips for best results
          </p>
          {[
            ["Be specific", "Describe lighting, movement, style — e.g. 'slow motion', 'cinematic', 'golden hour'"],
            ["Start small", "Use 256×256 and 12 frames first to test your prompt quickly"],
            ["First run is slow", "The model downloads once (~4 GB) on first use, then it's cached"],
            ["GPU strongly recommended", "CPU generation takes 5–20 min; a GPU brings it to 30–90 sec"],
          ].map(([title, desc]) => (
            <div key={title} className="flex gap-2 text-xs">
              <Sparkles size={12} className="mt-0.5 shrink-0" style={{ color: "#6366f1" }} />
              <span>
                <strong style={{ color: "#a1a1aa" }}>{title}:</strong>{" "}
                <span style={{ color: "#71717a" }}>{desc}</span>
              </span>
            </div>
          ))}
        </div>
      </main>

      <footer className="text-center py-8 text-xs" style={{ color: "#3f3f46" }}>
        Powered by ModelScope · ZeroScope · HuggingFace Diffusers · PyTorch
      </footer>
    </div>
  );
}
