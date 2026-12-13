"use strict";

(() => {
  const MY_TIME_ZONE = "America/Phoenix";
  const DRAFT_KEY = "portfolio-contact-draft";
  const MESSAGE_MAX = 2000;

  function readStorage(key, fallback) {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private browsing can block storage. The form still works.
    }
  }

  function escapeHTML(value) {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return String(value).replace(
      /[&<>"']/g,
      (character) => entities[character],
    );
  }

  /* ---------------------------------------------------------
     1. Live local time
     --------------------------------------------------------- */

  const localTime = document.getElementById("localTime");

  // Minutes a time zone is ahead of UTC right now
  function zoneOffsetMinutes(date, timeZone) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    }).formatToParts(date);
    const get = (type) =>
      Number(parts.find((part) => part.type === type).value);
    const asUTC = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour") % 24,
      get("minute"),
      get("second"),
    );
    // Time zones move in 15-minute steps, so round to the nearest one
    return (
      Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 900000) *
      15
    );
  }

  function updateLocalTime() {
    if (!localTime) return;
    const now = new Date();
    const time = now.toLocaleTimeString("en-US", {
      timeZone: MY_TIME_ZONE,
      hour: "numeric",
      minute: "2-digit",
    });

    const difference =
      (zoneOffsetMinutes(now, MY_TIME_ZONE) + now.getTimezoneOffset()) / 60;
    let comparison = "";
    if (difference !== 0) {
      const hours = Math.abs(difference);
      const amount = Number.isInteger(hours) ? hours : hours.toFixed(1);
      comparison = ` (${amount} ${hours === 1 ? "hour" : "hours"} ${difference > 0 ? "ahead of" : "behind"} you)`;
    }

    localTime.textContent = `It's ${time} here${comparison}`;
  }

  updateLocalTime();
  setInterval(updateLocalTime, 30000);

  /* ---------------------------------------------------------
     2-4. The form
     --------------------------------------------------------- */

  const form = document.getElementById("contactForm");
  if (!form) return;

  form.noValidate = true; // our own messages replace the browser's pop-ups

  const nameInput = form.querySelector("#name");
  const emailInput = form.querySelector("#email");
  const subjectInput = form.querySelector("#subject");
  const messageInput = form.querySelector("#message");
  const messageHint = form.querySelector("#messageHint");
  const topicRadios = [...form.querySelectorAll('input[name="topic"]')];
  const summary = form.querySelector("#formSummary");
  const submitButton = form.querySelector('[type="submit"]');
  const draftNote = form.querySelector("#draftNote");
  const honey = form.querySelector('[name="_honey"]');
  const requiredFields = [nameInput, emailInput, messageInput];
  let triedToSubmit = false;

  /* ---------- Topics ---------- */

  const TOPICS = {
    "Job opportunity":
      "Share the role, the company, and whether it's on-site, hybrid, or remote.",
    "Freelance project":
      "Tell me what you need built, your timeline, and your budget if you have one.",
    "Just saying hi":
      "Anything goes. Feedback on my work is always welcome too!",
  };
  const DEFAULT_HINT = messageHint.textContent.trim();
  let autoSubject = ""; // the subject we filled in, so we never overwrite one the visitor typed

  function selectedTopic() {
    const checked = topicRadios.find((radio) => radio.checked);
    return checked ? checked.value : "";
  }

  function applyTopic() {
    const topic = selectedTopic();
    messageHint.textContent = TOPICS[topic] || DEFAULT_HINT;

    if (
      topic &&
      (!subjectInput.value.trim() || subjectInput.value === autoSubject)
    ) {
      subjectInput.value = topic;
      autoSubject = topic;
    }
  }

  topicRadios.forEach((radio) => radio.addEventListener("change", applyTopic));

  /* ---------- Character counter ---------- */

  const counter = document.createElement("p");
  counter.className = "char-count";
  counter.setAttribute("aria-live", "polite");
  messageHint.after(counter);

  function updateCounter() {
    const length = messageInput.value.length;
    counter.textContent = `${length} / ${MESSAGE_MAX}`;
    counter.classList.toggle("is-near-limit", length > MESSAGE_MAX * 0.9);
  }

  /* ---------- Validation ---------- */

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const rules = {
    name: (value) =>
      value.trim().length >= 2 ? "" : "Please enter your name.",
    email: (value) => {
      if (!value.trim()) return "Please enter your email so I can reply.";
      return EMAIL_PATTERN.test(value.trim())
        ? ""
        : "That email doesn't look right. Try something like name@example.com.";
    },
    message: (value) =>
      value.trim().length >= 10
        ? ""
        : "Please write a little more (at least 10 characters).",
  };

  // An error slot under each required field
  requiredFields.forEach((field) => {
    const error = document.createElement("p");
    error.className = "field-error";
    error.id = `${field.id}Error`;
    field.closest(".form-field").append(error);
    const describedBy = field.getAttribute("aria-describedby");
    field.setAttribute(
      "aria-describedby",
      describedBy ? `${describedBy} ${error.id}` : error.id,
    );
  });

  function validateField(field) {
    const message = rules[field.name](field.value);
    field.setAttribute("aria-invalid", String(Boolean(message)));
    document.getElementById(`${field.id}Error`).textContent = message;
    return !message;
  }

  function updateSummary() {
    if (!triedToSubmit) return;
    const problems = requiredFields.filter(
      (field) => field.getAttribute("aria-invalid") === "true",
    ).length;
    summary.hidden = problems === 0;
    summary.textContent = `Please fix ${problems} ${problems === 1 ? "field" : "fields"} below.`;
  }

  form.addEventListener("focusout", (event) => {
    const field = event.target;
    if (
      requiredFields.includes(field) &&
      (field.value.trim() || triedToSubmit)
    ) {
      validateField(field);
      updateSummary();
    }
  });

  /* ---------- Draft saving ---------- */

  let draftTimer;

  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      const draft = {
        name: nameInput.value,
        email: emailInput.value,
        subject: subjectInput.value,
        message: messageInput.value,
        topic: selectedTopic(),
      };
      const hasText =
        draft.name || draft.email || draft.subject || draft.message;
      writeStorage(DRAFT_KEY, hasText ? draft : null);
      draftNote.textContent = hasText ? "Draft saved" : "";
    }, 500);
  }

  function restoreDraft() {
    const draft = readStorage(DRAFT_KEY, null);
    if (!draft || typeof draft !== "object") return;

    nameInput.value = draft.name || "";
    emailInput.value = draft.email || "";
    subjectInput.value = draft.subject || "";
    messageInput.value = draft.message || "";
    const radio = topicRadios.find((option) => option.value === draft.topic);
    if (radio) {
      radio.checked = true;
      messageHint.textContent = TOPICS[radio.value];
      if (draft.subject === radio.value) autoSubject = radio.value;
    }
    if (draft.name || draft.message)
      draftNote.textContent = "Welcome back! Your draft was saved.";
  }

  form.addEventListener("input", (event) => {
    const field = event.target;
    if (field === messageInput) updateCounter();
    if (
      requiredFields.includes(field) &&
      field.getAttribute("aria-invalid") === "true"
    ) {
      validateField(field);
      updateSummary();
    }
    saveDraft();
  });

  form.addEventListener("change", saveDraft);

  /* ---------- Sending ---------- */

  const status = document.createElement("p");
  status.className = "form-status";
  status.setAttribute("role", "status");
  submitButton.closest(".form-footer").after(status);

  const success = document.createElement("div");
  success.className = "contact-success";
  success.hidden = true;
  success.setAttribute("tabindex", "-1");
  form.after(success);

  function setSending(isSending) {
    submitButton.disabled = isSending;
    submitButton.setAttribute("aria-busy", String(isSending));
    submitButton.textContent = isSending ? "Sending…" : "Send Message";
  }

  function showSuccess(name, email) {
    success.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"></path><polyline points="22 4 12 14 9 11"></polyline>
      </svg>
      <h2>Thanks, ${escapeHTML(name)}! Your message is on its way.</h2>
      <p>I'll reply to <strong>${escapeHTML(email)}</strong> within a day.</p>
      <button type="button" class="btn btn-ghost" data-send-another>Send another message</button>
    `;
    form.hidden = true;
    success.hidden = false;
    success.focus();
  }

  success.addEventListener("click", (event) => {
    if (!event.target.closest("[data-send-another]")) return;
    form.reset();
    autoSubject = "";
    messageHint.textContent = DEFAULT_HINT;
    triedToSubmit = false;
    summary.hidden = true;
    requiredFields.forEach((field) => {
      field.removeAttribute("aria-invalid");
      document.getElementById(`${field.id}Error`).textContent = "";
    });
    updateCounter();
    draftNote.textContent = "";
    status.textContent = "";
    success.hidden = true;
    form.hidden = false;
    nameInput.focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    triedToSubmit = true;
    status.textContent = "";
    status.classList.remove("is-error");

    const invalid = requiredFields.filter((field) => !validateField(field));
    updateSummary();
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();

    if (honey && honey.value) {
      showSuccess(name, email);
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    delete data._next; // only needed when the page reloads
    const topic = selectedTopic();
    if (topic) data._subject = `Portfolio: ${topic}`;

    setSending(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      // FormSubmit's AJAX endpoint is the same address with /ajax/ added
      const endpoint = form.action.replace(
        "formsubmit.co/",
        "formsubmit.co/ajax/",
      );
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(data),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || String(result.success) !== "true") {
        throw new Error(
          result.message || `Request failed with status ${response.status}`,
        );
      }

      writeStorage(DRAFT_KEY, null);
      showSuccess(name, email);
    } catch (error) {
      console.warn("Message didn't send:", error.message);
      status.classList.add("is-error");
      status.innerHTML =
        "Sorry, your message didn't go through. Please try again, or email me at " +
        '<a href="mailto:smmtorres6@gmail.com">smmtorres6@gmail.com</a>. Your draft is saved.';
    } finally {
      clearTimeout(timeout);
      setSending(false);
    }
  });

  /* ---------- Start up ---------- */

  restoreDraft();
  updateCounter();
})();
