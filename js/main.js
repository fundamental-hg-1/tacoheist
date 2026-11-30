document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const header = document.querySelector(".site-header") || document.querySelector("header");
  const menuSection = document.getElementById("menu");
  const filtersBar = document.getElementById("menu-filters") || document.querySelector(".filters");
  const menuContainer = document.getElementById("menu-container");

  function syncStickyMetrics() {
    if (!header) return;
    const headerHeight = header.getBoundingClientRect().height;
    document.documentElement.style.setProperty("--header-height", headerHeight + "px");

    if (filtersBar) {
      const filtersTop = filtersBar.getBoundingClientRect().top;
      const isStuck = Math.abs(filtersTop - headerHeight) <= 2;
      filtersBar.classList.toggle("is-stuck", isStuck);
    }
  }

  syncStickyMetrics();
  window.addEventListener("scroll", syncStickyMetrics, { passive: true });
  window.addEventListener("resize", syncStickyMetrics, { passive: true });
  window.addEventListener("load", syncStickyMetrics);

  if ("ResizeObserver" in window && header) {
    new ResizeObserver(syncStickyMetrics).observe(header);
  }

  function applyCategoryFilter(filterValue, activeBtn) {
    if (!menuContainer) return;

    if (filtersBar) {
      filtersBar.querySelectorAll("button").forEach((btn) => {
        const isMatch = btn === activeBtn || btn.dataset.filter === filterValue;
        btn.classList.toggle("active", isMatch);
        btn.setAttribute("aria-selected", isMatch ? "true" : "false");
      });
    }

    const isAll = filterValue === "all";
    menuContainer.classList.toggle("is-filtered", !isAll);

    menuContainer.querySelectorAll(".panel").forEach((panel) => {
      const show = isAll || panel.dataset.categoryIndex === filterValue;
      panel.hidden = !show;
    });

    if (activeBtn && activeBtn.scrollIntoView) {
      activeBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }

    if (menuSection) {
      const headerOffset = header ? header.getBoundingClientRect().height : 0;
      const menuTop = menuSection.getBoundingClientRect().top + window.scrollY - headerOffset;
      if (window.scrollY > menuTop + 32) {
        window.scrollTo({ top: menuTop, behavior: "smooth" });
      }
    }

    requestAnimationFrame(syncStickyMetrics);
  }

  // Render Menu Panels & Sticky Category Filter Pills
  const rawMenuData = typeof menuData !== "undefined" ? menuData : window.menuData;

  if (menuContainer && Array.isArray(rawMenuData)) {
    menuContainer.innerHTML = "";
    if (filtersBar) filtersBar.innerHTML = "";

    const validCategories = rawMenuData.filter(
      (catObj) => catObj && typeof catObj.category === "string" && Array.isArray(catObj.items)
    );

    if (filtersBar) {
      const allBtn = document.createElement("button");
      allBtn.type = "button";
      allBtn.className = "active";
      allBtn.dataset.filter = "all";
      allBtn.setAttribute("role", "tab");
      allBtn.setAttribute("aria-selected", "true");
      allBtn.textContent = "ALL ITEMS";
      filtersBar.appendChild(allBtn);
    }

    validCategories.forEach((cat, idx) => {
      const catIndex = String(idx);
      const catNameLower = cat.category.toLowerCase();
      const isSalsa = catNameLower.includes("salsa");
      const isBowl = catNameLower.includes("build your own bowl");

      if (filtersBar) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.filter = catIndex;
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", "false");
        btn.textContent = isSalsa ? "House Salsas" : cat.category;
        filtersBar.appendChild(btn);
      }

      const panel = document.createElement("div");
      panel.className = isSalsa ? "panel salsa" : "panel";
      panel.dataset.categoryIndex = catIndex;

      let html = `
        <div class="panel-header menu-card-header">
          <h3>${escapeHtml(cat.category)}</h3>
          ${cat.price ? `<span class="cat-price menu-price">${escapeHtml(cat.price)}</span>` : ""}
        </div>
      `;

      if (cat.description) {
        html += `<p class="category-desc">${formatMultiline(cat.description)}</p>`;
      }

      cat.items.forEach((item) => {
        if (!item) return;
        if (isSalsa) {
          html += `
            <div class="item salsa-item">
              <div class="menu-card-header"><span class="item-title">${escapeHtml(item.name)}</span>
                ${item.price ? `<span class="salsa-badge menu-price">${escapeHtml(item.price)}</span>` : ""}
              </div>
              ${item.description ? `<p class="desc">${formatMultiline(item.description)}</p>` : ""}
            </div>
          `;
        } else if (isBowl) {
          html += `
            <div class="item bowl-item">
              <div class="menu-card-header"><span class="item-title">${escapeHtml(item.name)}</span>
                ${item.price ? `<span class="bowl-tag menu-price">${escapeHtml(item.price)}</span>` : ""}
              </div>
              ${item.description ? `<p class="desc">${formatMultiline(item.description)}</p>` : ""}
            </div>
          `;
        } else {
          html += `
            <div class="item">
              <div class="menu-card-header"><span class="item-title">${escapeHtml(item.name)}</span>
                <span class="menu-price">${escapeHtml(item.price || "")}</span>
              </div>
              ${item.description ? `<p class="desc">${formatMultiline(item.description)}</p>` : ""}
            </div>
          `;
        }
      });

      panel.innerHTML = html;
      menuContainer.appendChild(panel);
    });

    if (filtersBar) {
      filtersBar.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (!btn || !btn.dataset.filter) return;
        applyCategoryFilter(btn.dataset.filter, btn);
      });
    }
  }
});

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatMultiline(str) {
  return escapeHtml(str).split("\r").join("").split("\n").join("<br>");
}
