const host = window.location.hostname.toLowerCase();
const applicationSource = host.includes("jobstreet")
  ? "Jobstreet"
  : host.includes("linkedin")
    ? "LinkedIn"
    : host.includes("dealls")
      ? "Dealls"
      : "Kalibrr";

const successPatterns = [
  /your application (was )?(sent|submitted)/i,
  /application (has been |was )?(sent|submitted|received)/i,
  /application submitted successfully/i,
  /successfully applied/i,
  /application received/i,
  /we received your application/i,
  /thanks for applying/i,
  /thank you for applying/i,
  /thank you for submitting your application/i,
  /your application is on its way/i,
  /lamaran (anda )?(sudah|berhasil|telah) (dikirim|terkirim|diterima)/i,
  /lamaran (anda )?berhasil dikirim ke/i,
  /lamaran berhasil (dikirim|terkirim|diterima)/i,
  /lamaranmu (sudah|telah|berhasil)? ?(dikirim|terkirim|diterima)/i,
  /lamaran kamu (sudah|telah|berhasil)? ?(dikirim|terkirim|diterima)/i,
  /berhasil mengirim lamaran/i,
  /telah berhasil melamar/i,
  /anda berhasil melamar/i,
  /kamu berhasil melamar/i,
  /lamaranmu telah dikirim ke/i,
  /berhasil melamar/i,
  /pengajuan.*(berhasil|diterima|terkirim)/i,
  /lamaran.*(telah|sudah|berhasil).* (dikirim|terkirim|diterima)/i,
  /anda sudah melamar/i,
  /kamu sudah melamar/i,
  /sudah dilamar/i,
  /telah dilamar/i,
  /dilamar$/i,
];

const deallsAppliedPatterns = [
  /(^|\b)(applied|already applied|job applied|application sent|submitted)(\b|$)/i,
  /(^|\b)(sudah melamar|telah melamar|lamaran terkirim|lamaran dikirim|lamaran diterima|sedang diproses|menunggu konfirmasi|dilamar)(\b|$)/i,
  /anda.*(sudah|telah).*melamar/i,
  /kamu.*(sudah|telah).*melamar/i,
];

function mapJobstreetStatus(text) {
  const statusText = cleanText(text);
  if (/kemungkinan tidak dilanjutkan|tidak dilanjutkan|ditolak|unsuccessful|not progressing|closed/i.test(statusText)) {
    return "Ditolak";
  }
  if (/posisi ditutup|vacancy closed|position closed/i.test(statusText)) {
    return "Posisi ditutup";
  }
  if (/diterima|accepted|offer|hired/i.test(statusText)) {
    return "Diterima";
  }
  if (/review user|interview user|user interview/i.test(statusText)) {
    return "Review User";
  }
  if (/review hr|hr review/i.test(statusText)) {
    return "Review HR";
  }
  if (/screened|screening/i.test(statusText)) {
    return "Screened";
  }
  if (/sedang diproses|sedang ditinjau|under review|dilihat|dilamar|lamaran dikirim|lamaran terkirim|application submitted|applied/i.test(statusText)) {
    return "Sedang diproses";
  }
  return "";
}

