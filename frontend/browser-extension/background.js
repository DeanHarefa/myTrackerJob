const QUEUE_KEY = "pendingApplications";
const OBSERVED_JOBS_KEY = "observedJobsByTab";
let activeImportTab = null;
let queueUpdate = Promise.resolve();

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "OPEN_TRACKER") {
    openTracker()
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (message.type === "OBSERVE_JOB") {
    const operation = queueUpdate.then(() =>
      saveObservedJob(sender.tab?.id, message.application)
    );
    queueUpdate = operation.catch(() => {});
    operation
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (message.type === "CAPTURE_APPLICATION") {
    const operation = queueUpdate.then(async () => {
      const application = await mergeObservedJob(
        message.application,
        sender.tab?.id
      );
      return addApplication(application);
    });
    queueUpdate = operation.catch(() => {});
    operation
      .then((result) => sendResponse(result))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (message.type === "TRACKER_PAGE_READY") {
    if (
      activeImportTab &&
      Date.now() - activeImportTab.startedAt > 30000
    ) {
      activeImportTab = null;
    }

    if (
      activeImportTab &&
      activeImportTab.tabId !== sender.tab?.id
    ) {
      sendResponse({ applications: [] });
      return true;
    }

    if (!activeImportTab && sender.tab?.id !== undefined) {
      activeImportTab = {
        tabId: sender.tab.id,
        startedAt: Date.now(),
      };
    }

    const operation = queueUpdate.then(async () => {
      const applications = await getValidPendingApplications();
      if (!applications.length && activeImportTab?.tabId === sender.tab?.id) {
        activeImportTab = null;
      } else if (activeImportTab?.tabId === sender.tab?.id) {
        activeImportTab.applicationIds = applications.map(
          (application) => application.id
        );
      }
      return applications;
    });
    queueUpdate = operation.catch(() => {});
    operation
      .then((applications) => sendResponse({ applications }))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }

  if (message.type === "IMPORT_RESULTS") {
    const operation = queueUpdate.then(() =>
      processImportResults(message.results, sender.tab?.id)
    );
    queueUpdate = operation.catch(() => {});
    operation
      .then((result) => sendResponse(result))
      .catch((error) => sendResponse({ error: error.message }));
    return true;
  }
});

async function openTracker() {
  const { trackerOrigin } = await chrome.storage.local.get("trackerOrigin");
  if (!trackerOrigin) throw new Error("Atur alamat Job Tracker terlebih dahulu.");

  const tabs = await chrome.tabs.query({
    url: `${trackerOrigin}/dashboard*`,
  });
  let tab = tabs[0];
  if (tab?.id) {
    tab = await chrome.tabs.update(tab.id, { active: true });
  } else {
    tab = await chrome.tabs.create({ url: `${trackerOrigin}/dashboard` });
  }

  if (!tab.id) throw new Error("Tab Job Tracker tidak dapat dibuka.");
  await waitForTabComplete(tab.id);
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["tracker-bridge.js"],
  });
}

async function waitForTabComplete(tabId) {
  const tab = await chrome.tabs.get(tabId);
  if (tab.status === "complete") return;

  await new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      if (error) reject(error);
      else resolve();
    };

    const onUpdated = (updatedTabId, changeInfo) => {
      if (updatedTabId === tabId && changeInfo.status === "complete") {
        finish();
      }
    };

    const timeout = setTimeout(
      () => finish(new Error("Halaman Job Tracker belum selesai dimuat.")),
      15000
    );
    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs
      .get(tabId)
      .then((currentTab) => {
        if (currentTab.status === "complete") finish();
      })
      .catch(finish);
  });
}

async function addApplication(application) {
  if (
    !application ||
    !application.link ||
    !application.company ||
    !application.position
  ) {
    throw new Error("Data lamaran tidak lengkap");
  }

  const data = await chrome.storage.local.get(QUEUE_KEY);
  const applications = (data[QUEUE_KEY] || []).filter(
    isValidPendingApplication
  );
  if (applications.length !== (data[QUEUE_KEY] || []).length) {
    await chrome.storage.local.set({ [QUEUE_KEY]: applications });
  }
  const existingIndex = applications.findIndex(
    (item) => item.link === application.link
  );
  if (existingIndex >= 0) {
    const existing = applications[existingIndex];
    const updated = { ...existing };

    if (
      existing.company === "Perusahaan tidak terdeteksi" &&
      application.company !== "Perusahaan tidak terdeteksi"
    ) {
      updated.company = application.company;
    }
    if (
      existing.position === "Posisi tidak terdeteksi" &&
      application.position !== "Posisi tidak terdeteksi"
    ) {
      updated.position = application.position;
    }
    if (application.status && application.status !== existing.status) {
      updated.status = application.status;
    }

    if (
      updated.company !== existing.company ||
      updated.position !== existing.position ||
      updated.status !== existing.status
    ) {
      applications[existingIndex] = updated;
      await chrome.storage.local.set({ [QUEUE_KEY]: applications });
      await notifyOpenTrackerTabs();
    }
    return { duplicate: true };
  }

  applications.push({
    ...application,
    id: crypto.randomUUID(),
    capturedAt: new Date().toISOString(),
  });
  await chrome.storage.local.set({ [QUEUE_KEY]: applications });
  await notifyOpenTrackerTabs();
  return { saved: true };
}

