/**
 * RON AI Companion — Stark JARVIS HUD Frontend Logic
 * Handles system tickers, tab navigation, settings sync, SSE streaming,
 * and Web Speech recognition/synthesis with visualizer reactivity.
 */

// ═══════════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════════
const state = {
  messages: [],
  isStreaming: false,
  isMicActive: false,
  isSpeaking: false,
  settings: {
    backend: 'Groq',
    model: 'llama-3.3-70b-versatile',
    temperature: 0.7,
    maxHistory: 20,
    voiceOut: false,
  },
  memoriesCount: 0,
  messagesCount: 0,
};

let uptimeSeconds = 36000 + Math.floor(Math.random() * 50000); // Random startup uptime (approx 10-24 hrs)

// ═══════════════════════════════════════════════════════════════
// DOM REFERENCES
// ═══════════════════════════════════════════════════════════════
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// Navigation / Tabs
const btnTabDiagnostics = $('#btnTabDiagnostics');
const btnTabSettings = $('#btnTabSettings');
const btnToggleLog = $('#btnToggleLog');
const viewDiagnostics = $('#viewDiagnostics');
const viewSettings = $('#viewSettings');
const panelLeft = $('#panelLeft');
const panelRight = $('#panelRight');

// Tickers / Clocks
const digitalClock = $('#digitalClock');
const uptimeVal = $('#uptimeVal');

// Settings Elements
const backendSelect = $('#backendSelect');
const modelSelect = $('#modelSelect');
const groqModelGroup = $('#groqModelGroup');
const ollamaModelGroup = $('#ollamaModelGroup');
const ollamaModelInput = $('#ollamaModelInput');
const tempSlider = $('#tempSlider');
const tempValue = $('#tempValue');
const contextInput = $('#contextInput');
const voiceToggle = $('#voiceToggle');
const btnClearMemory = $('#btnClearMemory');
const btnClearChat = $('#btnClearChat');

// Stats Displays
const barMemory = $('#barMemory');
const lblMemoryAllocated = $('#lblMemoryAllocated');
const statUserMsgs = $('#statUserMsgs');
const statRonMsgs = $('#statRonMsgs');
const lblStatBackend = $('#lblStatBackend');
const lblStatModel = $('#lblStatModel');

// Core Visualizer
const visualizerRings = $('#visualizerRings');
const coreStatus = $('#coreStatus');

// Chat / Input
const chatArea = $('#chatArea');
const welcomeMessage = $('#welcomeMessage');
const chatInput = $('#chatInput');
const btnMic = $('#btnMic');
const micIcon = $('#micIcon');
const btnSend = $('#btnSend');

// ═══════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initSystemTickers();
  initTabNavigation();
  loadSettings();
  fetchStatus();
  setupEventListeners();
  chatInput.focus();
});

