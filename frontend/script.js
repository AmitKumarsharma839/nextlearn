const loginForm = document.getElementById("loginForm");
const loginEmailInput = document.getElementById("loginEmail");
const loginPasswordInput = document.getElementById("loginPassword");

const signupForm = document.getElementById("signupForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirm_password");
const welcomeMessage = document.getElementById("welcomeMessage");

const message = document.getElementById("msg");

const mainNav = document.getElementById("mainNav");
const userWelcomeDiv = document.getElementById("userWelcome");

console.log("signupForm found:", !!signupForm);
const userModal = document.getElementById("userModal");
const closeModal = document.getElementById("closeModel");
const userCountText = document.getElementById("usercount");
const userTableBody = document.getElementById("userTableBody");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const refreshBtn = document.getElementById("refreshBtn");
const deleteBtn = document.getElementById("deleteBtn");

let users = [];
let selectedEmail = null;
let totalUsers = 1;
let currentUser = 0;

window.addEventListener("load", () => {
    const requestedUsers = parseInt(prompt("How many members will fill the form?"), 10);

    if (Number.isInteger(requestedUsers) && requestedUsers > 0) {
        totalUsers = requestedUsers;
    } else {
        alert("Invalid number. The form will accept 1 member.");
    }
    renderAuthNav();
});

function renderAuthNav() {
    const userName = localStorage.getItem("userName");
    if (!mainNav) return;

    if (userName) {
        mainNav.innerHTML = `\n            <li><a href="#">${userName}</a></li>\n            <li><a href="#" id="logoutLink">Logout</a></li>\n        `;
        showWelcomeBanner(userName);
    } else {
        mainNav.innerHTML = `\n            <li><a href="#home">Home</a></li>\n            <li><a href="#about">About</a></li>\n            <li><a href="#contact">Contact</a></li>\n            <li><a href="#signup">Signup</a></li>\n            <li><a href="login.html">Login</a></li>\n            <li><a href="admin.html">Admin</a></li>\n        `;
        hideWelcomeBanner();
    }
}

function showWelcomeBanner(name) {
    if (!userWelcomeDiv) return;
    userWelcomeDiv.innerHTML = `<h3>Welcome, ${name}!</h3><p>You have successfully logged in.</p>`;
    userWelcomeDiv.style.display = "block";
}

function hideWelcomeBanner() {
    if (!userWelcomeDiv) return;
    userWelcomeDiv.innerHTML = "";
    userWelcomeDiv.style.display = "none";
}

if (mainNav) {
    mainNav.addEventListener("click", (e) => {
        if (!e.target) return;
        if (e.target.id === "logoutLink") {
            localStorage.removeItem("userName");
            localStorage.removeItem("token");
            renderAuthNav();
            alert("You have been logged out.");
        }
    });
}

function showError(text) {
    message.innerText = text;
    message.classList.add("show");
}

function clearError() {
    message.innerText = "";
    message.classList.remove("show");
}

function renderUserRows(list) {
    userTableBody.innerHTML = "";

    list.forEach((user, index) => {
        userTableBody.innerHTML += `
            <tr data-email="${user.email}" class="user-row">
                <td>${index + 1}</td>
                <td>${user.name}</td>
                <td>${user.email}</td>
            </tr>
        `;
    });
}

function clearSelection() {
    selectedEmail = null;
    Array.from(userTableBody.querySelectorAll("tr.selected")).forEach((row) => {
        row.classList.remove("selected");
    });
}

function setSelection(email) {
    clearSelection();
    selectedEmail = email;
    const row = userTableBody.querySelector(`tr[data-email="${CSS.escape(email)}"]`);
    if (row) {
        row.classList.add("selected");
    }
}

function showUsers(list = users) {
    renderUserRows(list);
    clearSelection();
    userCountText.innerText = list.length;
    userModal.style.display = "block";
    welcomeMessage.classList.add("show");
}

async function refreshUsers() {
    try {
        const res = await fetch("http://localhost:5000/submissions");
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || "Could not load users.");
        }

        users = data.data || [];
        showUsers(users);
    } catch (error) {
        console.error(error);
        showError("Unable to refresh users from the server.");
    }
}

