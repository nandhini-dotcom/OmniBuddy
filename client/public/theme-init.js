// Applies the saved theme BEFORE the page draws, so it never flashes white.
// This is a separate file because the production security policy does not allow inline scripts.
(function () {
  try {
    var saved = localStorage.getItem("omnibuddy-theme");
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = saved || (prefersDark ? "dark" : "light");
    if (theme === "dark") document.documentElement.classList.add("dark");
  } catch (e) {}
})();