function getJobstreetActivityApplications() {
  if (!host.includes("jobstreet")) return [];
  if (!window.location.pathname.includes("/my-activity/applied-jobs")) return [];

  const applications = [];
  const seenLinks = new Set();

  const candidateCards = document.querySelectorAll(
    "article, li, [role='article'], [data-automation*='job'], [class*='job-card']"
  );

  candidateCards.forEach((card) => {
    const linkElement = card.querySelector('a[href*="/job/"]');
    if (!linkElement) return;

    const link = getJobstreetJobLink(linkElement.href);
    if (!link || seenLinks.has(link)) return;

    const containerText = cleanText(card.innerText || card.textContent);
    const status = mapJobstreetStatus(containerText);
    if (!status) return;

    const position =
      cleanText(
        card.querySelector(
          '[data-automation="jobTitle"], [data-automation*="job-title"], h1, h2, h3, h4'
        )?.textContent
      ) ||
      cleanText(linkElement.textContent);
    if (!position) return;

    const lines = containerText
      .split(/\n/)
      .map(cleanText)
      .filter(Boolean);
    const company =
      lines.find(
        (line) =>
          line !== position &&
          !mapJobstreetStatus(line) &&
          !/kemungkinan tidak dilanjutkan|sedang diproses|sedang ditinjau|review hr|screened|review user|ditolak|diterima|posisi ditutup|dilamar/i.test(line)
      ) || "Perusahaan tidak terdeteksi";

    seenLinks.add(link);
    applications.push({
      company,
      position,
      link,
      applicationSource: "Jobstreet",
      status,
      capturedAt: new Date().toISOString(),
    });
  });

  return applications;
}

let captured = false;
let scanTimer;
const capturedLinks = new Set();
let lastObservedJob;
let lastObservedSignature = "";
let deallsApplyStarted = false;
let deallsApplySubmitted = false;
let deallsPageLink = getCanonicalLink();
let deallsSubmissionTimer;

function readJobPosting() {
  for (const script of document.querySelectorAll(
    'script[type="application/ld+json"]'
  )) {
    try {
      const posting = findJobPosting(JSON.parse(script.textContent));
      if (posting) {
        return {
          position: posting.title,
          company: posting.hiringOrganization?.name,
        };
      }
    } catch {
      continue;
    }
  }

  const selectors = host.includes("linkedin")
    ? {
        position: [
          ".job-details-jobs-unified-top-card__job-title h1",
          ".jobs-unified-top-card__job-title",
          "main h1",
        ],
        company: [
          ".job-details-jobs-unified-top-card__company-name",
          ".jobs-unified-top-card__company-name",
          "a[href*='/company/']",
        ],
      }
    : host.includes("jobstreet")
      ? {
          position: ['[data-automation="jobTitle"]', "main h1", "h1"],
          company: [
            '[data-automation="advertiser-name"]',
            '[data-automation="company-name"]',
          ],
        }
      : host.includes("dealls")
        ? {
            position: [
              '[class*="job-title"]',
              '[class*="job-name"]',
              '[class*="position-name"]',
              "main h1",
              "h1",
            ],
            company: [
              '[data-testid*="company"]',
              '[class*="company-name"]',
                '[class*="company"]',
                '[class*="employer"]',
                '[data-testid*="employer"]',
              "main h2",
            ],
          }
        : {
            position: ["main h1", "h1"],
            company: [
              '[data-testid*="company"]',
              '[class*="company-name"]',
              "main h2",
            ],
          };

  const position =
    firstText(selectors.position) ||
    document.querySelector('meta[property="og:title"]')?.content ||
    document.title;
  const company = firstText(selectors.company);

  return {
    position: cleanText(position) || "Posisi tidak terdeteksi",
    company: cleanText(company) || "Perusahaan tidak terdeteksi",
  };
}

function findJobPosting(value) {
  if (Array.isArray(value)) {
    for (const item of value) {
      const posting = findJobPosting(item);
      if (posting) return posting;
    }
    return null;
  }

  if (!value || typeof value !== "object") return null;

  const type = Array.isArray(value["@type"])
    ? value["@type"]
    : [value["@type"]];
  if (type.includes("JobPosting")) return value;

  return findJobPosting(value["@graph"]);
}

function firstText(selectors) {
  for (const selector of selectors) {
    const text = document.querySelector(selector)?.textContent;
    if (text?.trim()) return text;
  }
  return "";
}

function cleanText(value) {
  return value?.replace(/\s+/g, " ").trim();
}

function getCanonicalLink() {
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  const url = new URL(canonical || window.location.href);

  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|tracking)/i.test(key)) url.searchParams.delete(key);
  }

  url.hash = "";
  return url.href;
}

