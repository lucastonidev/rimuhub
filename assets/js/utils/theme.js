class Theme {
  constructor() {
    this.currentTheme = 'dark';
  }

  toggleTheme() {
    const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    this.currentTheme = newTheme;
  }

  loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      document.documentElement.setAttribute('data-theme', savedTheme);
      this.currentTheme = savedTheme;
    }
  }

  init() {
    const toggleButton = document.querySelector('[data-theme-toggle]');
    if (toggleButton) {
      toggleButton.addEventListener('click', () => this.toggleTheme());
    }
    this.loadTheme();
  }
}

export default Theme;
