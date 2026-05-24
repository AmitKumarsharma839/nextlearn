const loginFormPage = document.getElementById("loginForm");
const loginEmailInputPage = document.getElementById("loginEmail");
const loginPasswordInputPage = document.getElementById("loginPassword");
const loginMsg = document.getElementById("loginMsg");

function showLoginError(text) {
  if (!loginMsg) return;
  loginMsg.innerText = text;
  loginMsg.classList.add("show");
}

function clearLoginError() {
  if (!loginMsg) return;
  loginMsg.innerText = "";
  loginMsg.classList.remove("show");
}

document.querySelectorAll(".show-password").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.target);
    if (!input) return;
    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    button.innerText = isPassword ? "Hide" : "Show";
  });
});

if (loginFormPage) {
  loginFormPage.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearLoginError();

    const payload = {
      email: loginEmailInputPage.value.trim(),
      password: loginPasswordInputPage.value
    };

    try {
      const res = await fetch("http://localhost:5000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        showLoginError(data.message || "Login failed.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("userName", data.user.name);
      localStorage.setItem("hashedPassword", data.hashedPassword || "");
      console.log("Hashed password stored in localStorage:", data.hashedPassword || "");

      // Redirect to member dashboard page
      window.location.href = "member.html";
    } catch (err) {
      console.error(err);
      showLoginError("Could not connect to backend.");
    }
  });
}
