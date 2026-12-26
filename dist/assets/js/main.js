(function () {
    const header = document.querySelector("[data-site-header]");
    const navToggle = document.querySelector(".nav-toggle");
    const navMenu = document.querySelector("[data-nav-menu]");

    function syncHeader() {
        if (!header) return;
        const hasImageHero = Boolean(document.querySelector(".hero"));
        header.classList.toggle("is-scrolled", !hasImageHero || window.scrollY > 8);
    }

    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });

    if (navToggle && navMenu) {
        navToggle.addEventListener("click", () => {
            const isOpen = navMenu.classList.toggle("is-open");
            navToggle.setAttribute("aria-expanded", String(isOpen));
            navToggle.setAttribute("aria-label", isOpen ? "Zavřít menu" : "Otevřít menu");
            document.body.classList.toggle("nav-open", isOpen);
        });

        navMenu.addEventListener("click", (event) => {
            const link = event.target.closest("a");
            if (!link) return;
            navMenu.classList.remove("is-open");
            navToggle.setAttribute("aria-expanded", "false");
            navToggle.setAttribute("aria-label", "Otevřít menu");
            document.body.classList.remove("nav-open");
        });
    }

    if (window.lucide) {
        window.lucide.createIcons();
    }

    // Rezervační formulář běží v rámu ze systému kempu. Posílá jen svou výšku a místo, kam odrolovat.
    const bookingFrame = document.querySelector("[data-booking-frame]");

    if (bookingFrame) {
        const bookingOrigin = new URL(bookingFrame.src).origin;

        window.addEventListener("message", (event) => {
            if (event.origin !== bookingOrigin || event.source !== bookingFrame.contentWindow || event.data?.freestar !== "rezervace") return;
            const { height, top } = event.data;

            if (Number.isFinite(height)) {
                bookingFrame.style.height = `${Math.min(Math.max(height, 200), 6000)}px`;
            }

            if (Number.isFinite(top)) {
                const offset = (header ? header.offsetHeight : 0) + 16;
                window.scrollTo({ top: bookingFrame.getBoundingClientRect().top + window.scrollY + top - offset });
            }
        });

        // Formulář se mohl načíst dřív než tento skript.
        bookingFrame.contentWindow.postMessage({ freestar: "vyska" }, "*");
    }

    const revealItems = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        revealItems.forEach((item) => observer.observe(item));
    } else {
        revealItems.forEach((item) => item.classList.add("is-visible"));
    }

    const counters = document.querySelectorAll("[data-count-to]");

    function animateCounter(counter) {
        const target = Number(counter.dataset.countTo || 0);
        const suffix = counter.dataset.countSuffix || "";
        const duration = 2000;
        const startTime = performance.now();

        function tick(now) {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 4);
            counter.textContent = `${Math.round(target * eased)}${suffix}`;

            if (progress < 1) {
                requestAnimationFrame(tick);
            }
        }

        requestAnimationFrame(tick);
    }

    if (counters.length) {
        if ("IntersectionObserver" in window) {
            const counterObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        counterObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.45 });

            counters.forEach((counter) => counterObserver.observe(counter));
        } else {
            counters.forEach((counter) => {
                counter.textContent = `${Number(counter.dataset.countTo || 0)}${counter.dataset.countSuffix || ""}`;
            });
        }
    }

    const form = document.getElementById("contact-form");
    const status = document.getElementById("form-status");

    if (form && status) {
        const button = form.querySelector('button[type="submit"]');

        form.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!form.checkValidity()) {
                form.reportValidity();
                status.textContent = "Zkontrolujte prosím povinná pole.";
                return;
            }

            button.disabled = true;
            status.textContent = "Odesílám zprávu...";

            try {
                const response = await fetch("https://freestarbookingsystem.vercel.app/api/public/dotaz", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(Object.fromEntries(new FormData(form)))
                });
                const result = await response.json().catch(() => ({}));

                if (response.ok) {
                    form.reset();
                    status.textContent = "Děkujeme, zprávu máme. Brzy se vám ozveme.";
                } else if (response.status < 500 && result.error) {
                    status.textContent = result.error;
                } else {
                    throw new Error(String(response.status));
                }
            } catch {
                status.textContent = "Zprávu se nepodařilo odeslat. Napište nám prosím na autocamp@freestar.cz nebo zavolejte na 776 230 887.";
            } finally {
                button.disabled = false;
            }
        });
    }
})();
