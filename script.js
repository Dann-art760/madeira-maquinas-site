const themeToggle = document.getElementById("themeToggle");
const body = document.body;
const authModal = document.getElementById("authModal");
const openModalBtn = document.getElementById("openModalBtn");
const closeAuthBtn = document.getElementById("closeAuth");
const userBadge = document.getElementById("userBadge");
const authTabs = document.querySelectorAll(".auth-tab");
const authForms = document.querySelectorAll(".auth-form");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const loginMessage = document.getElementById("loginMessage");
const registerMessage = document.getElementById("registerMessage");
const apiBase = window.location.protocol === "file:" || window.location.hostname === "localhost"
  ? "http://localhost:3000"
  : "";

async function requestJson(url, options = {}) {
  try {
    const response = await fetch(url, options);
    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json") ? await response.json() : { message: await response.text() };

    if (!response.ok) {
      throw new Error(payload.message || "Erro ao conectar com o servidor.");
    }

    return payload;
  } catch (error) {
    return { success: false, message: error.message || "Não foi possível conectar ao servidor." };
  }
}

const storedTheme = localStorage.getItem("woodTheme") || "light";
body.setAttribute("data-theme", storedTheme);
themeToggle.textContent = storedTheme === "dark" ? "☀️" : "🌙";

function setTheme(theme) {
  body.setAttribute("data-theme", theme);
  localStorage.setItem("woodTheme", theme);
  themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
}

themeToggle.addEventListener("click", () => {
  const nextTheme = body.getAttribute("data-theme") === "dark" ? "light" : "dark";
  setTheme(nextTheme);
});

function openModal() {
  authModal.classList.remove("hidden");
  authModal.setAttribute("aria-hidden", "false");
  authModal.style.display = "grid";
}

function closeModal() {
  authModal.classList.add("hidden");
  authModal.setAttribute("aria-hidden", "true");
  authModal.style.display = "none";
}

function showLoginForm() {
  authTabs.forEach((item) => item.classList.remove("active"));
  authForms.forEach((form) => form.classList.remove("active"));
  document.querySelector('.auth-tab[data-tab="login"]').classList.add("active");
  document.getElementById("loginForm").classList.add("active");
  openModal();
}

function showRegisterForm() {
  authTabs.forEach((item) => item.classList.remove("active"));
  authForms.forEach((form) => form.classList.remove("active"));
  document.querySelector('.auth-tab[data-tab="register"]').classList.add("active");
  document.getElementById("registerForm").classList.add("active");
  openModal();
}

closeAuthBtn.addEventListener("click", closeModal);
authModal.addEventListener("click", (event) => {
  if (event.target === authModal) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal();
  }
});

authTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    authTabs.forEach((item) => item.classList.remove("active"));
    authForms.forEach((form) => form.classList.remove("active"));
    tab.classList.add("active");
    const target = tab.dataset.tab;
    document.getElementById(`${target}Form`).classList.add("active");
  });
});

function updateUserState(user) {
  if (!user) {
    userBadge.classList.add("hidden");
    return;
  }

  userBadge.textContent = `Olá, ${user.name}`;
  userBadge.classList.remove("hidden");
}

const currentUser = JSON.parse(localStorage.getItem("woodCurrentUser") || "null");
updateUserState(currentUser);

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.getElementById("registerName").value.trim();
  const email = document.getElementById("registerEmail").value.trim();
  const password = document.getElementById("registerPassword").value;

  const result = await requestJson(`${apiBase}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  });

  registerMessage.textContent = result.message;

  if (result.success) {
    localStorage.setItem("woodCurrentUser", JSON.stringify({ name, email }));
    updateUserState({ name, email });
    closeModal();
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const result = await requestJson(`${apiBase}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  loginMessage.textContent = result.message;

  if (result.success) {
    localStorage.setItem("woodCurrentUser", JSON.stringify(result.user));
    updateUserState(result.user);
    closeModal();
  }
});

openModalBtn.addEventListener("click", () => {
  showLoginForm();
});
