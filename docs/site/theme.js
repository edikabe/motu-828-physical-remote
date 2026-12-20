const root = document.documentElement;
const themeKey = 'motu.theme';

function applyTheme(theme) {
  root.dataset.theme = theme;
  const button = document.getElementById('theme');
  if (button) button.textContent = theme === 'dark' ? '☀ Mode clair' : '☾ Mode sombre';
}

function restoreTheme() {
  let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try { theme = localStorage.getItem(themeKey) || theme; } catch {}
  applyTheme(theme);
}

restoreTheme();
window.addEventListener('pageshow', restoreTheme);
window.addEventListener('storage', event => {
  if (event.key === themeKey) restoreTheme();
});
document.addEventListener('DOMContentLoaded', () => {
  const button = document.getElementById('theme');
  applyTheme(root.dataset.theme);
  button.onclick = () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    try { localStorage.setItem(themeKey, theme); } catch {}
  };
});
