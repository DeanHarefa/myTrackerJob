if (!window.__MYTRACKER_EXTENSION_BRIDGE__) {
  window.__MYTRACKER_EXTENSION_BRIDGE__ = true;
  let trackerReady = false;
  let requestInFlight = false;

  const sendPendingApplications = () => {
    if (!trackerReady || requestInFlight) return;

    requestInFlight = true;
    chrome.runtime.sendMessage({ type: "TRACKER_PAGE_READY" }, (response) => {
      if (chrome.runtime.lastError || !response?.applications?.length) {
        requestInFlight = false;
        return;
      }

      window.postMessage(
        {
          channel: "mytracker-browser-extension",
          type: "IMPORT_APPLICATIONS",
          applications: response.applications,
        },
        window.location.origin
      );
    });
  };

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.data?.channel !== "mytracker-browser-extension") return;

    if (event.data?.type === "TRACKER_READY") {
      trackerReady = true;
      sendPendingApplications();
    }

    if (event.data?.type === "IMPORT_RESULTS") {
      chrome.runtime.sendMessage(
        {
          type: "IMPORT_RESULTS",
          results: event.data.results,
        },
        (response) => {
          requestInFlight = false;
          if (response?.hasNewApplications) {
            sendPendingApplications();
          }
        }
      );
    }
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "APPLICATIONS_AVAILABLE") {
      sendPendingApplications();
    }
  });

  window.postMessage(
    {
      channel: "mytracker-browser-extension",
      type: "EXTENSION_BRIDGE_READY",
    },
    window.location.origin
  );
}
