# 🤖 Ollama Chatbot

A fully dockerized AI chatbot built with **Python (FastAPI)** and **Ollama**, featuring a premium dark-themed web UI with real-time streaming responses.

![Python](https://img.shields.io/badge/Python-3.12-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green)
![Docker](https://img.shields.io/badge/Docker-Compose-blue)
![Ollama](https://img.shields.io/badge/Ollama-LLM-purple)

## ✨ Features

- 🐳 **Fully Dockerized** — one command to start everything
- 🔥 **Real-time Streaming** — SSE-based token-by-token response streaming
- 🎨 **Premium Dark UI** — glassmorphism effects, smooth animations, responsive design
- 📝 **Markdown Rendering** — code blocks with copy buttons, lists, bold/italic
- 🔄 **Auto Model Pull** — automatically downloads the model on first run
- 💬 **Suggestion Cards** — quick-start prompts for new conversations
- 📱 **Responsive** — works on desktop and mobile
- 🏥 **Health Checks** — Docker healthcheck + UI status indicator

## 🏗️ Architecture

```
Docker Compose
├── ollama       → Runs the LLM (default: llama3.2:1b)
└── chatbot      → FastAPI backend + Web UI (port 8000)
```

## 🚀 Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) & [Docker Compose](https://docs.docker.com/compose/install/)

### Run

```bash
docker compose up --build
```

Open **http://localhost:8000** in your browser.

> **Note:** First run downloads the model (~1.3GB). Subsequent runs start instantly.

### Stop

```bash
docker compose down
```

## ⚙️ Configuration

### Change the Model

Edit `.env`:

```env
MODEL_NAME=llama3.2:1b
```

Popular alternatives:
| Model | Size | Description |
|-------|------|-------------|
| `llama3.2:1b` | ~1.3GB | Fast, lightweight (default) |
| `llama3.2:3b` | ~2GB | Better quality, still fast |
| `llama3` | ~4.7GB | High quality, needs more RAM |
| `mistral` | ~4.1GB | Great general purpose |
| `gemma2:2b` | ~1.6GB | Google's compact model |

### Enable GPU (NVIDIA)

Uncomment the GPU section in `docker-compose.yml`:

```yaml
deploy:
  resources:
    reservations:
      devices:
        - driver: nvidia
          count: all
          capabilities: [gpu]
```

Requires [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html).

## 📁 Project Structure

```
chat_bot_with_ollama/
├── docker-compose.yml      # Container orchestration
├── Dockerfile              # Python app image
├── requirements.txt        # Python dependencies
├── .env                    # Environment variables
├── .dockerignore           # Build context exclusions
├── app/
│   ├── main.py             # FastAPI backend
│   ├── templates/
│   │   └── index.html      # Chat UI template
│   └── static/
│       ├── style.css        # Dark theme styles
│       └── script.js        # Chat logic & streaming
└── scripts/
    └── start.sh            # Startup script (wait + pull + serve)
```

## 🛠️ Tech Stack

- **Backend:** Python 3.12, FastAPI, Uvicorn
- **LLM:** Ollama (local inference)
- **Frontend:** Vanilla HTML/CSS/JS, Marked.js (markdown)
- **Infrastructure:** Docker, Docker Compose

## 📄 License

MIT
