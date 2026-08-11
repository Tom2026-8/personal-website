(() => {
  const header = document.querySelector("[data-site-header]");
  const navigationLinks = [...document.querySelectorAll('.main-navigation a[href^="#"]')];
  const sections = navigationLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  const modalTriggers = [...document.querySelectorAll("[data-modal-target]")];
  const modals = new Map(
    [...document.querySelectorAll("[data-modal]")].map((modal) => [modal.dataset.modal, modal])
  );
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let activeModal = null;
  let lastTrigger = null;
  let scrollQueued = false;

  const setHeaderState = () => {
    header?.classList.toggle("is-scrolled", window.scrollY > 8);
    scrollQueued = false;
  };

  const queueHeaderState = () => {
    if (!scrollQueued) {
      scrollQueued = true;
      window.requestAnimationFrame(setHeaderState);
    }
  };

  const setActiveNavigation = (sectionId) => {
    navigationLinks.forEach((link) => {
      const isCurrent = link.getAttribute("href") === `#${sectionId}`;
      link.classList.toggle("is-active", isCurrent);
      if (isCurrent) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const closeModal = (modal = activeModal) => {
    if (!modal) return;

    modal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    activeModal = null;

    window.setTimeout(() => {
      if (!modal.classList.contains("is-open")) {
        modal.hidden = true;
        modal.setAttribute("aria-hidden", "true");
      }
    }, reduceMotion ? 0 : 220);

    lastTrigger?.focus();
  };

  const openModal = (trigger) => {
    const modal = modals.get(trigger.dataset.modalTarget);
    if (!modal) return;

    if (activeModal && activeModal !== modal) {
      activeModal.hidden = true;
      activeModal.classList.remove("is-open");
    }

    lastTrigger = trigger;
    activeModal = modal;
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    window.requestAnimationFrame(() => {
      modal.classList.add("is-open");
      modal.querySelector("[data-modal-close]")?.focus();
    });
  };

  modalTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => openModal(trigger));
    trigger.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openModal(trigger);
      }
    });
  });

  modals.forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal || event.target.closest("[data-modal-close]")) {
        closeModal(modal);
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
    }
  });

  if (header) {
    setHeaderState();
    window.addEventListener("scroll", queueHeaderState, { passive: true });
  }

  if ("IntersectionObserver" in window) {
    const activeSectionObserver = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => second.intersectionRatio - first.intersectionRatio);

        if (visibleEntries[0]) {
          setActiveNavigation(visibleEntries[0].target.id);
        }
      },
      { rootMargin: "-24% 0px -62% 0px", threshold: [0.05, 0.25, 0.5] }
    );

    sections.forEach((section) => activeSectionObserver.observe(section));
  }

  const revealElements = [...document.querySelectorAll("[data-reveal]")];
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-revealed"));
  } else {
    const groupCounts = new Map();
    revealElements.forEach((element) => {
      const group = element.parentElement;
      const position = groupCounts.get(group) ?? 0;
      groupCounts.set(group, position + 1);
      element.style.setProperty("--reveal-delay", `${Math.min(position, 4) * 90}ms`);
      element.classList.add("reveal-pending");
    });

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove("reveal-pending");
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
    );

    window.requestAnimationFrame(() => {
      revealElements.forEach((element) => revealObserver.observe(element));
    });
  }
})();
