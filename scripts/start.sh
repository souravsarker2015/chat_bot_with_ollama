#!/bin/bash
set -e

OLLAMA_HOST="${OLLAMA_HOST:-http://ollama:11434}"
MODEL_NAME="${MODEL_NAME:-llama3.2:1b}"

echo "⏳ Waiting for Ollama to be ready..."

until curl -s "${OLLAMA_HOST}/api/tags" > /dev/null 2>&1; do
    echo "   Ollama not ready yet, retrying in 3s..."
    sleep 3
done

echo "✅ Ollama is ready!"

# Check if model is available, pull if not
if ! curl -s "${OLLAMA_HOST}/api/tags" | python3 -c "
import sys, json
data = json.load(sys.stdin)
models = [m['name'] for m in data.get('models', [])]
sys.exit(0 if any('${MODEL_NAME}' in m for m in models) else 1)
" 2>/dev/null; then
    echo "📥 Pulling model: ${MODEL_NAME}..."
    curl -s "${OLLAMA_HOST}/api/pull" -d "{\"name\": \"${MODEL_NAME}\"}" | while read -r line; do
        status=$(echo "$line" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status',''))" 2>/dev/null || true)
        if [ -n "$status" ]; then
            echo "   $status"
        fi
    done
    echo "✅ Model ${MODEL_NAME} is ready!"
else
    echo "✅ Model ${MODEL_NAME} already available."
fi

echo "🚀 Starting chatbot on port 8000..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
