chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-voice-typing") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;

  if (tab.url && /^(chrome|edge|about|chrome-extension):/i.test(tab.url)) {
    chrome.action.setBadgeText({ text: "!", tabId: tab.id });
    chrome.action.setBadgeBackgroundColor({ color: "#b91c1c", tabId: tab.id });
    setTimeout(() => chrome.action.setBadgeText({ text: "", tabId: tab.id }), 2000);
    return;
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: "VOICE_TYPE_TOGGLE" });
  } catch (e) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        files: ["content.js"],
      });
      await chrome.tabs.sendMessage(tab.id, { type: "VOICE_TYPE_TOGGLE" });
    } catch (err) {
      console.error("Voice Type: failed to inject", err);
    }
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === "VOICE_TYPE_STATUS" && sender.tab && sender.tab.id) {
    const { state } = msg;
    if (state === "listening") {
      chrome.action.setBadgeText({ text: "●", tabId: sender.tab.id });
      chrome.action.setBadgeBackgroundColor({ color: "#dc2626", tabId: sender.tab.id });
    } else {
      chrome.action.setBadgeText({ text: "", tabId: sender.tab.id });
    }
  }
});
