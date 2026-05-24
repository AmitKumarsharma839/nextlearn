const memberNav = document.getElementById("memberNav");
const memberWelcome = document.getElementById("memberWelcome");

function renderMemberNav() {
  const name = localStorage.getItem("userName");
  if (!memberNav) return;

  if (!name) {
    window.location.href = "login.html";
    return;
  }

  memberNav.innerHTML = `\n      <li><a href="#">${name}</a></li>\n      <li><a href="#" id="memberLogout">Logout</a></li>\n    `;
  memberWelcome.innerHTML = `<h3>Welcome, ${name}!</h3><p>You have successfully logged in.</p>`;
  memberWelcome.style.display = "block";

  const logoutLink = document.getElementById("memberLogout");
  if (logoutLink) {
    logoutLink.addEventListener("click", (e) => {
      e.preventDefault();
      localStorage.removeItem("userName");
      localStorage.removeItem("token");
      localStorage.removeItem("hashedPassword");
      window.location.href = "index.html";
    });
  }
}

renderMemberNav();
