const API_URL = "https://resolveai-x3ey.onrender.com/api/v1";

const form = document.getElementById("loginForm");
const errorBox = document.getElementById("loginError");
const loginBtn = document.getElementById("loginBtn");

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    errorBox.textContent = "";
    loginBtn.disabled = true;
    loginBtn.textContent = "Signing in...";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    const formData = new URLSearchParams();
    formData.append("username", email);
    formData.append("password", password);

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Login failed.");
        }

        localStorage.setItem("resolveai_token", result.access_token);
        window.location.href = "index.html";

    } catch (error) {
        errorBox.textContent = error.message === "Failed to fetch"
            ? "Cannot connect to server. Please start the backend."
            : error.message;
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Login to ResolveAI ?";
    }
});

