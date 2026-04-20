class theme {
  constructor() {
    this.currentTheme = "dark";
  }

  toggleTheme() {
    const newTheme = this.currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
    this.currentTheme = newTheme;
  }

  loadTheme() {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme) {
      document.documentElement.setAttribute("data-theme", savedTheme);
      this.currentTheme = savedTheme;
    }
  }
 
  init(){
    const theme = document.querySelector('[data-theme-toggle]');
    theme.addEventListener('click', () => {
      this.toggleTheme();
    });
    this.loadTheme();
  }
}

export default theme;