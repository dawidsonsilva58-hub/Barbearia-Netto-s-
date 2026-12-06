// =========================================
// SCRIPT DA BARBEARIA NETTOS
// =========================================

document.addEventListener("DOMContentLoaded", () => {
  // Inicializa os ícones Lucide
  if (window.lucide) {
    lucide.createIcons();
  }

  // Efeito de rolagem suave para links internos
  const internalLinks = document.querySelectorAll('a[href^="#"]');
  
  internalLinks.forEach(link => {
    link.addEventListener("click", function(e) {
      const targetId = this.getAttribute("href");
      if (targetId === "#") return;
      
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({
          behavior: "smooth"
        });
      }
    });
  });
});