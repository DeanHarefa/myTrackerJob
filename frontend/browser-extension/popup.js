const statusElement = document.getElementById("status");
const applicationsElement = document.getElementById("applications");

async function renderPopup() {
  const data = await chrome.storage.local.get([
    "pendingApplications",
    "trackerOrigin",
    "lastImportError",
  ]);
  const applications = data.pendingApplications || [];

  statusElement.textContent = data.trackerOrigin
    ? `${applications.length} lamaran menunggu disinkronkan.`
    : "Hubungkan extension ke Job Tracker terlebih dahulu.";

  applicationsElement.replaceChildren();
  for (const application of applications) {
    const item = document.createElement("li");
    item.textContent = `${application.position} — ${application.company} (${application.applicationSource})`;
    applicationsElement.append(item);
  }

  if (data.lastImportError) {
    const error = document.createElement("p");
    error.textContent = `Sinkronisasi terakhir gagal: ${data.lastImportError}`;
    error.setAttribute("role", "alert");
    applicationsElement.after(error);
  }
}

document.getElementById("openTracker").addEventListener("click", async () => {
  const { trackerOrigin } = await chrome.storage.local.get("trackerOrigin");
  if (!trackerOrigin) {
    chrome.runtime.openOptionsPage();
    return;
  }

  statusElement.textContent = "Membuka dan menyinkronkan Job Tracker...";
  chrome.runtime.sendMessage({ type: "OPEN_TRACKER" }, (response) => {
    if (chrome.runtime.lastError || response?.error) {
      statusElement.textContent =
        response?.error || "Job Tracker tidak dapat dibuka.";
      return;
    }

    window.close();
  });
});

document.getElementById("openOptions").addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});

renderPopup();
