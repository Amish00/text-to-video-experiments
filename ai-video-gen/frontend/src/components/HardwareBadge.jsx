import React, { useEffect, useState } from "react";
import { Cpu, Zap, HardDrive, RefreshCw } from "lucide-react";
import { apiHealth } from "../hooks/useApi";

export default function HardwareBadge() {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetch = async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await apiHealth();
      setInfo(data);
    } catch {
      setError(true);
    }
    setLoading(false);
  };

  useEffect(() => { fetch(); }, []);

  if (loading) return (
    <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
      style={{ background: "#18181b", color: "#71717a" }}>
      <RefreshCw size={12} className="animate-spin" /> Detecting hardware…
    </div>
  );

  if (error) return (
    <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full"
      style={{ background: "#1c1917", color: "#f97316", border: "1px solid #431407" }}>
      Backend offline — start the Python server first
    </div>
  );

  const isGPU = info.device === "cuda" || info.device === "mps";

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium`}
        style={{
          background: isGPU ? "#0c1a2b" : "#1c1917",
          color: isGPU ? "#38bdf8" : "#fb923c",
          border: `1px solid ${isGPU ? "#0e4a7a" : "#431407"}`
        }}>
        {isGPU ? <Zap size={12} /> : <Cpu size={12} />}
        {info.device === "cuda"
          ? `GPU: ${info.gpu?.name || "NVIDIA"} (${info.gpu?.vram_gb} GB)`
          : info.device === "mps"
            ? "Apple Silicon (MPS)"
            : "CPU Mode (No GPU)"}
      </div>

      {info.model_loaded && (
        <div className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full"
          style={{ background: "#052e16", color: "#4ade80", border: "1px solid #14532d" }}>
          <HardDrive size={12} /> {info.model_loaded} loaded
        </div>
      )}

      <button onClick={fetch} className="text-xs px-2 py-1.5 rounded-full transition-colors"
        style={{ color: "#52525b" }}
        onMouseEnter={e => e.currentTarget.style.color = "#a1a1aa"}
        onMouseLeave={e => e.currentTarget.style.color = "#52525b"}>
        <RefreshCw size={12} />
      </button>
    </div>
  );
}
