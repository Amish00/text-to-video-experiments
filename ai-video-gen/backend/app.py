"""
AI Video Generator - Backend API
Supports: text-to-video, image-to-video
Models: ModelScope 1.7B (CPU-friendly), ZeroScope 576w (GPU)
"""

import os
import gc
import sys
import time
import uuid
import json
import logging
import traceback
import threading
from pathlib import Path

import torch
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

# ── Setup ─────────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
log = logging.getLogger(__name__)

app   = Flask(__name__)
CORS(app)

OUTPUT_DIR = Path("outputs")
OUTPUT_DIR.mkdir(exist_ok=True)

# Global pipeline (loaded once, reused)
_pipeline      = None
_pipeline_lock = threading.Lock()
_current_model = None

# Job tracking
jobs: dict[str, dict] = {}


# ── Device detection ──────────────────────────────────────────────────────────
def get_device() -> str:
    if torch.cuda.is_available():
        vram_gb = torch.cuda.get_device_properties(0).total_memory / 1e9
        log.info(f"CUDA GPU detected: {torch.cuda.get_device_name(0)} ({vram_gb:.1f} GB VRAM)")
        return "cuda"
    elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        log.info("Apple Silicon MPS detected")
        return "mps"
    else:
        log.info("No GPU detected — using CPU (slower generation)")
        return "cpu"

DEVICE = get_device()


# ── Model loader ──────────────────────────────────────────────────────────────
def load_pipeline(model_choice: str = "auto"):
    """Load the best model for the current hardware."""
    global _pipeline, _current_model

    if _pipeline is not None and _current_model == model_choice:
        return _pipeline

    # Free previous pipeline
    if _pipeline is not None:
        log.info("Unloading previous model...")
        del _pipeline
        _pipeline = None
        gc.collect()
        if DEVICE == "cuda":
            torch.cuda.empty_cache()

    from diffusers import DiffusionPipeline, DPMSolverMultistepScheduler

    # ── Auto-select model based on hardware ──────────────────────────────────
    if model_choice == "auto":
        if DEVICE == "cuda":
            vram_gb = torch.cuda.get_device_properties(0).total_memory / 1e9
            if vram_gb >= 8:
                model_choice = "zeroscope"
            else:
                model_choice = "modelscope"
        else:
            model_choice = "modelscope"

    log.info(f"Loading model: {model_choice} on {DEVICE}")

    dtype = torch.float16 if DEVICE in ("cuda", "mps") else torch.float32

    if model_choice == "zeroscope":
        pipe = DiffusionPipeline.from_pretrained(
            "cerspense/zeroscope_v2_576w",
            torch_dtype=dtype,
        )
        pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config)
        # Safer: move to device directly instead of cpu_offload
        try:
            pipe.enable_model_cpu_offload()
        except Exception:
            pipe = pipe.to(DEVICE)
        pipe.enable_vae_slicing()

    elif model_choice == "modelscope":
        pipe = DiffusionPipeline.from_pretrained(
            "damo-vilab/text-to-video-ms-1.7b",
            torch_dtype=dtype,
            variant="fp16" if dtype == torch.float16 else None,
        )
        pipe.scheduler = DPMSolverMultistepScheduler.from_config(pipe.scheduler.config)
        # Safer fallback
        try:
            pipe.enable_model_cpu_offload()
        except Exception:
            log.warning("cpu_offload not available, loading to device directly")
            pipe = pipe.to(DEVICE)
        pipe.enable_vae_slicing()

    else:
        raise ValueError(f"Unknown model: {model_choice}")

    _pipeline      = pipe
    _current_model = model_choice
    log.info(f"✅ Model '{model_choice}' loaded successfully")
    return pipe


