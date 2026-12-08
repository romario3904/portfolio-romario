// Portfolio JavaScript - TODY Eugène Romario
// Version sans jQuery - Chargement natif des sections

// Remplacement des images introuvables (écoute en phase de capture :
// les événements "error" des images ne remontent pas dans le DOM).
const FALLBACK_IMAGE = 'https://placehold.co/800x500/e2e8f0/3b82f6?text=Image+non+disponible';
document.addEventListener('error', function(e) {
    const img = e.target;
    if (img.tagName === 'IMG' && !img.hasAttribute('data-error-handled')) {
        img.setAttribute('data-error-handled', 'true');
        img.src = FALLBACK_IMAGE;
    }
}, true);

document.addEventListener('DOMContentLoaded', function() {

    // ===== CHARGEMENT DES SECTIONS =====
    // En développement, chaque <div data-section="..."> est rempli via fetch().
    // En production, le build (scripts/build-dist.js) insère déjà le HTML :
    // il n'y a alors plus de placeholder et rien n'est chargé.
    function loadSection(placeholder) {
        const url = placeholder.getAttribute('data-section');
        return fetch(url)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.text();
            })
            .then(html => {
                placeholder.outerHTML = html;
            })
            .catch(error => {
                console.error(`Erreur chargement ${url}:`, error);
                placeholder.innerHTML = '<div class="alert alert-danger m-3">Erreur de chargement de la section. Ouvrez le site via un serveur web (ex. <code>npx serve</code>).</div>';
            });
    }

    const placeholders = Array.from(document.querySelectorAll('[data-section]'));
    Promise.all(placeholders.map(loadSection)).then(initializeAll);

    function initializeAll() {
        const navbar = document.querySelector('.navbar');
        const scrollTopBtn = document.getElementById('scrollTop');
        const pageSections = document.querySelectorAll('section[id]');
        const navLinks = document.querySelectorAll('.nav-link');

        // ===== NAVBAR, BOUTON HAUT DE PAGE, LIEN ACTIF =====
        function handleNavbarScroll() {
            navbar?.classList.toggle('scrolled', window.scrollY > 50);
            scrollTopBtn?.classList.toggle('active', window.scrollY > 300);

            let current = '';
            pageSections.forEach(section => {
                if (window.scrollY >= section.offsetTop - 100) {
                    current = section.getAttribute('id');
                }
            });

            // En bas de page, la dernière section doit être active même si elle est courte
            if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2 && pageSections.length) {
                current = pageSections[pageSections.length - 1].getAttribute('id');
            }

            navLinks.forEach(link => {
                link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
            });
        }

        scrollTopBtn?.addEventListener('click', function() {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        // ===== APPARITION AU SCROLL =====
        function checkVisibility() {
            const windowHeight = window.innerHeight;
            document.querySelectorAll('.fade-in:not([data-reveal-scheduled])').forEach(element => {
                if (element.getBoundingClientRect().top < windowHeight - 100) {
                    // Délai optionnel (data-delay en ms) pour échelonner l'apparition
                    element.setAttribute('data-reveal-scheduled', 'true');
                    const delay = parseInt(element.dataset.delay, 10) || 0;
                    setTimeout(() => element.classList.add('visible'), delay);
                }
            });
        }

        // ===== DÉFILEMENT FLUIDE VERS LES ANCRES =====
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                const targetId = this.getAttribute('href');
                if (targetId === '#') return;

                const targetElement = document.querySelector(targetId);
                if (!targetElement) return;

                e.preventDefault();
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });

                // Mettre en surbrillance uniquement le lien du menu correspondant à la cible
                // (et non le bouton cliqué, ex. "Voir mes projets")
                navLinks.forEach(link => {
                    link.classList.toggle('active', link.getAttribute('href') === targetId);
                });

                // Refermer le menu mobile s'il est ouvert
                const navbarCollapse = document.getElementById('navbarNav');
                if (navbarCollapse?.classList.contains('show') && typeof bootstrap !== 'undefined') {
                    bootstrap.Collapse.getOrCreateInstance(navbarCollapse, { toggle: false }).hide();
                }
            });
        });

        // ===== FORMULAIRE DE CONTACT (Formspree) =====
        const contactForm = document.getElementById('contactForm');
        if (contactForm) {
            contactForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const submitBtn = document.getElementById('submitBtn');
                const originalBtnText = submitBtn.innerHTML;

                const fields = [
                    { el: document.getElementById('name'), valid: v => v.trim() !== '' },
                    { el: document.getElementById('email'), valid: validateEmail },
                    { el: document.getElementById('subject'), valid: v => v.trim() !== '' },
                    { el: document.getElementById('message'), valid: v => v.trim() !== '' }
                ];

                let isValid = true;
                fields.forEach(({ el, valid }) => {
                    if (!el) return;
                    const ok = valid(el.value);
                    el.classList.toggle('is-invalid', !ok);
                    if (!ok) isValid = false;
                });

                if (!isValid) {
                    showAlert('Veuillez remplir tous les champs correctement.', 'danger');
                    return;
                }

                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Envoi en cours...';

                fetch(contactForm.action, {
                    method: 'POST',
                    body: new FormData(contactForm),
                    headers: { 'Accept': 'application/json' }
                })
                .then(response => {
                    if (response.ok) {
                        showAlert('Votre message a été envoyé avec succès ! Je vous répondrai dans les plus brefs délais.', 'success');
                        contactForm.reset();
                    } else {
                        showAlert('Une erreur est survenue. Veuillez réessayer.', 'danger');
                    }
                })
                .catch(() => {
                    showAlert('Une erreur est survenue. Veuillez réessayer.', 'danger');
                })
                .finally(() => {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnText;
                });
            });
        }

        function validateEmail(email) {
            return /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/.test(email);
        }

        function showAlert(message, type = 'success') {
            document.querySelectorAll('.alert-message').forEach(alert => alert.remove());

            const alertDiv = document.createElement('div');
            alertDiv.className = `alert-message alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show`;
            alertDiv.setAttribute('role', type === 'success' ? 'status' : 'alert');
            alertDiv.innerHTML = `
                <strong>${type === 'success' ? '✓ Succès !' : '⚠ Erreur !'}</strong> ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Fermer"></button>
            `;

            document.body.appendChild(alertDiv);

            setTimeout(() => {
                if (alertDiv.parentNode) alertDiv.remove();
            }, 3000);
        }

        // ===== ÉCOUTEURS DE SCROLL (limités à une exécution par frame) =====
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                handleNavbarScroll();
                checkVisibility();
                ticking = false;
            });
        }, { passive: true });
        window.addEventListener('resize', checkVisibility);
        window.addEventListener('load', checkVisibility);

        // Appels initiaux
        handleNavbarScroll();
        checkVisibility();
    }
});