function getJobstreetJobLink(href = window.location.href) {
  const url = new URL(href);
  const jobPath = url.pathname.match(/^(.*\/job\/[^/]+)/i)?.[1];
  if (!jobPath) return "";

  url.pathname = jobPath;
  url.search = "";
  url.hash = "";
  return url.href;
}

function observeCurrentJob() {
  if (host.includes("dealls")) {
    const position = cleanText(
      firstText([
        '[class*="job-title"]',
        '[class*="job-name"]',
        '[class*="position-name"]',
        "main h1",
        "h1",
      ]) ||
        document.querySelector('meta[property="og:title"]')?.content ||
        ""
    );
    const company = cleanText(
      firstText([
        '[data-testid*="company"]',
        '[class*="company-name"]',
        '[class*="company"]',
        '[class*="employer"]',
        '[data-testid*="employer"]',
        "main h2",
      ])
    );

    if (
      position &&
      !/^(aktivitas|lamaran|lowongan|jobs?|apply)$/i.test(position)
    ) {
      const job = {
        position,
        company: company || "Perusahaan tidak terdeteksi",
        link: getCanonicalLink(),
        applicationSource: "Dealls",
      };
      lastObservedJob = job;

      const signature = `${job.link}|${job.position}|${job.company}`;
      if (signature !== lastObservedSignature) {
        lastObservedSignature = signature;
        chrome.runtime.sendMessage({
          type: "OBSERVE_JOB",
          application: job,
        });
      }
    }
    return;
  }

  if (
    !host.includes("jobstreet") ||
    !/\/job\/[^/]+/i.test(window.location.pathname) ||
    /\/apply\//i.test(window.location.pathname)
  ) {
    return;
  }

  const link = getJobstreetJobLink();
  const posting = readJobPosting();
  const position = cleanText(posting.position);
  if (!link || !position || /^(aktivitas|lamaran|apply)$/i.test(position)) {
    return;
  }

  const job = {
    position,
    company: cleanText(posting.company) || "Perusahaan tidak terdeteksi",
    link,
    applicationSource: "Jobstreet",
  };
  lastObservedJob = job;

  const signature = `${job.link}|${job.position}|${job.company}`;
  if (signature === lastObservedSignature) return;
  lastObservedSignature = signature;
  chrome.runtime.sendMessage({
    type: "OBSERVE_JOB",
    application: job,
  });
}

function captureApplication(application) {
  if (!application?.link || capturedLinks.has(application.link)) return;
  capturedLinks.add(application.link);

  chrome.runtime.sendMessage(
    {
      type: "CAPTURE_APPLICATION",
      application,
    },
    () => {
      if (chrome.runtime.lastError) {
        capturedLinks.delete(application.link);
      }
    }
  );
}

function syncJobstreetApplicationStatus(application) {
  if (!application?.link) return;
  chrome.runtime.sendMessage({
    type: "CAPTURE_APPLICATION",
    application,
  });
}

