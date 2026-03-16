# ── Base image ────────────────────────────────────────────────────────────────
# Use CUDA-enabled PyTorch image if you have an NVIDIA GPU
# If you have NO GPU, change the FROM line to:
#   FROM python:3.11-slim
FROM pytorch/pytorch:2.3.0-cuda12.1-cudnn8-runtime

# ── System deps ───────────────────────────────────────────────────────────────
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libgl1 \
    libglib2.0-0 \
    git \
    && rm -rf /var/lib/apt/lists/*

# ── Python deps ───────────────────────────────────────────────────────────────
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ── App ───────────────────────────────────────────────────────────────────────
COPY app.py .
RUN mkdir -p outputs

EXPOSE 5000

ENV PYTHONUNBUFFERED=1

CMD ["python", "app.py"]
