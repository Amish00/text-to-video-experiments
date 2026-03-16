import React, { useEffect, useRef, useState } from "react";
import {
  Loader2, CheckCircle2, XCircle, Download, Trash2,
  Film, Clock, Play, Pause
} from "lucide-react";
import { apiGetJob, apiDeleteJob, videoUrl, downloadUrl } from "../hooks/useApi";

const STATUS_COLORS = {
  queued:        { bg: "#1c1917", text: "#fb923c", border: "#431407" },
  loading_model: { bg: "#0c1a2b", text: "#38bdf8", border: "#0e4a7a" },
  generating:    { bg: "#1e1b4b", text: "#818cf8", border: "#312e81" },
  saving:        { bg: "#052e16", text: "#4ade80", border: "#14532d" },
  done:          { bg: "#052e16", text: "#4ade80", border: "#14532d" },
  error:         { bg: "#1c0a09", text: "#f87171", border: "#450a0a" },
};

const STATUS_LABELS = {
  queued:        "Queued",
  loading_model: "Loading model…",
  generating:    "Generating…",
  saving:        "Saving video…",
  done:          "Done",
  error:         "Failed",
};

function elapsed(ts) {
  const s = Math.round(Date.now() / 1000 - ts);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

function JobCard({ job: initialJob, onDelete }) {
  const [job, setJob]       = useState(initialJob);
  const [expanded, setExp]  = useState(false);
  const intervalRef         = useRef(null);

  useEffect(() => {
    setJob(initialJob);
    if (initialJob.status !== "done" && initialJob.status !== "error") {
      intervalRef.current = setInterval(async () => {
        const fresh = await apiGetJob(initialJob.id).catch(() => null);
        if (fresh) {
          setJob(fresh);
          if (fresh.status === "done" || fresh.status === "error") {
            clearInterval(intervalRef.current);
          }
        }
      }, 1500);
    }
    return () => clearInterval(intervalRef.current);
  }, [initialJob.id]);

  const colors   = STATUS_COLORS[job.status] || STATUS_COLORS.queued;
  const isDone   = job.status === "done";
  const isError  = job.status === "error";
  const isActive = !isDone && !isError;

  const handleDelete = async () => {
    await apiDeleteJob(job.id);
    onDelete(job.id);
  };

  return (
    <div className="rounded-2xl overflow-hidden border transition-all"
      style={{ background: "#18181b", borderColor: "#27272a" }}>

      {/* Header */}
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate" style={{ color: "#e4e4e7" }}>
            {job.prompt}
          </p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}>
              {STATUS_LABELS[job.status] || job.status}
            </span>
            <span className="text-xs" style={{ color: "#52525b" }}>
              <Clock size={10} className="inline mr-1" />
              {elapsed(job.created)}
            </span>
            {job.num_frames && (
              <span className="text-xs" style={{ color: "#52525b" }}>
                <Film size={10} className="inline mr-1" />
                {job.num_frames} frames
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isDone && (
            <a href={downloadUrl(job.id, `ai-video-${job.id}.mp4`)}
              target="_blank" rel="noreferrer"
              className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
              style={{ background: "#052e16", color: "#4ade80" }}
              title="Download"
              onMouseEnter={e => e.currentTarget.style.background = "#14532d"}
              onMouseLeave={e => e.currentTarget.style.background = "#052e16"}>
              <Download size={14} />
            </a>
          )}
          <button onClick={handleDelete}
            className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
            style={{ background: "#1c0a09", color: "#f87171" }}
            title="Delete"
            onMouseEnter={e => e.currentTarget.style.background = "#450a0a"}
            onMouseLeave={e => e.currentTarget.style.background = "#1c0a09"}>
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      {isActive && (
        <div className="px-4 pb-3">
          <div className="w-full rounded-full h-1.5" style={{ background: "#27272a" }}>
            <div className="progress-bar h-1.5"
              style={{ width: `${job.progress || 0}%` }} />
          </div>
          <p className="text-xs mt-1" style={{ color: "#71717a" }}>
            {job.progress || 0}%
            {job.step > 0 && ` · step ${job.step}`}
          </p>
        </div>
      )}

      {/* Error detail */}
      {isError && (
        <div className="px-4 pb-4">
          <p className="text-xs rounded-lg p-3"
            style={{ background: "#1c0a09", color: "#f87171", border: "1px solid #450a0a", fontFamily: "monospace" }}>
            {job.error}
          </p>
        </div>
      )}

      {/* Video player */}
      {isDone && (
        <div className="px-4 pb-4">
          <video
            src={videoUrl(job.id)}
            controls loop playsInline
            className="w-full rounded-xl"
            style={{ background: "#000", maxHeight: 360 }}
          />
        </div>
      )}
    </div>
  );
}

export default function JobList({ jobIds, onDelete }) {
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    const load = async () => {
      const results = await Promise.all(
        jobIds.map(id => apiGetJob(id).catch(() => null))
      );
      setJobs(results.filter(Boolean).reverse());
    };
    load();
  }, [jobIds.join(",")]);

  if (jobs.length === 0) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold" style={{ color: "#a1a1aa" }}>
        Generations ({jobs.length})
      </h2>
      {jobs.map(job => (
        <JobCard key={job.id} job={job}
          onDelete={(id) => {
            onDelete(id);
            setJobs(prev => prev.filter(j => j.id !== id));
          }} />
      ))}
    </div>
  );
}
