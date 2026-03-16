# 🎬 AI Video Generator

Generate short videos from text prompts using **free, open-source AI models** that run entirely on your own machine.
No API keys. No cloud. No monthly fees.

---

## What it uses

| Part | Technology |
|---|---|
| AI Model | ModelScope 1.7B (CPU-friendly) · ZeroScope v2 (GPU) |
| AI Framework | HuggingFace Diffusers + PyTorch |
| Backend | Python + Flask |
| Frontend | Vite + React + Tailwind CSS |
| Video Export | imageio + ffmpeg |

---

## Hardware Requirements

| Setup | Minimum | Recommended |
|---|---|---|
| RAM | 12 GB | 16 GB+ |
| GPU VRAM | None (CPU works) | 6 GB+ NVIDIA |
| Storage | 10 GB free | 15 GB free |
| Generation speed | CPU: 5–20 min/video | GPU: 30–90 sec/video |

> **Note on the "24 GB" problem**: You may have tried models like CogVideo or ModelScope XL.
> This project uses **ModelScope 1.7B** (~3.7 GB) with full CPU offloading so it works on most laptops.

---

## Method 1 — Run Locally (No Docker) ✅ Easiest

### Step 1 — Install Python

1. Go to **https://python.org/downloads**
2. Download **Python 3.11** (recommended)
3. During install on Windows: ✅ check **"Add Python to PATH"**
4. Verify: open a terminal and type:
   ```
   python --version
   ```
   You should see `Python 3.11.x`

### Step 2 — Install Node.js

1. Go to **https://nodejs.org**
2. Download the **LTS** version (20.x)
3. Install with all defaults
4. Verify:
   ```
   node --version
   npm --version
   ```

### Step 3 — Install ffmpeg

ffmpeg is needed to encode the output video.

**Windows:**
```
winget install ffmpeg
```
Or download from https://ffmpeg.org/download.html and add to PATH.

**Mac:**
```
brew install ffmpeg
```

**Ubuntu/Debian:**
```
sudo apt install ffmpeg
```

### Step 4 — Set up the Python backend

Open a terminal, navigate to this project folder, then:

```bash
# Go into the backend folder
cd backend

# Create a virtual environment (keeps packages isolated)
python -m venv venv

# Activate it:
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Your terminal should now show (venv) at the start

# Install all Python packages
pip install -r requirements.txt
```

> ⏳ This takes 5–15 minutes the first time (downloading PyTorch etc.)

### Step 5 — Start the Python backend

With the virtual environment still active:

```bash
# Still inside the backend/ folder
python app.py
```

You should see:
```
============================================================
🎬  AI Video Generator API
    Device : cpu   (or "cuda" if you have an NVIDIA GPU)
    Outputs: .../backend/outputs
    API    : http://localhost:5000
============================================================
```

> ✅ Leave this terminal open. The backend must stay running.

### Step 6 — Set up and start the frontend

Open a **new terminal** (keep the backend one open):

```bash
# Go into the frontend folder
cd frontend

# Install JavaScript packages
npm install

# Start the dev server
npm run dev
```

You should see:
```
  VITE v5.x   ready in 500ms
  ➜  Local:   http://localhost:5173/
```

### Step 7 — Open the app

Open your browser and go to: **http://localhost:5173**

---

## Method 2 — Docker (Clean, Reproducible) 🐳

Docker handles all dependencies automatically.

### Step 1 — Install Docker Desktop

Download from **https://docker.com/products/docker-desktop**

- Windows/Mac: Install Docker Desktop (includes everything)
- Linux: Follow https://docs.docker.com/engine/install/

### Step 2 — GPU support (optional, NVIDIA only)

If you have an NVIDIA GPU and want fast generation:

**Windows:** Install NVIDIA Container Toolkit via Docker Desktop settings.

**Linux:**
```bash
# Install NVIDIA Container Toolkit
distribution=$(. /etc/os-release; echo $ID$VERSION_ID)
curl -s -L https://nvidia.github.io/nvidia-docker/gpgkey | sudo apt-key add -
curl -s -L https://nvidia.github.io/nvidia-docker/$distribution/nvidia-docker.list \
  | sudo tee /etc/apt/sources.list.d/nvidia-docker.list
sudo apt-get update && sudo apt-get install -y nvidia-container-toolkit
sudo systemctl restart docker
```

**No GPU?** Open `docker-compose.yml` and delete the entire `deploy:` block (lines 22–29).

### Step 3 — Start everything

