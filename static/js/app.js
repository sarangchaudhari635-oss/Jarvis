// ===== JARVIS WEB INTERFACE - MAIN JS =====

const App = {
    isListening: false,
    recognition: null,
    hasMessages: false,

    // DOM Elements
    els: {},

    init() {
        this.cacheElements();
        this.bindEvents();
        this.initSpeechRecognition();
        this.initParticles();
        this.startClock();
        this.loadStatus();
        this.commandInput.focus();
    },

    cacheElements() {
        this.els = {
            messages: document.getElementById('messages'),
            welcome: document.getElementById('welcomeState'),
            commandInput: document.getElementById('commandInput'),
            sendBtn: document.getElementById('sendBtn'),
            voiceBtn: document.getElementById('voiceBtn'),
            typingIndicator: document.getElementById('typingIndicator'),
            clock: document.getElementById('clock'),
            clearBtn: document.getElementById('clearBtn'),
            particles: document.getElementById('particles'),
            // System cards
            statusValue: document.getElementById('statusValue'),
            commandsValue: document.getElementById('commandsValue'),
            engineValue: document.getElementById('engineValue'),
            uptimeValue: document.getElementById('uptimeValue'),
        };
        this.commandInput = this.els.commandInput;
    },

    bindEvents() {
        this.els.sendBtn.addEventListener('click', () => this.sendCommand());
        this.els.voiceBtn.addEventListener('click', () => this.toggleVoice());
        this.els.clearBtn.addEventListener('click', () => this.clearChat());

        this.commandInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendCommand();
            }
        });

        this.commandInput.addEventListener('input', () => {
            this.els.sendBtn.disabled = !this.commandInput.value.trim();
        });

        // Quick command buttons
        document.querySelectorAll('.quick-cmd').forEach(btn => {
            btn.addEventListener('click', () => {
                this.commandInput.value = btn.dataset.cmd;
                this.sendCommand();
            });
        });
    },

    // ===== SPEECH RECOGNITION =====
    initSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            this.els.voiceBtn.title = 'Speech recognition not supported in this browser';
            this.els.voiceBtn.style.opacity = '0.3';
            this.els.voiceBtn.style.cursor = 'not-allowed';
            return;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-IN';

        this.recognition.onresult = (event) => {
            let transcript = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            this.commandInput.value = transcript;

            if (event.results[event.results.length - 1].isFinal) {
                this.stopVoice();
                setTimeout(() => this.sendCommand(), 300);
            }
        };

        this.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            let errorMsg = "I couldn't access my audio sensors.";
            
            if (event.error === 'not-allowed') {
                errorMsg = "Microphone access denied. Please check your browser's permissions in the address bar.";
            } else if (event.error === 'network') {
                errorMsg = "Network error during speech recognition. Please check your connection.";
            } else if (event.error === 'no-speech') {
                return; // Silently ignore no-speech
            }
            
            this.addMessage('jarvis', errorMsg, 'error');
            this.stopVoice();
        };

        this.recognition.onend = () => {
            this.stopVoice();
        };
    },

    toggleVoice() {
        if (!this.recognition) return;

        if (this.isListening) {
            this.stopVoice();
        } else {
            this.startVoice();
        }
    },

    startVoice() {
        this.isListening = true;
        this.els.voiceBtn.classList.add('listening');
        this.els.voiceBtn.innerHTML = this.icons.micOff;
        this.commandInput.placeholder = 'Listening... speak now';
        this.commandInput.classList.add('listening-active');

        try {
            this.recognition.start();
        } catch (e) {
            console.error('Failed to start recognition:', e);
            this.stopVoice();
        }
    },

    stopVoice() {
        this.isListening = false;
        this.els.voiceBtn.classList.remove('listening');
        this.els.voiceBtn.innerHTML = this.icons.mic;
        this.commandInput.placeholder = 'Type a command or click the mic...';
        this.commandInput.classList.remove('listening-active');

        try {
            this.recognition?.stop();
        } catch (e) { /* ignore */ }
    },

    // ===== COMMAND HANDLING =====
    async sendCommand() {
        const text = this.commandInput.value.trim();
        if (!text) return;

        // Show user message
        this.addMessage('user', text);
        this.commandInput.value = '';
        this.els.sendBtn.disabled = true;

        // Show typing
        this.showTyping();

        try {
            const response = await fetch('/api/command', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ command: text })
            });

            const data = await response.json();
            this.hideTyping();
            this.addMessage('jarvis', data.response, data.type, data.timestamp);

            // Speak the response using browser TTS
            this.speak(data.response);

        } catch (error) {
            this.hideTyping();
            this.addMessage('jarvis', 'Connection to backend lost. Is the server running?', 'error');
        }
    },

    // ===== MESSAGE DISPLAY =====
    addMessage(role, text, type = '', time = null) {
        // Hide welcome state
        if (!this.hasMessages) {
            this.hasMessages = true;
            this.els.welcome.style.display = 'none';
        }

        const timestamp = time || new Date().toLocaleTimeString('en-US', {
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });

        const typeBadge = (role === 'jarvis' && type) ?
            `<span class="msg-type-badge ${type}">${this.getTypeLabel(type)}</span>` : '';

        const avatarText = role === 'jarvis' ? 'J' : 'U';

        const html = `
            <div class="message ${role}">
                <div class="msg-avatar">${avatarText}</div>
                <div class="msg-content">
                    <div class="msg-bubble">${this.escapeHtml(text)}</div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="msg-time">${timestamp}</span>
                        ${typeBadge}
                    </div>
                </div>
            </div>
        `;

        this.els.messages.insertAdjacentHTML('beforeend', html);
        this.scrollToBottom();
    },

    getTypeLabel(type) {
        const labels = {
            command: '⚡ System Command',
            ai: '🧠 AI Response',
            greeting: '👋 Greeting',
            status: '📊 Status',
            error: '⚠ Error',
            farewell: '👋 Farewell',
            info: 'ℹ Info'
        };
        return labels[type] || type;
    },

    showTyping() {
        this.els.typingIndicator.classList.add('visible');
        this.scrollToBottom();
    },

    hideTyping() {
        this.els.typingIndicator.classList.remove('visible');
    },

    scrollToBottom() {
        const container = this.els.messages;
        requestAnimationFrame(() => {
            container.scrollTop = container.scrollHeight;
        });
    },

    clearChat() {
        this.els.messages.innerHTML = '';
        this.hasMessages = false;
        this.els.welcome.style.display = 'flex';
        // Re-add typing indicator
        const typingHtml = `
            <div class="typing-indicator" id="typingIndicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        `;
        this.els.messages.insertAdjacentHTML('beforeend', typingHtml);
        this.els.typingIndicator = document.getElementById('typingIndicator');
    },

    // ===== TEXT-TO-SPEECH =====
    speak(text) {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SynthesisUtterance(text); // Fixed possible missing 'Speech' prefix if any, but checking browser default
            const speechUtterance = new SpeechSynthesisUtterance(text);
            speechUtterance.rate = 1;
            speechUtterance.pitch = 0.9;
            speechUtterance.volume = 0.8;
            // Try to use a good English voice
            const voices = window.speechSynthesis.getVoices();
            const preferred = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en')) ||
                              voices.find(v => v.lang.startsWith('en'));
            if (preferred) speechUtterance.voice = preferred;
            window.speechSynthesis.speak(speechUtterance);
        }
    },

    // ===== UTILITIES =====
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    startClock() {
        const update = () => {
            const now = new Date();
            this.els.clock.textContent = now.toLocaleTimeString('en-US', {
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
        };
        update();
        setInterval(update, 1000);
    },

    async loadStatus() {
        try {
            const res = await fetch('/api/status');
            const data = await res.json();
            this.els.statusValue.textContent = data.status.toUpperCase();
            this.els.commandsValue.textContent = data.commands_available.length;
            this.els.engineValue.textContent = data.ai_enabled ? 'GPT-4o' : 'OFFLINE';
        } catch {
            this.els.statusValue.textContent = 'ERROR';
        }

        // Uptime counter
        const startTime = Date.now();
        setInterval(() => {
            const elapsed = Math.floor((Date.now() - startTime) / 1000);
            const m = Math.floor(elapsed / 60).toString().padStart(2, '0');
            const s = (elapsed % 60).toString().padStart(2, '0');
            this.els.uptimeValue.textContent = `${m}:${s}`;
        }, 1000);
    },

    initParticles() {
        const container = this.els.particles;
        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.animationDuration = (8 + Math.random() * 12) + 's';
            particle.style.animationDelay = Math.random() * 10 + 's';
            particle.style.width = (1 + Math.random() * 2) + 'px';
            particle.style.height = particle.style.width;
            container.appendChild(particle);
        }
    },

    // ===== ICONS =====
    icons: {
        mic: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`,
        micOff: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>`
    }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());

// Load voices for TTS
if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}
