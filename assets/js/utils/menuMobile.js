class MenuMobile {
  constructor() {}

  openMobileMenu() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('mobileOverlay').classList.add('open');
  }

  closeMobileMenu() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('mobileOverlay').classList.remove('open');
  }

  init() {
    document.getElementById('mobileMenuButton').addEventListener('click', () => this.openMobileMenu());
    document.getElementById('mobileOverlay').addEventListener('click', () => this.closeMobileMenu());
  }
}

export default MenuMobile;