async function notifyOpenTrackerTabs() {
  const { trackerOrigin } = await chrome.storage.local.get("trackerOrigin");
  if (!trackerOrigin) return;

  const tabs = await chrome.tabs.query({ url: `${trackerOrigin}/*` });
  for (const tab of tabs) {
    if (tab.id) {
      chrome.tabs.sendMessage(tab.id, { type: "APPLICATIONS_AVAILABLE" }, () => {
        void chrome.runtime.lastError;
      });
    }
  }
}

async function processImportResults(results = [], tabId) {
  const data = await chrome.storage.local.get(QUEUE_KEY);
  const applications = data[QUEUE_KEY] || [];
  const importedIds =
    activeImportTab?.tabId === tabId
      ? new Set(activeImportTab.applicationIds)
      : new Set();
  const hasNewApplications = applications.some(
    (application) => !importedIds.has(application.id)
  );
  const successfulIds = new Set(
    results.filter((result) => result.success).map((result) => result.id)
  );
  const failedResults = results.filter((result) => !result.success);

  await chrome.storage.local.set({
    [QUEUE_KEY]: applications.filter((application) => !successfulIds.has(application.id)),
    lastImportError: failedResults[0]?.message || "",
  });

  if (activeImportTab?.tabId === tabId) {
    activeImportTab = null;
  }

  return { hasNewApplications };
}

async function saveObservedJob(tabId, application) {
  if (tabId === undefined || !application?.link || !application?.position) {
    return;
  }

  const data = await chrome.storage.local.get(OBSERVED_JOBS_KEY);
  const observedJobs = data[OBSERVED_JOBS_KEY] || {};
  observedJobs[tabId] = application;
  await chrome.storage.local.set({ [OBSERVED_JOBS_KEY]: observedJobs });
}

async function mergeObservedJob(application, tabId) {
  if (tabId === undefined) {
    return application;
  }

  const data = await chrome.storage.local.get(OBSERVED_JOBS_KEY);
  const observedJob = data[OBSERVED_JOBS_KEY]?.[tabId];
  if (!observedJob) return application;

  const genericPosition =
    !application.position ||
    /^(posisi tidak terdeteksi|aktivitas|lamaran|apply|langkah yang tepat)/i.test(
      application.position
    );
  const genericCompany =
    !application.company ||
    application.company === "Perusahaan tidak terdeteksi";

  return {
    ...observedJob,
    ...application,
    position: genericPosition ? observedJob.position : application.position,
    company: genericCompany ? observedJob.company : application.company,
    link: isValidJobstreetLink(application.link)
      ? application.link
      : observedJob.link,
  };
}

async function getValidPendingApplications() {
  const data = await chrome.storage.local.get(QUEUE_KEY);
  const allApplications = data[QUEUE_KEY] || [];
  const applications = allApplications.filter(isValidPendingApplication);

  if (applications.length !== allApplications.length) {
    await chrome.storage.local.set({ [QUEUE_KEY]: applications });
  }

  return applications;
}

function isValidPendingApplication(application) {
  return (
    application.applicationSource !== "Jobstreet" ||
    isValidJobstreetLink(application.link)
  );
}

function isValidJobstreetLink(link) {
  if (!link) return false;

  try {
    const url = new URL(link);
    const supportedHost =
      url.hostname.endsWith("jobstreet.com") ||
      url.hostname.endsWith("jobstreet.co.id");
    return (
      supportedHost &&
      /\/job\/[^/]+/i.test(url.pathname) &&
      !/\/apply\//i.test(url.pathname)
    );
  } catch {
    return false;
  }
}

chrome.tabs.onRemoved.addListener((tabId) => {
  if (activeImportTab?.tabId === tabId) {
    activeImportTab = null;
  }

  chrome.storage.local.get(OBSERVED_JOBS_KEY).then((data) => {
    const observedJobs = data[OBSERVED_JOBS_KEY] || {};
    if (observedJobs[tabId]) {
      delete observedJobs[tabId];
      return chrome.storage.local.set({ [OBSERVED_JOBS_KEY]: observedJobs });
    }
    return undefined;
  });
});
