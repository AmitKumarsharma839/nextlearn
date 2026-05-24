const adminLoginForm = document.getElementById("adminLoginForm");
const adminIdInput = document.getElementById("adminId");
const adminPasswordInput = document.getElementById("adminPassword");
const adminMsg = document.getElementById("adminMsg");
const adminDashboard = document.getElementById("adminDashboard");
const adminSearchInput = document.getElementById("adminSearchInput");
const adminSearchBtn = document.getElementById("adminSearchBtn");
const adminRefreshBtn = document.getElementById("adminRefreshBtn");
const adminDeleteBtn = document.getElementById("adminDeleteBtn");
const adminLogoutBtn = document.getElementById("adminLogoutBtn");
const adminUserCount = document.getElementById("adminUserCount");
const adminUserTableBody = document.getElementById("adminUserTableBody");

let adminUsers = [];
let selectedAdminEmail = null;
let adminToken = localStorage.getItem("adminToken") || null;

function showAdminError(text) {
    adminMsg.innerText = text;
    adminMsg.classList.add("show");
}

function clearAdminError() {
    adminMsg.innerText = "";
    adminMsg.classList.remove("show");
}

function renderAdminRows(list) {
    adminUserTableBody.innerHTML = "";
    list.forEach((user, index) => {
        adminUserTableBody.innerHTML += `
            <tr data-email="${user.email}" class="user-row">
                <td>${index + 1}</td>
                <td>${user.name}</td>
                <td>${user.email}</td>
                <td>${new Date(user.receivedAt).toLocaleString() || "-"}</td>
            </tr>
        `;
    });
}

function clearAdminSelection() {
    selectedAdminEmail = null;
    Array.from(adminUserTableBody.querySelectorAll("tr.selected")).forEach((row) => {
        row.classList.remove("selected");
    });
}

function setAdminSelection(email) {
    clearAdminSelection();
    selectedAdminEmail = email;
    const row = adminUserTableBody.querySelector(`tr[data-email="${CSS.escape(email)}"]`);
    if (row) {
        row.classList.add("selected");
    }
}

function filterAdminUsers(query) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
        return adminUsers;
    }

    return adminUsers.filter((user) => {
        return user.name.toLowerCase().includes(normalized) || user.email.toLowerCase().includes(normalized);
    });
}

async function fetchAdminUsers() {
    if (!adminToken) {
        showAdminError("Admin is not logged in.");
        return;
    }

    try {
        const res = await fetch("http://localhost:5000/admin/submissions", {
            headers: {
                Authorization: `Bearer ${adminToken}`
            }
        });
        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || "Unable to load admin users.");
        }

        adminUsers = data.data || [];
        adminUserCount.innerText = adminUsers.length;
        renderAdminRows(adminUsers);
        clearAdminSelection();
    } catch (error) {
        console.error(error);
        showAdminError(error.message || "Cannot fetch admin users.");
    }
}

async function deleteAdminUser(email) {
    try {
        const res = await fetch(`http://localhost:5000/submissions?email=${encodeURIComponent(email)}`, {
            method: "DELETE"
        });
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.message || "Could not delete user.");
        }

        adminUsers = adminUsers.filter((user) => user.email.toLowerCase() !== email.toLowerCase());
        adminUserCount.innerText = adminUsers.length;
        renderAdminRows(adminUsers);
        clearAdminSelection();
        alert(data.message);
    } catch (error) {
        console.error(error);
        showAdminError(error.message || "Unable to delete user.");
    }
}

function showDashboard() {
    document.getElementById("admin-login-section").style.display = "none";
    adminDashboard.style.display = "block";
    clearAdminError();
    fetchAdminUsers();
}

function logoutAdmin() {
    adminToken = null;
    localStorage.removeItem("adminToken");
    document.getElementById("admin-login-section").style.display = "block";
    adminDashboard.style.display = "none";
    adminUserTableBody.innerHTML = "";
    adminUserCount.innerText = "0";
    clearAdminError();
}

adminLoginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAdminError();

    const payload = {
        id: adminIdInput.value.trim(),
        password: adminPasswordInput.value
    };

    try {
        const res = await fetch("http://localhost:5000/admin-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) {
            showAdminError(data.message || "Admin login failed.");
            return;
        }

        adminToken = data.token;
        localStorage.setItem("adminToken", adminToken);
        showDashboard();
    } catch (error) {
        console.error(error);
        showAdminError("Could not connect to backend.");
    }
});

adminSearchBtn.addEventListener("click", () => {
    const filtered = filterAdminUsers(adminSearchInput.value);
    renderAdminRows(filtered);
    adminUserCount.innerText = filtered.length;
});

adminRefreshBtn.addEventListener("click", () => {
    adminSearchInput.value = "";
    fetchAdminUsers();
});

adminDeleteBtn.addEventListener("click", () => {
    if (!selectedAdminEmail) {
        alert("Please select a user row before deleting.");
        return;
    }

    if (confirm(`Delete user with email ${selectedAdminEmail}?`)) {
        deleteAdminUser(selectedAdminEmail);
    }
});

adminLogoutBtn.addEventListener("click", () => {
    logoutAdmin();
});

adminUserTableBody.addEventListener("click", (event) => {
    const row = event.target.closest("tr[data-email]");
    if (!row) {
        return;
    }
    setAdminSelection(row.dataset.email);
});

if (adminToken) {
    showDashboard();
}