// ═══════════════════════════════════════════════════════════════
// TICKERS AND AMBIENT JITTER
// ═══════════════════════════════════════════════════════════════
function initSystemTickers() {
  // Clock ticker (HH:MM:SS)
  function clockTick() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    digitalClock.textContent = `${h}:${m}:${s}`;
  }
  clockTick();
  setInterval(clockTick, 1000);

  // Uptime counter (DD:HH:MM:SS)
  function uptimeTick() {
    uptimeSeconds++;
    const d = Math.floor(uptimeSeconds / (3600 * 24));
    const h = Math.floor((uptimeSeconds % (3600 * 24)) / 3600);
    const m = Math.floor((uptimeSeconds % 3600) / 60);
    const s = uptimeSeconds % 60;
    uptimeVal.textContent = `${String(d).padStart(2, '0')}:${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  uptimeTick();
  setInterval(uptimeTick, 1000);

  // Ambient Telemetry Jitter
  setInterval(() => {
    $('#telemetryLat').textContent = Math.floor(8 + Math.random() * 10);
    $('#telemetryCpu').textContent = (3 + Math.random() * 4).toFixed(1);
    
    if (Math.random() > 0.7) {
      $('#posRx').textContent = (Math.random() * 5).toFixed(3);
      $('#posRy').textContent = (Math.random() * 5).toFixed(3);
      $('#posRz').textContent = (Math.random() * 2 - 1).toFixed(3);
    }
  }, 1200);
}

// ═══════════════════════════════════════════════════════════════
// TAB & DRAWER NAVIGATION
// ═══════════════════════════════════════════════════════════════
function initTabNavigation() {
  const isMobile = () => window.innerWidth <= 1024;

  // Initialize right panel (System Log) on desktop
  if (!isMobile()) {
    panelRight.classList.add('open');
    btnToggleLog.classList.add('active');
  }

  btnTabDiagnostics.addEventListener('click', () => {
    if (isMobile()) {
      if (panelLeft.classList.contains('open') && viewDiagnostics.style.display !== 'none') {
        panelLeft.classList.remove('open');
        btnTabDiagnostics.classList.remove('active');
      } else {
        viewDiagnostics.style.display = 'block';
        viewSettings.style.display = 'none';
        panelLeft.classList.add('open');
        btnTabDiagnostics.classList.add('active');
        btnTabSettings.classList.remove('active');
      }
    } else {
      viewDiagnostics.style.display = 'block';
      viewSettings.style.display = 'none';
      btnTabDiagnostics.classList.add('active');
      btnTabSettings.classList.remove('active');
    }
  });

  btnTabSettings.addEventListener('click', () => {
    if (isMobile()) {
      if (panelLeft.classList.contains('open') && viewSettings.style.display !== 'none') {
        panelLeft.classList.remove('open');
        btnTabSettings.classList.remove('active');
      } else {
        viewDiagnostics.style.display = 'none';
        viewSettings.style.display = 'block';
        panelLeft.classList.add('open');
        btnTabSettings.classList.add('active');
        btnTabDiagnostics.classList.remove('active');
      }
    } else {
      viewDiagnostics.style.display = 'none';
      viewSettings.style.display = 'block';
      btnTabSettings.classList.add('active');
      btnTabDiagnostics.classList.remove('active');
    }
  });

  btnToggleLog.addEventListener('click', () => {
    if (isMobile()) {
      panelRight.classList.toggle('open');
      btnToggleLog.classList.toggle('active');
    } else {
      if (panelRight.style.opacity === '0') {
        panelRight.style.opacity = '1';
        panelRight.style.pointerEvents = 'auto';
        btnToggleLog.classList.add('active');
      } else {
        panelRight.style.opacity = '0';
        panelRight.style.pointerEvents = 'none';
        btnToggleLog.classList.remove('active');
      }
    }
  });
}

// ═══════════════════════════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════════════════════════
function loadSettings() {
  const saved = localStorage.getItem('ron_settings');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      Object.assign(state.settings, parsed);
    } catch (e) { /* ignore */ }
  }
  applySettingsToUI();
}

function saveSettings() {
  localStorage.setItem('ron_settings', JSON.stringify(state.settings));
  syncSettingsToServer();
  updateUIStats();
}

function applySettingsToUI() {
  backendSelect.value = state.settings.backend;
  toggleModelInputs();

  if (state.settings.backend === 'Groq') {
    modelSelect.value = state.settings.model;
  } else {
    ollamaModelInput.value = state.settings.model;
  }

  tempSlider.value = state.settings.temperature;
  tempValue.textContent = state.settings.temperature;
  contextInput.value = state.settings.maxHistory;
  voiceToggle.checked = state.settings.voiceOut;
  updateUIStats();
}

function toggleModelInputs() {
  if (state.settings.backend === 'Groq') {
    groqModelGroup.style.display = 'block';
    ollamaModelGroup.style.display = 'none';
  } else {
    groqModelGroup.style.display = 'none';
    ollamaModelGroup.style.display = 'block';
  }
}

async function syncSettingsToServer() {
  try {
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        backend: state.settings.backend,
        model: state.settings.model,
        temperature: state.settings.temperature,
        max_history: state.settings.maxHistory,
        voice_out: state.settings.voiceOut,
      }),
    });
  } catch (e) {
    console.warn('Failed to sync settings with server:', e);
  }
}

async function fetchStatus() {
  try {
    const res = await fetch('/api/status');
    const data = await res.json();
    state.memoriesCount = data.memories_count;
    state.messagesCount = data.messages_count;
    
    // Merge server settings if local was clean
    if (!localStorage.getItem('ron_settings') && data.settings) {
      state.settings.backend = data.settings.backend;
      state.settings.model = data.settings.model;
      state.settings.temperature = data.settings.temperature;
      state.settings.maxHistory = data.settings.max_history;
      state.settings.voiceOut = data.settings.voice_out;
      applySettingsToUI();
    }
    
    updateUIStats();
  } catch (e) {
    console.warn('Failed to fetch initial server status:', e);
  }
}

function updateUIStats() {
  // Memory allocation logic
  const memoryPercent = Math.min(state.memoriesCount * 5, 100); // 5% per memory block, capped at 100
  barMemory.style.width = `${memoryPercent}%`;
  lblMemoryAllocated.textContent = `${state.memoriesCount} MEMORY PACKETS`;

  // Message counters
  const userCount = Math.ceil(state.messagesCount / 2);
  const ronCount = Math.floor(state.messagesCount / 2);
  statUserMsgs.textContent = userCount;
  statRonMsgs.textContent = ronCount;

  // Backend indicators
  lblStatBackend.textContent = state.settings.backend.toUpperCase();
  const shortModel = state.settings.model.length > 20 ? state.settings.model.substring(0, 18) + '…' : state.settings.model;
  lblStatModel.textContent = shortModel.toUpperCase();
}

// ═══════════════════════════════════════════════════════════════
// CHAT LOG GENERATION
// ═══════════════════════════════════════════════════════════════
function addMessageToUI(role, content, saved = false) {
  // Hide welcome message if present
  if (welcomeMessage) {
    welcomeMessage.style.display = 'none';
  }

  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  
  const msgWrapper = document.createElement('div');
  msgWrapper.className = `log-message ${role}`;
  
  const headerSpan = document.createElement('span');
  headerSpan.className = 'log-time';
  headerSpan.textContent = `[${timeStr}] ${role.toUpperCase()}:`;
  msgWrapper.appendChild(headerSpan);

  const textNode = document.createElement('span');
  textNode.className = 'message-body';
  textNode.innerHTML = role === 'assistant' ? renderMarkdown(content) : escapeHtml(content);
  msgWrapper.appendChild(textNode);

  if (saved) {
    const badge = document.createElement('div');
    badge.className = 'log-badge';
    badge.textContent = 'Saved to Memory';
    msgWrapper.appendChild(badge);
  }

  chatArea.appendChild(msgWrapper);
  scrollToBottom();
  
  return textNode;
}

function showTypingIndicator() {
  const typingDiv = document.createElement('div');
  typingDiv.className = 'log-message assistant';
  typingDiv.id = 'typingIndicator';
  
  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  typingDiv.innerHTML = `<span class="log-time">[${timeStr}] RON:</span><div class="typing-dot-indicator"><span></span><span></span><span></span></div>`;
  
  chatArea.appendChild(typingDiv);
  scrollToBottom();
}

function removeTypingIndicator() {
  const typing = document.getElementById('typingIndicator');
  if (typing) typing.remove();
}

function scrollToBottom() {
  requestAnimationFrame(() => {
    chatArea.scrollTop = chatArea.scrollHeight;
  });
}

// ═══════════════════════════════════════════════════════════════
// LIGHTWEIGHT MARKDOWN PARSER
// ═══════════════════════════════════════════════════════════════
function renderMarkdown(text) {
  if (!text) return '';
  let html = escapeHtml(text);

  // Fenced Code Blocks (``` ... ```)
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre style="background: rgba(0,0,0,0.4); padding: 8px; border: 1px solid var(--glass-border); margin: 6px 0; overflow-x: auto; font-family: var(--font-mono); font-size: 0.75rem;"><code class="lang-${lang}">${code.trim()}</code></pre>`;
  });

  // Inline Code ( `code` )
  html = html.replace(/`([^`]+)`/g, '<code style="background: rgba(0,240,255,0.1); color: var(--neon-cyan); padding: 2px 4px; font-family: var(--font-mono); font-size: 0.8rem;">$1</code>');

  // Bold (**bold**)
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Italic (*italic*)
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // Links ([label](url))
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color: var(--neon-cyan); text-decoration: underline;">$1</a>');

  // Unordered lists (- point)
  html = html.replace(/^- (.+)$/gm, '• $1');

  // Newlines to break spaces
  html = html.replace(/\n/g, '<br>');

  return html;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ═══════════════════════════════════════════════════════════════
// CHAT LOG STREAMER (FastAPI SSE Integration)
// ═══════════════════════════════════════════════════════════════
async function sendMessage(text) {
  if (!text.trim() || state.isStreaming) return;

  // Interrupt active speaking
  stopSpeaking();

  state.isStreaming = true;
  btnSend.disabled = true;
  chatInput.value = '';

  // Set Core to Processing
  coreStatus.textContent = 'PROCESSING...';
  visualizerRings.classList.add('processing');

  // Append user message
  addMessageToUI('user', text);
  state.messages.push({ role: 'user', content: text });
  state.messagesCount++;
  updateUIStats();

  showTypingIndicator();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text }),
    });

    if (!response.ok) {
      throw new Error(`HTTP Error Status: ${response.status}`);
    }

    removeTypingIndicator();

    // Create target element for stream output
    const streamTarget = addMessageToUI('assistant', '');
    let fullResponse = '';
    let wasSaved = false;

    // Stream SSE reader
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let currentEvent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('event:')) {
          currentEvent = trimmed.slice(6).trim();
        } else if (trimmed.startsWith('data:')) {
          const dataStr = trimmed.slice(5).trim();
          if (!dataStr) continue;

          try {
            const data = JSON.parse(dataStr);
            if (currentEvent === 'token' && data.token !== undefined) {
              fullResponse += data.token;
              streamTarget.innerHTML = renderMarkdown(fullResponse);
              scrollToBottom();
            } else if (currentEvent === 'meta') {
              if (data.saved) wasSaved = true;
            } else if (currentEvent === 'done') {
              state.memoriesCount = data.memories_count;
              state.messagesCount = data.messages_count;
            } else if (currentEvent === 'error') {
              throw new Error(data.error);
            }
          } catch (e) {
            console.warn('Malformed data packet:', e);
          }
        }
      }
    }

    // Process remainder of buffer
    if (buffer.trim()) {
      if (buffer.trim().startsWith('data:')) {
        try {
          const data = JSON.parse(buffer.trim().slice(5).trim());
          if (data.memories_count !== undefined) state.memoriesCount = data.memories_count;
          if (data.messages_count !== undefined) state.messagesCount = data.messages_count;
        } catch (e) { /* skip */ }
      }
    }

    // Update message state
    state.messages.push({ role: 'assistant', content: fullResponse });
    updateUIStats();

    // Render memory badge if saved
    if (wasSaved) {
      const lastMsg = chatArea.lastElementChild;
      if (lastMsg && lastMsg.classList.contains('assistant')) {
        const badge = document.createElement('div');
        badge.className = 'log-badge';
        badge.textContent = 'Saved to Memory';
        lastMsg.appendChild(badge);
      }
    }

    // Restore Core status and trigger TTS
    visualizerRings.classList.remove('processing');
    
    if (state.settings.voiceOut && fullResponse) {
      speak(fullResponse);
    } else {
      coreStatus.textContent = 'ONLINE';
    }

  } catch (error) {
    removeTypingIndicator();
    visualizerRings.classList.remove('processing');
    coreStatus.textContent = 'ONLINE';
    addMessageToUI('assistant', `⚠️ Transmission link failure: ${error.message}. Ensure backend server is running.`);
    console.error('SSE connection error:', error);
  } finally {
    state.isStreaming = false;
    btnSend.disabled = false;
    chatInput.focus();
  }
}

// ═══════════════════════════════════════════════════════════════
// MICROPHONE SPEECH RECOGNITION (Web Speech API)
// ═══════════════════════════════════════════════════════════════
let recognition = null;

function initSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;

  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const text = event.results[0][0].transcript;
    chatInput.value = text;
    sendMessage(text);
  };

  recognition.onerror = (event) => {
    console.warn('Speech recognition interface error:', event.error);
    setMicInactive();
  };

  recognition.onend = () => {
    setMicInactive();
  };

  return recognition;
}

function toggleMic() {
  if (!recognition) {
    recognition = initSpeechRecognition();
    if (!recognition) {
      alert('Speech recognition API is not supported on this browser architecture.');
      return;
    }
  }

  if (state.isMicActive) {
    recognition.stop();
  } else {
    // Stop speaking if speaking
    stopSpeaking();
    
    recognition.start();
    setMicActive();
  }
}

function setMicActive() {
  state.isMicActive = true;
  btnMic.classList.add('active');
  micIcon.textContent = 'settings_voice';
  
  // Set core state
  coreStatus.textContent = 'LISTENING...';
  visualizerRings.classList.add('listening');
}

function setMicInactive() {
  state.isMicActive = false;
  btnMic.classList.remove('active');
  micIcon.textContent = 'mic';
  
  visualizerRings.classList.remove('listening');
  if (coreStatus.textContent === 'LISTENING...') {
    coreStatus.textContent = 'ONLINE';
  }
}

// ═══════════════════════════════════════════════════════════════
// SPEECH SYNTHESIS (Voice Output)
// ═══════════════════════════════════════════════════════════════
function speak(text) {
  if (!window.speechSynthesis) return;

  stopSpeaking(); // clear ongoing

  // Clean Markdown/HTML out of speech feed
  const cleanedText = cleanTextForSpeech(text);
  if (!cleanedText) return;

  const utterance = new SpeechSynthesisUtterance(cleanedText);
  utterance.rate = 1.1;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  // Search local browser engines for clear English voice
  const voices = window.speechSynthesis.getVoices();
  const prefer = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en'))
    || voices.find(v => v.lang.startsWith('en') && v.name.includes('Natural'))
    || voices.find(v => v.lang.startsWith('en'));
  if (prefer) utterance.voice = prefer;

  utterance.onstart = () => {
    state.isSpeaking = true;
    coreStatus.textContent = 'SPEAKING...';
    visualizerRings.classList.add('speaking');
  };

  utterance.onend = () => {
    state.isSpeaking = false;
    coreStatus.textContent = 'ONLINE';
    visualizerRings.classList.remove('speaking');
  };

  utterance.onerror = (e) => {
    console.warn('TTS output failure:', e);
    state.isSpeaking = false;
    coreStatus.textContent = 'ONLINE';
    visualizerRings.classList.remove('speaking');
  };

  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  state.isSpeaking = false;
  visualizerRings.classList.remove('speaking');
  if (coreStatus.textContent === 'SPEAKING...') {
    coreStatus.textContent = 'ONLINE';
  }
}

function cleanTextForSpeech(text) {
  if (!text) return '';
  let clean = text;
  
  // Cut out multi-line preformatted code blocks
  clean = clean.replace(/```[\s\S]*?```/g, '[source code block]');
  // Cut inline code
  clean = clean.replace(/`([^`]+)`/g, '$1');
  // Strip bold/italic tokens
  clean = clean.replace(/\*\*([^*]+)\*\*/g, '$1');
  clean = clean.replace(/\*([^*]+)\*/g, '$1');
  // Strip hyperlink text structure
  clean = clean.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
  // Clean HTML
  clean = clean.replace(/<[^>]*>/g, '');
  
  return clean;
}

