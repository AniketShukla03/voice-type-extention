(() => {
  if (window.__voiceTypeLoaded) return;
  window.__voiceTypeLoaded = true;

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let listening = false;
  let targetEl = null;
  let lastFinalLength = 0;
  let interimEl = null;
  let bannerEl = null;

  function getLang() {
    return (navigator.language || "en-US");
  }

  function status(state, text) {
    try {
      chrome.runtime.sendMessage({ type: "VOICE_TYPE_STATUS", state });
    } catch (e) {}
    showBanner(state, text);
  }

  function showBanner(state, text) {
    if (!bannerEl) {
      bannerEl = document.createElement("div");
      bannerEl.setAttribute("data-voice-type", "banner");
      Object.assign(bannerEl.style, {
        position: "fixed",
        bottom: "20px",
        right: "20px",
        zIndex: "2147483647",
        background: "rgba(17, 24, 39, 0.95)",
        color: "#fff",
        padding: "10px 14px",
        borderRadius: "10px",
        font: "13px/1.4 -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        pointerEvents: "none",
        transition: "opacity 0.2s ease",
      });
      const dot = document.createElement("span");
      dot.setAttribute("data-voice-type", "dot");
      Object.assign(dot.style, {
        width: "10px",
        height: "10px",
        borderRadius: "50%",
        background: "#9ca3af",
        display: "inline-block",
      });
      const label = document.createElement("span");
      label.setAttribute("data-voice-type", "label");
      bannerEl.appendChild(dot);
      bannerEl.appendChild(label);
      document.documentElement.appendChild(bannerEl);
    }
    const dot = bannerEl.querySelector('[data-voice-type="dot"]');
    const label = bannerEl.querySelector('[data-voice-type="label"]');
    label.textContent = text || state;
    if (state === "listening") {
      dot.style.background = "#ef4444";
      dot.style.boxShadow = "0 0 0 0 rgba(239,68,68,0.6)";
      dot.style.animation = "voiceTypePulse 1.2s infinite";
      ensurePulseStyle();
    } else if (state === "error") {
      dot.style.background = "#f59e0b";
      dot.style.animation = "none";
    } else {
      dot.style.background = "#9ca3af";
      dot.style.animation = "none";
    }
    bannerEl.style.opacity = "1";
    if (state === "stopped" || state === "error") {
      clearTimeout(bannerEl._t);
      bannerEl._t = setTimeout(() => {
        if (bannerEl) bannerEl.style.opacity = "0";
      }, 1800);
    }
  }

  function ensurePulseStyle() {
    if (document.getElementById("voice-type-style")) return;
    const s = document.createElement("style");
    s.id = "voice-type-style";
    s.textContent = `@keyframes voiceTypePulse {
      0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.6); }
      70% { box-shadow: 0 0 0 10px rgba(239,68,68,0); }
      100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); }
    }`;
    document.documentElement.appendChild(s);
  }

  function isEditable(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    const tag = (el.tagName || "").toLowerCase();
    if (tag === "textarea") return true;
    if (tag === "input") {
      const t = (el.type || "text").toLowerCase();
      return ["text", "search", "url", "email", "tel", "password", "number", ""].includes(t);
    }
    return false;
  }

  function findEditable() {
    const a = document.activeElement;
    if (isEditable(a)) return a;
    return null;
  }

  function insertText(el, text) {
    if (!el || !text) return;
    if (el.isContentEditable) {
      el.focus();
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const node = document.createTextNode(text);
        range.insertNode(node);
        range.setStartAfter(node);
        range.setEndAfter(node);
        sel.removeAllRanges();
        sel.addRange(range);
      } else {
        el.appendChild(document.createTextNode(text));
      }
      el.dispatchEvent(new InputEvent("input", { bubbles: true, data: text, inputType: "insertText" }));
    } else {
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const before = el.value.slice(0, start);
      const after = el.value.slice(end);
      const setter = Object.getOwnPropertyDescriptor(
        el.tagName.toLowerCase() === "textarea" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
        "value"
      ).set;
      setter.call(el, before + text + after);
      const pos = start + text.length;
      el.selectionStart = el.selectionEnd = pos;
      el.dispatchEvent(new InputEvent("input", { bubbles: true, data: text, inputType: "insertText" }));
    }
  }

  function start() {
    if (!SR) {
      status("error", "Speech recognition not supported in this browser");
      return;
    }
    targetEl = findEditable();
    if (!targetEl) {
      status("error", "Click an input field first, then press the shortcut");
      return;
    }
    recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = getLang();
    lastFinalLength = 0;

    recognition.onstart = () => {
      listening = true;
      status("listening", "Listening… speak now");
    };
    recognition.onerror = (e) => {
      const msg = e.error === "not-allowed"
        ? "Microphone permission denied"
        : e.error === "no-speech"
        ? "No speech detected"
        : `Error: ${e.error}`;
      status("error", msg);
    };
    recognition.onend = () => {
      listening = false;
      status("stopped", "Stopped");
    };
    recognition.onresult = (event) => {
      let finalChunk = "";
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) finalChunk += r[0].transcript;
        else interim += r[0].transcript;
      }
      if (finalChunk) {
        let toInsert = finalChunk;
        if (targetEl) {
          const isEmpty = targetEl.isContentEditable
            ? !targetEl.textContent.trim()
            : !targetEl.value;
          if (!isEmpty && !/^\s/.test(toInsert)) toInsert = " " + toInsert;
          insertText(targetEl, toInsert);
        }
      }
      if (interim) {
        status("listening", `Listening… "${interim.trim()}"`);
      }
    };

    try {
      recognition.start();
    } catch (e) {
      status("error", "Could not start mic");
    }
  }

  function stop() {
    if (recognition && listening) {
      try { recognition.stop(); } catch (e) {}
    }
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === "VOICE_TYPE_TOGGLE") {
      if (listening) stop();
      else start();
      sendResponse({ ok: true, listening });
    } else if (msg && msg.type === "VOICE_TYPE_START") {
      if (!listening) start();
      sendResponse({ ok: true });
    } else if (msg && msg.type === "VOICE_TYPE_STOP") {
      if (listening) stop();
      sendResponse({ ok: true });
    }
    return true;
  });
})();
