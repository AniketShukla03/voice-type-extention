# Voice Type — Chrome Extension

Press a keyboard shortcut and speak. Your words get typed into whatever text field you have focused.

## How to install

1. Open Chrome and go to `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `chrome-extension` folder
5. The first time you use it, Chrome will ask for microphone permission — click **Allow**

## How to use

1. Click into any text field on a web page (search box, comment box, email, etc.)
2. Press **Ctrl+Shift+Y** (or **Cmd+Shift+Y** on Mac)
3. Start speaking — words appear as you talk
4. Press the shortcut again to stop

A small red indicator appears in the bottom-right corner while it's listening.

## Change the shortcut

Go to `chrome://extensions/shortcuts` and pick any combination you like.

## Notes

- Uses Chrome's built-in speech recognition (no API key needed, requires internet).
- Works on regular web pages. It can't run on Chrome's own pages like `chrome://settings`.
- Recognition language follows your browser language by default.