function checkForSuccess() {
  if (
    host.includes("jobstreet") &&
    window.location.pathname.includes("/my-activity/applied-jobs")
  ) {
    getJobstreetActivityApplications().forEach(syncJobstreetApplicationStatus);
    return;
  }

  if (host.includes("dealls")) {
    const currentDeallsLink = getCanonicalLink();
    if (currentDeallsLink !== deallsPageLink) {
      deallsPageLink = currentDeallsLink;
      captured = false;
      deallsApplyStarted = false;
      deallsApplySubmitted = false;
      clearTimeout(deallsSubmissionTimer);
      capturedLinks.clear();
    }
  }

  if (
    host.includes("jobstreet") &&
    window.location.pathname.includes("/my-activity/applied-jobs")
  ) {
    return;
  }

  observeCurrentJob();
  if (captured) return;

  const pageText = document.body?.innerText || "";
  const deallsAlreadyApplied =
    host.includes("dealls") &&
    [...document.querySelectorAll("button, a, [role='button']")].some(
      (element) =>
        deallsAppliedPatterns.some((pattern) =>
          pattern.test(cleanText(element.textContent || "") || "")
        )
    );
  const deallsStatusText =
    host.includes("dealls") &&
    (deallsApplyStarted || deallsAlreadyApplied) &&
    (
      deallsAppliedPatterns.some((pattern) => pattern.test(pageText)) ||
      /(sudah (melamar|dikirim)|telah (melamar|dikirim)|berhasil (melamar|dikirim)|lamaran (anda|kamu|mu)? ?(dikirim|terkirim|diterima)|applied|application (sent|submitted|received)|tunggu jawaban|menunggu jawaban)/i.test(pageText) ||
      [...document.querySelectorAll("button, a, [role='button']")].some(
        (element) =>
          deallsAppliedPatterns.some((pattern) =>
            pattern.test(cleanText(element.textContent || "") || "")
          )
      ) ||
      /(\/applied|\/application|\/lamaran|submitted|submitted=true)/i.test(
        window.location.href
      )
    );
  if (
    !successPatterns.some((pattern) => pattern.test(pageText)) &&
    !deallsStatusText
  ) {
    return;
  }

  captured = true;
  const currentPosting = readJobPosting();
  const confirmationCompany = host.includes("jobstreet")
    ? pageText.match(/lamaranmu telah dikirim ke\s+([^\r\n]+)/i)?.[1]
    : "";
  const jobstreetLink = host.includes("jobstreet")
    ? getJobstreetJobLink() || lastObservedJob?.link
    : "";
  captureApplication({
    ...currentPosting,
    position:
      lastObservedJob?.position ||
      cleanText(currentPosting.position) ||
      "Posisi tidak terdeteksi",
    company:
      cleanText(confirmationCompany) ||
      lastObservedJob?.company ||
      cleanText(currentPosting.company) ||
      "Perusahaan tidak terdeteksi",
    link: jobstreetLink || getCanonicalLink(),
    applicationSource,
    status: "Sedang diproses",
    capturedAt: new Date().toISOString(),
  });
}

function scheduleCheck() {
  clearTimeout(scanTimer);
  scanTimer = setTimeout(checkForSuccess, 400);
}

function watchDeallsApplyActions() {
  if (!host.includes("dealls")) return;

  document.addEventListener(
    "click",
    (event) => {
      const target = event.target instanceof Element
        ? event.target.closest("button, a, [role='button']")
        : null;
      if (!target) return;

      const label = cleanText(
        `${target.textContent || ""} ${target.getAttribute("aria-label") || ""}`
      );
      if (
        /(^|\b)(lamar|apply|kirim lamaran|submit application|send application)(\b|$)/i.test(
          label
        )
      ) {
        observeCurrentJob();
        deallsApplyStarted = true;
        deallsApplySubmitted =
          /kirim lamaran|submit application|send application/i.test(label);

        if (deallsApplySubmitted) {
          clearTimeout(deallsSubmissionTimer);
          deallsSubmissionTimer = setTimeout(() => {
            const successText = document.body?.innerText || "";
            if (captured) return;
            if (
              /(wajib diisi|required|harus diisi|gagal|error|tidak berhasil|lengkapi)/i.test(
                successText
              )
            ) {
              return;
            }

            const job = lastObservedJob || readJobPosting();
            if (!job?.position) return;

            captured = true;
            captureApplication({
              position: cleanText(job.position) || "Posisi tidak terdeteksi",
              company:
                cleanText(job.company) || "Perusahaan tidak terdeteksi",
              link: getCanonicalLink(),
              applicationSource: "Dealls",
              capturedAt: new Date().toISOString(),
            });
          }, 1800);
        }
      }
    },
    true
  );
}

checkForSuccess();
watchDeallsApplyActions();
new MutationObserver(scheduleCheck).observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true,
});
