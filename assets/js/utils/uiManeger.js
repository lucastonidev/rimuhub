class UIManager {
  constructor() {}

  toast(title, msg, type = "success") {
    const c = document.getElementById("toastContainer");
    const t = document.createElement("div");
    t.className = "toast " + type;
    const icon = type === "success" ? "fa-check" : "fa-xmark";
    t.innerHTML = ` <div class="toast-icon">
        <i class="fa-solid ${icon}"> </i>
      </div>
      <div class="toast-text">
        <div class="toast-title">${title}</div>
        ${msg ? '<div class="toast-msg">' + msg + "</div>" : ""}
      </div>`;
    c.appendChild(t);
    setTimeout(() => {
      t.style.opacity = "0";
      t.style.transform = "translateX(20px)";
      t.style.transition = "all 300ms";
      setTimeout(() => t.remove(), 300);
    }, 4500);
  }

  openMobileMenu() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("mobileOverlay").classList.add("open");
  }

  closeMobileMenu() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("mobileOverlay").classList.remove("open");
  }
}

export default UIManager;
