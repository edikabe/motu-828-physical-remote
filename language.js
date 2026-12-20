(() => {
  const languages = {
    en: ['English', 'Language'], fr: ['Français', 'Langue'],
    es: ['Español', 'Idioma'], de: ['Deutsch', 'Sprache'],
  };
  const key = 'motu.language';
  const supported = code => Object.hasOwn(languages, code);
  function preferredLanguage() {
    const query = new URLSearchParams(location.search).get('lang');
    if (supported(query)) return query;
    try {
      const saved = localStorage.getItem(key);
      if (supported(saved)) return saved;
    } catch {}
    return navigator.languages.map(tag => tag.split('-')[0].toLowerCase()).find(supported) || 'en';
  }

  const lang = preferredLanguage();
  document.documentElement.lang = lang;
  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('language');
    select.setAttribute('aria-label', languages[lang][1]);
    for (const [code, [name]] of Object.entries(languages)) {
      const option = new Option(name, code);
      option.lang = code;
      select.add(option);
    }
    select.value = lang;
    select.onchange = () => {
      const url = new URL(location.href);
      try {
        localStorage.setItem(key, select.value);
        url.searchParams.delete('lang');
      } catch {
        url.searchParams.set('lang', select.value);
      }
      history.replaceState(history.state, '', url.href);
      location.reload();
    };
    window.addEventListener('pageshow', event => {
      if (event.persisted && preferredLanguage() !== lang) location.reload();
    });
  });
})();