// Pre-fetch voices
if (window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = () => {};
}

// ═══════════════════════════════════════════════════════════════
// GENERAL DOM EVENT LISTENERS
// ═══════════════════════════════════════════════════════════════
function setupEventListeners() {
  // Transmit on click
  btnSend.addEventListener('click', () => {
    sendMessage(chatInput.value);
  });

  // Transmit on Enter
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(chatInput.value);
    }
  });

  // Toggle Microphone Link
  btnMic.addEventListener('click', toggleMic);

  // Suggestion Cards click listeners
  $$('.suggestion-hud-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const msg = chip.dataset.msg;
      if (msg) sendMessage(msg);
    });
  });

  // Settings Change Hooks
  backendSelect.addEventListener('change', () => {
    state.settings.backend = backendSelect.value;
    if (backendSelect.value === 'Groq') {
      state.settings.model = modelSelect.value;
    } else {
      state.settings.model = ollamaModelInput.value;
    }
    toggleModelInputs();
    saveSettings();
  });

  modelSelect.addEventListener('change', () => {
    state.settings.model = modelSelect.value;
    saveSettings();
  });

  ollamaModelInput.addEventListener('change', () => {
    state.settings.model = ollamaModelInput.value;
    saveSettings();
  });

  tempSlider.addEventListener('input', () => {
    const val = parseFloat(tempSlider.value);
    state.settings.temperature = val;
    tempValue.textContent = val.toFixed(1);
  });
  tempSlider.addEventListener('change', () => {
    saveSettings();
  });

  contextInput.addEventListener('change', () => {
    state.settings.maxHistory = parseInt(contextInput.value) || 20;
    saveSettings();
  });

  voiceToggle.addEventListener('change', () => {
    state.settings.voiceOut = voiceToggle.checked;
    saveSettings();
    if (!voiceToggle.checked) {
      stopSpeaking();
    }
  });

  // Purge/Flush Commands
  btnClearMemory.addEventListener('click', async () => {
    if (!confirm('Execute memory matrix wipe? RON will forget all personal metrics about you.')) return;
    try {
      await fetch('/api/memories', { method: 'DELETE' });
      state.memoriesCount = 0;
      updateUIStats();
    } catch (e) {
      console.error('Failed to wipe memories:', e);
    }
  });

  btnClearChat.addEventListener('click', async () => {
    if (!confirm('Execute message history flush?')) return;
    try {
      await fetch('/api/messages', { method: 'DELETE' });
      state.messages = [];
      state.messagesCount = 0;
      
      // Wipe chat output viewport and rebuild suggestion logs
      chatArea.innerHTML = '';
      const initialLog = document.createElement('div');
      initialLog.className = 'log-message assistant';
      initialLog.innerHTML = `
        <span class="log-time">[SYSTEM INITIALIZATION]</span>
        Welcome back, Poojit. Core diagnostics online. Voice biometrics established. Awaiting input directive.
        <div style="margin-top: 14px; display: flex; flex-direction: column; gap: 8px;">
          <button class="suggestion-hud-chip" data-msg="What's something fun I can build this weekend?">🚀 weekend project ideas</button>
          <button class="suggestion-hud-chip" data-msg="How are you feeling today, Ron?">💭 how are you?</button>
          <button class="suggestion-hud-chip" data-msg="I'm feeling a bit stressed about exams">😤 i'm stressed</button>
          <button class="suggestion-hud-chip" data-msg="Tell me a cool coding fact">💡 coding fact</button>
        </div>
      `;
      chatArea.appendChild(initialLog);
      
      // Bind suggestion chips click
      initialLog.querySelectorAll('.suggestion-hud-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          sendMessage(chip.dataset.msg);
        });
      });
      
      updateUIStats();
    } catch (e) {
      console.error('Failed to flush log history:', e);
    }
  });

  // Reactive visualizer tilt animation on mouse movement
  document.addEventListener('mousemove', (e) => {
    const core = document.getElementById('centerCore');
    if (!core) return;
    const rect = core.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = (e.clientX - cx) / 50;
    const dy = (e.clientY - cy) / 50;
    core.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  });
}
