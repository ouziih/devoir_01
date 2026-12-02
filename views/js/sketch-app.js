/**
 * LOGIQUE D'INTERACTION & COMPOSANTS - PLATEFORME « CAHIER DE CROQUIS »
 */

document.addEventListener("DOMContentLoaded", () => {
  initSvgFilters();
  initModals();
  initTabs();
  initInteractiveCards();
});

/**
 * Injection automatique des filtres SVG nécessaires pour le rendu « croquis »
 */
function initSvgFilters() {
  if (document.getElementById("sketch-svg-filters")) return;

  const svgDefs = document.createElement("div");
  svgDefs.id = "sketch-svg-filters";
  svgDefs.innerHTML = `
    <svg style="position: absolute; width: 0; height: 0; overflow: hidden;" version="1.1" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <!-- Filtre rough : tremblement de contour organique -->
        <filter id="rough" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <!-- Filtre rough2 : trait plus fin et vibrant -->
        <filter id="rough2" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
    <div class="paper-grain" aria-hidden="true"></div>
  `;
  document.body.prepend(svgDefs);
}

/**
 * Gestion des Modales (Feuille de travers)
 */
function initModals() {
  document.querySelectorAll("[data-modal-target]").forEach(trigger => {
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = trigger.getAttribute("data-modal-target");
      openModal(targetId);
    });
  });

  document.querySelectorAll(".sketch-modal-overlay").forEach(modal => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.classList.contains("modal-close")) {
        closeModal(modal.id);
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".sketch-modal-overlay.active").forEach(m => {
        closeModal(m.id);
      });
    }
  });
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add("active");
    const focusable = modal.querySelector("button, input, select, textarea, a");
    if (focusable) focusable.focus();
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove("active");
  }
}

/**
 * Gestion des Onglets (Languettes)
 */
function initTabs() {
  document.querySelectorAll(".sketch-tabs").forEach(tabContainer => {
    const tabs = tabContainer.querySelectorAll(".sketch-tab");
    tabs.forEach(tab => {
      tab.addEventListener("click", (e) => {
        e.preventDefault();
        const targetId = tab.getAttribute("data-tab");
        const parent = tabContainer.parentElement;

        tabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");

        parent.querySelectorAll(".tab-pane").forEach(pane => {
          pane.style.display = (pane.id === targetId) ? "block" : "none";
        });
      });
    });
  });
}

/**
 * Toasts (Post-it)
 */
function showSketchToast(message, type = "info") {
  let container = document.querySelector(".sketch-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "sketch-toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `sketch-toast ${type}`;
  toast.setAttribute("role", "status");
  toast.innerHTML = `
    <div class="scotch scotch-sm" style="top:-8px; width:50px; height:16px;"></div>
    <div style="font-family: var(--font-title); font-size: 1.35rem; font-weight:700; margin-bottom: 2px;">
      ✏ Note de bord
    </div>
    <div style="font-family: var(--font-body); font-size: 1.15rem; color: var(--c-graphite);">
      ${message}
    </div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(15px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

/**
 * Légère variation d'angle aléatoire au survol pour les cartes
 */
function initInteractiveCards() {
  const cards = document.querySelectorAll(".card-interactive:not([class*='card-tilt-'])");
  cards.forEach((card, i) => {
    const tilts = ["card-tilt-1", "card-tilt-2", "card-tilt-3", "card-tilt-4"];
    card.classList.add(tilts[i % tilts.length]);
  });
}

window.showSketchToast = showSketchToast;
