"use strict";

(() => {
  const list = document.getElementById("skillsList");
  const panel = document.getElementById("skillPanel");
  if (!list || !panel) return;

  const PROJECTS = {
    embers: {
      name: "Little Embers Café",
      url: "little-embers-case-study.html",
    },
    saga: { name: "Saga V", url: "saga-v-case-study.html" },
    wunderlust: {
      name: "Wunderlust Majorca",
      url: "wunderlust-case-study.html",
    },
    eats: {
      name: "Good Eats - Street Tacos",
      url: "street-tacos-case-study.html",
    },
    path: { name: "Path to Success", url: "path-to-success-case-study.html" },
    farm: { name: "Fiona's Farm", url: "fionas-farm-case-study.html" },
  };

  const ALL_PROJECTS = ["embers", "saga", "wunderlust", "eats", "path", "farm"];

  // Each skill: a one-line summary, then the projects that use it.
  // A project with a note gets a full row; one without a note shows as a small link.
  const SKILLS = {
    HTML: {
      summary: "Semantic, accessible markup is where every project starts.",
      uses: ALL_PROJECTS.map((key) => [key]),
    },
    CSS: {
      summary:
        "Grid, Flexbox, custom properties, and mobile-first media queries.",
      uses: ALL_PROJECTS.map((key) => [key]),
    },
    JavaScript: {
      summary:
        "Vanilla JavaScript with no frameworks: the DOM, events, forms, localStorage, and fetch.",
      uses: [
        [
          "embers",
          "Menu cart with search, a live gift card builder, and form checks",
        ],
        ["farm", "Pickup basket, search and sorting, and live open hours"],
        ["path", "Four-step booking flow and a service quiz"],
        [
          "wunderlust",
          "Live weather from a public API, a photo lightbox, and a smart trip form",
        ],
        [
          "eats",
          "Cook Mode, cooking timers, and a checklist that remembers your progress",
        ],
      ],
    },
    WordPress: {
      summary:
        "I build and customize WordPress sites too. They aren't part of these six projects, so ask me about them!",
      uses: [],
    },
    "Responsive Design": {
      summary: "Every project works from a small phone up to a wide desktop.",
      uses: [
        ["embers", "Designed for the phone screen first, then scaled up"],
        [
          "saga",
          "An About Us page with a milestone timeline that holds up on phones",
        ],
        [
          "eats",
          "A centered search bar and a recipe details row that stacks on phones",
        ],
        ["path", "Service cards that reflow with Grid and Flexbox"],
        ["farm", "Fruit and vegetable grids that adjust at each screen size"],
        ["wunderlust", "Grid layouts for the hero and the contact form"],
      ],
    },
    "WCAG Accessibility": {
      summary:
        "Semantic structure, alt text, keyboard support, visible focus, and respect for reduced-motion settings.",
      uses: [
        ["path", "Keyboard-friendly pop-ups that manage focus correctly"],
        ["farm", "Basket updates that screen readers announce"],
        [
          "wunderlust",
          "Clear form errors and a lightbox that works with arrow keys",
        ],
        ["eats", "Timers and a checklist that work fully from the keyboard"],
      ],
    },
    Figma: {
      summary: "Moodboards, wireframes, and comps before the code.",
      uses: [
        ["embers", "Moodboard and wireframes before the build"],
        ["saga", "Built from the team's shared design"],
      ],
    },
    "Git & GitHub": {
      summary:
        "Every project is version-controlled and published with GitHub Pages.",
      uses: ["embers", "wunderlust", "eats", "path", "farm"].map((key) => [
        key,
      ]),
    },
  };

  // Turn each tile into a real button
  const tiles = [...list.querySelectorAll("li")];
  tiles.forEach((tile) => {
    const name = tile.querySelector("span").textContent.trim();
    if (!SKILLS[name]) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "skill-btn";
    button.dataset.skill = name;
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-controls", "skillPanel");
    button.append(...tile.childNodes);
    tile.append(button);
    tile.classList.add("has-button");
  });

  list.closest(".about-skills").classList.add("is-interactive");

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

  function showSkill(name) {
    const skill = SKILLS[name];

    list.querySelectorAll(".skill-btn").forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.skill === name),
      );
    });

    const detailed = skill.uses.filter((use) => use[1]);
    const compact = skill.uses.filter((use) => !use[1]);
    const count = skill.uses.length;

    panel.innerHTML = `
      <div class="skill-panel-head">
        <h3>${escapeHTML(name)}</h3>
        <p class="skill-count">${count ? `Used in ${count} of 6 projects` : "Not in these six projects"}</p>
      </div>
      <p class="skill-summary">${escapeHTML(skill.summary)}</p>
      ${
        detailed.length
          ? `<ul class="skill-uses">
              ${detailed
                .map(
                  ([key, note]) => `
                    <li>
                      <a href="${PROJECTS[key].url}">${escapeHTML(PROJECTS[key].name)}</a>
                      <span>${escapeHTML(note)}</span>
                    </li>`,
                )
                .join("")}
            </ul>`
          : ""
      }
      ${
        compact.length
          ? `<ul class="skill-chips">
              ${compact
                .map(
                  ([key]) =>
                    `<li><a href="${PROJECTS[key].url}">${escapeHTML(PROJECTS[key].name)}</a></li>`,
                )
                .join("")}
            </ul>`
          : ""
      }
    `;
    panel.hidden = false;
  }

  list.addEventListener("click", (event) => {
    const button = event.target.closest(".skill-btn");
    if (button) showSkill(button.dataset.skill);
  });

  // Arrow keys move between the tiles
  list.addEventListener("keydown", (event) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    const buttons = [...list.querySelectorAll(".skill-btn")];
    const index = buttons.indexOf(document.activeElement);
    if (index === -1) return;

    event.preventDefault();
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % buttons.length;
    if (event.key === "ArrowLeft")
      next = (index - 1 + buttons.length) % buttons.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = buttons.length - 1;
    buttons[next].focus();
  });

  // Start with JavaScript selected, since it's the newest work
  showSkill("JavaScript");
})();
