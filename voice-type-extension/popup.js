async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function send(type) {
  const tab = await getActiveTab();
  if (!tab || !tab.id) return;
  if (tab.url && /^(chrome|edge|about|chrome-extension):/i.test(tab.url)) {
    alert("Voice Type can't run on this page. Open a regular web page first.");
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type });
  } catch (e) {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      files: ["content.js"],
    });
    await chrome.tabs.sendMessage(tab.id, { type });
  }
  window.close();
}

document.getElementById("start").addEventListener("click", () => send("VOICE_TYPE_START"));
document.getElementById("stop").addEventListener("click", () => send("VOICE_TYPE_STOP"));
document.getElementById("shortcuts-link").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
});

chrome.commands.getAll().then((cmds) => {
  const c = cmds.find((x) => x.name === "toggle-voice-typing");
  if (c && c.shortcut) document.getElementById("shortcut").textContent = c.shortcut;
  else document.getElementById("shortcut").textContent = "Not set — click link below";
});