```bash
# From the root of this project (where docker-compose.yml is)
docker compose up --build
```

First run downloads the Docker images (~3 GB). Subsequent starts are fast.

### Step 4 — Open the app

- Frontend: **http://localhost:5173**
- Backend API: **http://localhost:5000**

### Useful Docker commands

```bash
# Stop everything
docker compose down

# View logs
docker compose logs -f backend

# Rebuild after code changes
docker compose up --build

# Remove everything including model cache (frees disk space)
docker compose down -v
```

---

## Quick Start Scripts

If you already have Python + Node installed, just run:

**Mac/Linux:**
```bash
chmod +x start-unix.sh
./start-unix.sh
```

**Windows:**
```
Double-click start-windows.bat
```

---

## Using the App

### Generate a video

1. Type a prompt describing your video
   - Good: *"A golden retriever running on a sunny beach, slow motion"*
   - Good: *"Timelapse of clouds moving over mountains at sunset"*
   - Good: *"Campfire burning at night in a forest, sparks flying"*

2. Choose a model:
   - **Auto** — picks the best model for your hardware
   - **ModelScope 1.7B** — works on CPU, ~4 GB download
   - **ZeroScope 576w** — better quality, needs NVIDIA GPU with 6+ GB VRAM

3. Click **Generate Video**

4. Wait for generation (a progress bar shows the steps)
   - First time: model downloads ~4 GB → takes 5–10 extra minutes
   - After that: model is cached on disk

5. When done, a video player appears. Click **⬇ Download** to save.

### Settings (Advanced)

| Setting | What it does | Recommended |
|---|---|---|
| Frames | Number of video frames | 16 (start here) |
| Steps | Denoising steps | 20–25 |
| Guidance | How strictly to follow prompt | 7.5 |
| FPS | Playback speed | 8 |
| Width/Height | Video resolution | 256×256 (CPU) · 512×320 (GPU) |

---

## Troubleshooting

### "Backend offline" in the browser
The Python server isn't running. Go to your backend terminal and run `python app.py`.

### "pip: command not found"
Use `pip3` instead of `pip`, or make sure your virtual environment is activated.

### Generation fails with "out of memory"
- Reduce **Frames** to 8–12
- Reduce **Width/Height** to 128×128 or 256×256
- Reduce **Steps** to 15
- Make sure no other heavy apps are running

### ffmpeg not found error
Install ffmpeg and make sure it's in your PATH (see Step 3 above).

### Very slow on CPU (expected)
CPU generation takes 5–20 minutes per video. This is normal.
Tips to make it faster:
- Use fewer frames (8–12)
- Use smaller resolution (128×128)
- Use fewer steps (15–20)

### Model download keeps failing
The model downloads from HuggingFace Hub. Make sure you have:
- Stable internet connection
- ~5 GB free disk space
- No VPN blocking huggingface.co

### Windows: "python is not recognized"
Re-install Python and check "Add Python to PATH" during install.

### Mac: "xcrun: error" or similar
Run `xcode-select --install` in terminal.

---

## Project Structure

```
ai-video-gen/
├── backend/
│   ├── app.py              ← Flask API (main backend)
│   ├── requirements.txt    ← Python packages
│   ├── Dockerfile          ← Docker config for backend
│   └── outputs/            ← Generated videos saved here
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                    ← Main app
│   │   ├── components/
│   │   │   ├── GenerateForm.jsx       ← Prompt form + settings
│   │   │   ├── JobList.jsx            ← Progress + video player
│   │   │   └── HardwareBadge.jsx      ← GPU/CPU status display
│   │   └── hooks/
│   │       └── useApi.js              ← API client functions
│   ├── Dockerfile          ← Docker config for frontend
│   └── nginx.conf          ← Nginx config (Docker only)
│
├── docker-compose.yml      ← Runs both services with Docker
├── start-unix.sh           ← Quick start for Mac/Linux
└── start-windows.bat       ← Quick start for Windows
```

---

## Upgrading / Adding More Models

To add more models, edit `backend/app.py` in the `load_pipeline()` function.
Some other small models worth trying:

```python
# AnimateDiff (good for animations, needs ~8GB VRAM)
"guoyww/animatediff-motion-adapter-v1-5-2"

# Stable Video Diffusion (image-to-video, needs GPU)
"stabilityai/stable-video-diffusion-img2vid"
```

---

## License

All AI models used are free for non-commercial use under their respective licenses:
- ModelScope: Apache 2.0
- ZeroScope: CreativeML Open RAIL-M
