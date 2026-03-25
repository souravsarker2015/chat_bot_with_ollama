// ===== State =====
const conversationHistory = [];
let isStreaming = false;

// ===== DOM =====
const messagesContainer = document.getElementById('messagesContainer');
const messagesEl = document.getElementById('messages');
const welcomeScreen = document.getElementById('welcomeScreen');
const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const newChatBtn = document.getElementById('newChatBtn');
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');
const statusIndicator = document.getElementById('statusIndicator');

// ===== Markdown Setup =====
if (typeof marked !== 'undefined') {
    marked.setOptions({
        breaks: true,
        gfm: true,
        headerIds: false,
        mangle: false,
    });
}

// ===== Textarea Auto-resize =====
messageInput.addEventListener('input', () => {
    messageInput.style.height = 'auto';
    messageInput.style.height = Math.min(messageInput.scrollHeight, 150) + 'px';
    sendBtn.classList.toggle('active', messageInput.value.trim().length > 0);
});

// ===== Form Submit =====
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = messageInput.value.trim();
    if (!text || isStreaming) return;
    sendMessage(text);
});

// ===== Enter to Send =====
messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        chatForm.dispatchEvent(new Event('submit'));
    }
});

// ===== Suggestion Cards =====
function useSuggestion(el) {
    const text = el.querySelector('span:last-child').textContent;
    messageInput.value = text;
    sendBtn.classList.add('active');
    sendMessage(text);
}

// ===== New Chat =====
newChatBtn.addEventListener('click', () => {
    conversationHistory.length = 0;
    messagesEl.innerHTML = '';
    welcomeScreen.classList.remove('hidden');
    messageInput.value = '';
    messageInput.style.height = 'auto';
    sendBtn.classList.remove('active');
    document.querySelector('.top-bar-title').textContent = 'New Conversation';
});

// ===== Mobile Sidebar =====
menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    toggleOverlay();
});

function toggleOverlay() {
    let overlay = document.querySelector('.sidebar-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        document.body.appendChild(overlay);
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            overlay.classList.remove('active');
        });
    }
    overlay.classList.toggle('active', sidebar.classList.contains('open'));
}

// ===== Core Chat Logic =====
async function sendMessage(text) {
    isStreaming = true;
    welcomeScreen.classList.add('hidden');

    // Update title from first message
    if (conversationHistory.length === 0) {
        const title = text.length > 40 ? text.substring(0, 40) + '...' : text;
        document.querySelector('.top-bar-title').textContent = title;
    }

    // Add user message
    conversationHistory.push({ role: 'user', content: text });
    appendMessage('user', text);

    // Clear input
    messageInput.value = '';
    messageInput.style.height = 'auto';
    sendBtn.classList.remove('active');

    // Add bot placeholder with typing indicator
    const botMessageEl = appendMessage('assistant', '', true);
    const bubbleEl = botMessageEl.querySelector('.bubble');

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: conversationHistory }),
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullText = '';

        // Remove typing indicator
        const typingEl = bubbleEl.querySelector('.typing-indicator');
        if (typingEl) typingEl.remove();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6).trim();
                    if (data === '[DONE]') break;

                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.token) {
                            fullText += parsed.token;
                            renderMarkdown(bubbleEl, fullText);
                            scrollToBottom();
                        }
                    } catch {
                        // Skip malformed JSON
                    }
                }
            }
        }

        conversationHistory.push({ role: 'assistant', content: fullText });

    } catch (err) {
        const typingEl = bubbleEl.querySelector('.typing-indicator');
        if (typingEl) typingEl.remove();
        bubbleEl.innerHTML = `<p style="color: var(--error);">⚠ Connection error. Make sure Ollama is running and the model is available.</p>`;
        console.error('Chat error:', err);
    }

    isStreaming = false;
    messageInput.focus();
}

// ===== Append Message to DOM =====
function appendMessage(role, content, isTyping = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    const avatar = document.createElement('div');
    avatar.className = 'avatar';

    if (role === 'user') {
        avatar.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
    } else {
        avatar.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`;
    }

    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    if (isTyping) {
        bubble.innerHTML = `
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>`;
    } else if (role === 'user') {
        bubble.textContent = content;
    } else {
        renderMarkdown(bubble, content);
    }

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(bubble);
    messagesEl.appendChild(messageDiv);
    scrollToBottom();

    return messageDiv;
}

// ===== Markdown Rendering =====
function renderMarkdown(el, text) {
    if (typeof marked !== 'undefined' && text) {
        el.innerHTML = marked.parse(text);
        // Add copy buttons to code blocks
        el.querySelectorAll('pre').forEach(pre => {
            if (!pre.querySelector('.copy-btn')) {
                const copyBtn = document.createElement('button');
                copyBtn.className = 'copy-btn';
                copyBtn.textContent = 'Copy';
                copyBtn.addEventListener('click', () => {
                    const code = pre.querySelector('code')?.textContent || pre.textContent;
                    navigator.clipboard.writeText(code).then(() => {
                        copyBtn.textContent = 'Copied!';
                        setTimeout(() => copyBtn.textContent = 'Copy', 2000);
                    });
                });
                pre.style.position = 'relative';
                pre.appendChild(copyBtn);
            }
        });
    } else {
        el.textContent = text;
    }
}

// ===== Auto Scroll =====
function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// ===== Health Check =====
async function checkHealth() {
    try {
        const res = await fetch('/api/health');
        const data = await res.json();
        const dot = statusIndicator.querySelector('.status-dot');
        const text = statusIndicator.querySelector('.status-text');

        if (data.ollama) {
            dot.classList.add('online');
            text.textContent = 'Online';
        } else {
            dot.classList.remove('online');
            text.textContent = 'Connecting...';
        }
    } catch {
        const dot = statusIndicator.querySelector('.status-dot');
        const text = statusIndicator.querySelector('.status-text');
        dot.classList.remove('online');
        text.textContent = 'Offline';
    }
}

// Check health on load and periodically
checkHealth();
setInterval(checkHealth, 15000);