function filterUsers(query) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
        return users;
    }

    return users.filter((user) => {
        return user.name.toLowerCase().includes(normalized) ||
            user.email.toLowerCase().includes(normalized);
    });
}

async function deleteUser(email) {
    try {
        const res = await fetch(`http://localhost:5000/submissions?email=${encodeURIComponent(email)}`, {
            method: "DELETE"
        });

        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.message || "Could not delete user.");
        }

        users = users.filter((user) => user.email.toLowerCase() !== email.toLowerCase());
        const filtered = filterUsers(searchInput.value);
        showUsers(filtered);
        alert(data.message);
    } catch (error) {
        console.error(error);
        showError("Unable to delete user.");
    }
}

searchBtn.addEventListener("click", () => {
    const filtered = filterUsers(searchInput.value);
    showUsers(filtered);
});

refreshBtn.addEventListener("click", () => {
    searchInput.value = "";
    refreshUsers();
});

deleteBtn.addEventListener("click", () => {
    if (!selectedEmail) {
        alert("Please select a user row before deleting.");
        return;
    }

    if (confirm(`Delete user with email ${selectedEmail}?`)) {
        deleteUser(selectedEmail);
    }
});

userTableBody.addEventListener("click", (event) => {
    const row = event.target.closest("tr[data-email]");
    if (!row) {
        return;
    }

    setSelection(row.dataset.email);
});

document.querySelectorAll(".show-password").forEach((button) => {
    button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.target);
        const isPassword = input.type === "password";

        input.type = isPassword ? "text" : "password";
        button.innerText = isPassword ? "Hide" : "Show";
    });
});

document.querySelectorAll("[data-url]").forEach((card) => {
    card.addEventListener("click", () => {
        window.location.href = card.dataset.url;
    });
});

signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    console.log("Signup form submit triggered");
    clearError();

    const formData = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        password: passwordInput.value,
        confirm_password: confirmPasswordInput.value
    };

    if (formData.password !== formData.confirm_password) {
        showError("Password and confirm password do not match.");
        return;
    }

    try {
        const submitUrl = window.location.port === "5000" ? "/submit" : "http://localhost:5000/submit";
        const res = await fetch(submitUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(formData)
        });

        const data = await res.json();

        if (!res.ok) {
            showError(data.message || "Backend did not accept the form data.");
            return;
        }

        console.log("Response from server:", data);

        users.push({ name: formData.name, email: formData.email });
        currentUser++;
        signupForm.reset();

        if (currentUser < totalUsers) {
            alert(`Enter details for user ${currentUser + 1}`);
            return;
        }

        await refreshUsers();
    } catch (error) {
        console.error("Error:", error);
        showError("Could not connect to backend. Open the page from http://localhost:5000");
    }
});

if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearError();

        const formData = {
            email: loginEmailInput.value.trim(),
            password: loginPasswordInput.value
        };

        try {
            const loginUrl = window.location.port === "5000" ? "/login" : "http://localhost:5000/login";
            const res = await fetch(loginUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData)
            });

            const data = await res.json();

            if (!res.ok) {
                showError(data.message || "Login failed.");
                return;
            }

            console.log("Login successful, token:", data.token);
            localStorage.setItem("token", data.token);
            localStorage.setItem("userName", data.user.name);

            // If login was triggered from the dedicated login page, redirect to member dashboard
            if (window.location.pathname.endsWith("login.html") || window.location.pathname.endsWith("/login.html")) {
                window.location.href = "member.html";
            } else {
                renderAuthNav();
            }

            loginForm.reset();
        } catch (error) {
            console.error("Error:", error);
            showError("Could not connect to backend. Open the page from http://localhost:5000");
        }
    });
}

closeModal.addEventListener("click", () => {
    userModal.style.display = "none";
});

window.addEventListener("click", (e) => {
    if (e.target === userModal) {
        userModal.style.display = "none";
    }
});