# ── Generation worker ─────────────────────────────────────────────────────────
def generate_video_worker(job_id: str, params: dict):
    """Runs in a background thread. Updates jobs[job_id] with progress."""
    try:
        jobs[job_id]["status"]   = "loading_model"
        jobs[job_id]["progress"] = 5

        model_choice = params.get("model", "auto")

        with _pipeline_lock:
            pipe = load_pipeline(model_choice)

        jobs[job_id]["status"]   = "generating"
        jobs[job_id]["progress"] = 15

        prompt          = params["prompt"]
        negative_prompt = params.get("negative_prompt", "low quality, blurry, distorted, ugly, bad anatomy")
        num_frames      = min(int(params.get("num_frames", 16)), 48)
        num_steps       = min(int(params.get("num_steps", 25)), 50)
        guidance_scale  = float(params.get("guidance_scale", 7.5))
        width           = int(params.get("width", 256))
        height          = int(params.get("height", 256))

        # Clamp to safe sizes
        width  = max(128, min(width,  576))
        height = max(128, min(height, 320))
        # Must be divisible by 8
        width  = (width  // 8) * 8
        height = (height // 8) * 8

        log.info(f"[{job_id}] Generating: '{prompt}' | {width}x{height} | {num_frames}f | {num_steps} steps")

        # Progress callback (not all pipelines support it, so we fake it)
        def step_callback(step, timestep, latents):
            prog = 15 + int((step / num_steps) * 75)
            jobs[job_id]["progress"] = prog
            jobs[job_id]["step"]     = step
            log.info(f"[{job_id}] Step {step}/{num_steps}")

        import inspect
        sig = inspect.signature(pipe.__call__)

        gen_kwargs = dict(
            prompt          = prompt,
            negative_prompt = negative_prompt,
            num_frames      = num_frames,
            num_inference_steps = num_steps,
            guidance_scale  = guidance_scale,
            height          = height,
            width           = width,
        )
        # Only add callback if the pipeline supports it
        if "callback" in sig.parameters:
            gen_kwargs["callback"]          = step_callback
            gen_kwargs["callback_steps"]    = 1

        output = pipe(**gen_kwargs)

        jobs[job_id]["status"]   = "saving"
        jobs[job_id]["progress"] = 92

        # Export frames to video
        from diffusers.utils import export_to_video
        import imageio

        frames = output.frames[0]  # list of PIL images or numpy arrays

        out_path = OUTPUT_DIR / f"{job_id}.mp4"

        # Use imageio for reliable export
        import numpy as np
        from PIL import Image

        np_frames = []
        for f in frames:
            if isinstance(f, Image.Image):
                np_frames.append(np.array(f))
            else:
                np_frames.append(f)

        fps = int(params.get("fps", 8))
        writer = imageio.get_writer(str(out_path), fps=fps, codec="libx264", quality=8)
        for frame in np_frames:
            writer.append_data(frame)
        writer.close()

        jobs[job_id]["status"]    = "done"
        jobs[job_id]["progress"]  = 100
        jobs[job_id]["output"]    = str(out_path)
        jobs[job_id]["filename"]  = out_path.name
        jobs[job_id]["num_frames"]= len(np_frames)
        log.info(f"[{job_id}] ✅ Done — saved to {out_path}")

    except Exception as e:
        err = traceback.format_exc()
        log.error(f"[{job_id}] ❌ Error: {e}\n{err}")
        jobs[job_id]["status"] = "error"
        jobs[job_id]["error"]  = str(e)
        jobs[job_id]["trace"]  = err


# ── Routes ────────────────────────────────────────────────────────────────────
@app.route("/api/health", methods=["GET"])
def health():
    gpu_info = {}
    if DEVICE == "cuda":
        props = torch.cuda.get_device_properties(0)
        gpu_info = {
            "name": props.name,
            "vram_gb": round(props.total_memory / 1e9, 1),
            "vram_free_gb": round((props.total_memory - torch.cuda.memory_allocated()) / 1e9, 1),
        }
    return jsonify({
        "status": "ok",
        "device": DEVICE,
        "gpu": gpu_info,
        "model_loaded": _current_model,
        "torch_version": torch.__version__,
    })


@app.route("/api/models", methods=["GET"])
def list_models():
    vram_gb = 0
    if DEVICE == "cuda":
        vram_gb = torch.cuda.get_device_properties(0).total_memory / 1e9

    models = [
        {
            "id":          "auto",
            "name":        "Auto (recommended)",
            "description": "Automatically picks the best model for your hardware",
            "min_vram_gb": 0,
            "available":   True,
        },
        {
            "id":          "modelscope",
            "name":        "ModelScope 1.7B",
            "description": "Lightweight, runs on CPU. ~4 GB download. 3-10 min on CPU.",
            "min_vram_gb": 0,
            "available":   True,
            "size_gb":     3.7,
        },
        {
            "id":          "zeroscope",
            "name":        "ZeroScope v2 576w",
            "description": "Better quality. Needs ~6 GB VRAM. ~4 GB download.",
            "min_vram_gb": 6,
            "available":   DEVICE == "cuda" and vram_gb >= 6,
            "size_gb":     4.3,
        },
    ]
    return jsonify({"models": models, "device": DEVICE, "vram_gb": round(vram_gb, 1)})


@app.route("/api/generate", methods=["POST"])
def generate():
    data = request.json or {}
    prompt = data.get("prompt", "").strip()
    if not prompt:
        return jsonify({"error": "prompt is required"}), 400

    job_id = str(uuid.uuid4())[:8]
    jobs[job_id] = {
        "id":       job_id,
        "status":   "queued",
        "progress": 0,
        "prompt":   prompt,
        "created":  time.time(),
        "step":     0,
    }

    thread = threading.Thread(
        target=generate_video_worker,
        args=(job_id, data),
        daemon=True,
    )
    thread.start()

    log.info(f"Job {job_id} queued: '{prompt}'")
    return jsonify({"job_id": job_id, "status": "queued"})


@app.route("/api/job/<job_id>", methods=["GET"])
def get_job(job_id):
    job = jobs.get(job_id)
    if not job:
        return jsonify({"error": "job not found"}), 404
    return jsonify(job)


@app.route("/api/video/<job_id>", methods=["GET"])
def get_video(job_id):
    job = jobs.get(job_id)
    if not job or job["status"] != "done":
        return jsonify({"error": "video not ready"}), 404
    path = Path(job["output"])
    if not path.exists():
        return jsonify({"error": "file missing"}), 404
    return send_file(str(path), mimetype="video/mp4", as_attachment=False)


@app.route("/api/download/<job_id>", methods=["GET"])
def download_video(job_id):
    job = jobs.get(job_id)
    if not job or job["status"] != "done":
        return jsonify({"error": "video not ready"}), 404
    path = Path(job["output"])
    if not path.exists():
        return jsonify({"error": "file missing"}), 404
    filename = request.args.get("name", f"ai-video-{job_id}.mp4")
    return send_file(str(path), mimetype="video/mp4", as_attachment=True, download_name=filename)


@app.route("/api/jobs", methods=["GET"])
def list_jobs():
    return jsonify({"jobs": list(jobs.values())})


@app.route("/api/job/<job_id>", methods=["DELETE"])
def delete_job(job_id):
    job = jobs.pop(job_id, None)
    if job and job.get("output"):
        try:
            Path(job["output"]).unlink(missing_ok=True)
        except Exception:
            pass
    return jsonify({"deleted": job_id})


# ── Main ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    log.info("=" * 60)
    log.info("🎬  AI Video Generator API")
    log.info(f"    Device : {DEVICE}")
    log.info(f"    Outputs: {OUTPUT_DIR.resolve()}")
    log.info("    API    : http://localhost:5000")
    log.info("=" * 60)
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=True)
