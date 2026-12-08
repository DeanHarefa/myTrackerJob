const originInput = document.getElementById("trackerOrigin");
const statusElement = document.getElementById("status");

chrome.storage.local.get("trackerOrigin").then(({ trackerOrigin }) => {
  if (trackerOrigin) originInput.value = trackerOrigin;
});

document.getElementById("save").addEventListener("click", async () => {
  let origin;
  try {
    const url = new URL(originInput.value.trim());
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Alamat harus menggunakan HTTP atau HTTPS.");
    }
    origin = url.origin;
  } catch (error) {
    statusElement.textContent = error.message || "Alamat Job Tracker tidak valid.";
    return;
  }

  statusElement.textContent = "Meminta izin akses halaman...";
  const granted = await chrome.permissions.request({
    origins: [`${origin}/*`],
  });
  if (!granted) {
    statusElement.textContent = "Izin akses halaman tidak diberikan.";
    return;
  }

  const registered = await chrome.scripting.getRegisteredContentScripts({
    ids: ["mytracker-app-bridge"],
  });
  if (registered.length) {
    await chrome.scripting.unregisterContentScripts({
      ids: ["mytracker-app-bridge"],
    });
  }

  await chrome.scripting.registerContentScripts([
    {
      id: "mytracker-app-bridge",
      matches: [`${origin}/*`],
      js: ["tracker-bridge.js"],
      runAt: "document_idle",
    },
  ]);
  await chrome.storage.local.set({ trackerOrigin: origin });

  const tabs = await chrome.tabs.query({ url: `${origin}/*` });
  for (const tab of tabs) {
    if (tab.id) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["tracker-bridge.js"],
      });
    }
  }

  statusElement.textContent =
    "Extension terhubung. Buka Job Tracker dan pastikan Anda sudah login.";
});
