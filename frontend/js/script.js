const API = "https://resolveai-x3ey.onrender.com/api/v1";
const token = localStorage.getItem("resolveai_token");
const $ = (id) => document.getElementById(id);

function notify(message) {
    let box = $("notification");
    if (!box) {
        alert(message);
        return;
    }
    box.textContent = message;
    box.classList.add("show");
    setTimeout(() => box.classList.remove("show"), 3000);
}

async function apiRequest(endpoint, options = {}) {
    const headers = {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`
    };

    if (options.body && !(options.body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API}${endpoint}`, {
        ...options,
        headers
    });

    if (response.status === 401) {
        localStorage.removeItem("resolveai_token");
        notify("Session expired. Please login again.");
        throw new Error("Unauthorized");
    }

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `API Error: ${response.status}`);
    }

    if (response.status === 204) return null;
    return response.json();
}

function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function addChatMessage(message, sender = "assistant") {
    const chatMessages = $("chatMessages");
    if (!chatMessages) return;

    const messageBox = document.createElement("div");
    messageBox.className = sender === "user"
        ? "user-chat-message"
        : "assistant-chat-message";

    const text = document.createElement("div");
    text.textContent = message;
    messageBox.appendChild(text);
    chatMessages.appendChild(messageBox);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return messageBox;
}

async function loadUser() {
    const user = await apiRequest("/auth/me");
    const name = user.full_name || "User";

    if ($("sidebarUser")) $("sidebarUser").textContent = name;
    if ($("welcomeName")) $("welcomeName").textContent = name + "!";
}

async function loadDashboard() {
    const stats = await apiRequest("/dashboard/stats");

    $("totalTickets").textContent = stats.total_tickets;
    $("resolvedTickets").textContent = stats.resolved_tickets;
    $("pendingTickets").textContent =
        stats.open_tickets + stats.in_progress_tickets;

    const total = stats.total_tickets || 0;
    const categories = stats.category_breakdown || [];

    $("categoryTotal").textContent = total;

    const colors = ["#7c5cff", "#22c55e", "#f59e0b", "#06b6d4", "#ec4899", "#8b5cf6"];

    $("categoryBreakdown").innerHTML = categories.length
        ? categories.map((item, index) => {
            const percent = total ? (item.count / total * 100).toFixed(1) : 0;
            return `<p class="dynamic-category">
                <span><i style="background:${colors[index % colors.length]}"></i>${safeText(item.category)}</span>
                <strong>${item.count} (${percent}%)</strong>
            </p>`;
        }).join("")
        : "<p>No ticket categories yet.</p>";

    const donut = document.querySelector(".donut");
    if (donut) {
        let current = 0;
        const segments = categories.map((item, index) => {
            const start = current;
            current += total ? item.count / total * 100 : 0;
            return `${colors[index % colors.length]} ${start}% ${current}%`;
        });

        donut.style.background = total
            ? `conic-gradient(${segments.join(", ")})`
            : "#293247";
    }

    const chart = document.querySelector(".chart-placeholder");
    if (chart) {
        const statuses = [
            { name: "Open", count: stats.open_tickets, color: "#f59e0b" },
            { name: "In Progress", count: stats.in_progress_tickets, color: "#7c5cff" },
            { name: "Resolved", count: stats.resolved_tickets, color: "#22c55e" }
        ];

        chart.innerHTML = `<div class="status-chart">
            ${statuses.map(item => {
                const percent = total ? item.count / total * 100 : 0;
                return `<div class="status-chart-row">
                    <div class="status-chart-label">
                        <span>${item.name}</span>
                        <strong>${item.count}</strong>
                    </div>
                    <div class="status-chart-track">
                        <div class="status-chart-fill" style="width:${percent}%;background:${item.color}"></div>
                    </div>
                </div>`;
            }).join("")}
            <p class="chart-total">Total tickets: ${total}</p>
        </div>`;
    }
}async function loadTickets() {
    const tickets = await apiRequest("/tickets/");
    const tbody = $("recentTickets");

    if (!tickets.length) {
        tbody.innerHTML = '<tr><td colspan="7">No tickets found. Create your first ticket!</td></tr>';
        return;
    }

    tbody.innerHTML = tickets.slice(0, 5).map(ticket => `
        <tr>
            <td>#TK-${String(ticket.id).padStart(4, "0")}</td>
            <td>User #${safeText(ticket.user_id)}</td>
            <td>${safeText(ticket.subject)}</td>
            <td>${safeText(ticket.category)}</td>
            <td>${safeText(ticket.priority)}</td>
            <td>${safeText(ticket.status)}</td>
            <td><button class="text-btn" data-edit-ticket="${ticket.id}">Edit</button> <button class="text-btn" data-delete-ticket="${ticket.id}">Delete</button></td>
        </tr>
    `).join("");
}

async function refreshDashboard() {
    if (!token) {
        notify("Please login to load your dashboard.");
        return;
    }

    try {
        await Promise.all([loadUser(), loadDashboard(), loadTickets()]);
    } catch (error) {
        console.error(error);
        notify(error.message);
    }
}

$("refreshDashboard")?.addEventListener("click", refreshDashboard);

$("logoutBtn")?.addEventListener("click", () => {
    localStorage.removeItem("resolveai_token");
    window.location.href = "login.html";
});

$("chatForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const input = $("chatQuestion");
    const question = input.value.trim();

    if (!question) return;

    if (!token) {
        notify("Please login first.");
        return;
    }

    addChatMessage(question, "user");
    input.value = "";
    input.disabled = true;

    const thinkingMessage = addChatMessage("Thinking...");

    try {
        const result = await apiRequest("/knowledge/ask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question })
        });

        thinkingMessage?.remove();
        const answer = result.answer || "No answer received.";
        addChatMessage(answer, "assistant");

        try {
            await apiRequest("/chat-history/", {
                method: "POST",
                body: JSON.stringify({ question, answer })
            });
        } catch (historyError) {
            console.error("Chat history save failed:", historyError);
        }

        if (result.sources?.length) {
            addChatMessage(
                "Sources: " + result.sources.map(source =>
                    typeof source === "string" ? source : JSON.stringify(source)
                ).join(", "),
                "assistant"
            );
        }

    } catch (error) {
        thinkingMessage?.remove();
        addChatMessage("Sorry, something went wrong: " + error.message);
    } finally {
        input.disabled = false;
        input.focus();
    }
});

$("globalSearch")?.addEventListener("input", (event) => {
    const query = event.target.value.toLowerCase();
    document.querySelectorAll("#recentTickets tr").forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(query) ? "" : "none";
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        const target = button.dataset.go;
        const section = document.getElementById(target);
        if (section) section.scrollIntoView({ behavior: "smooth" });
        else notify("This workspace section is coming next.");
    });
});

if (token) {
    refreshDashboard();
} else {
    notify("Dashboard design loaded. Please login to view live data.");
}

$("knowledgeUploadForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const fileInput = $("knowledgeFile");
    const status = $("uploadStatus");
    const file = fileInput.files[0];

    if (!file) {
        status.textContent = "Please select a PDF file.";
        return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
        status.textContent = "Only PDF files are allowed.";
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    const uploadButton = event.currentTarget.querySelector("button[type='submit']");
    uploadButton.disabled = true;
    uploadButton.textContent = "Uploading...";
    status.textContent = "Uploading and processing your PDF...";

    try {
        const result = await apiRequest("/knowledge/upload", {
            method: "POST",
            body: formData
        });

        status.textContent = (result.message || "PDF uploaded successfully!") + " Chunks created: " + (result.chunks_created ?? 0);
        fileInput.value = "";
    } catch (error) {
        status.textContent = "Upload failed: " + error.message;
    } finally {
        uploadButton.disabled = false;
        uploadButton.textContent = "Upload PDF";
    }
});

document.querySelectorAll("[data-question]").forEach(button => {
    button.addEventListener("click", () => {
        const input = $("chatQuestion");
        input.value = button.dataset.question;
        input.focus();
    });
});



// RESOLVEAI - AI TICKET ANALYZER
$("analyzerForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const description = $("ticketDescription").value.trim();
    const resultBox = $("analysisResult");
    const button = event.currentTarget.querySelector("button[type='submit']");

    if (!description) return;

    button.disabled = true;
    button.textContent = "Analyzing...";
    resultBox.textContent = "AI is analyzing your ticket...";

    try {
        const result = await apiRequest("/ai/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ description })
        });

        resultBox.textContent = typeof result.analysis === "string"
            ? result.analysis
            : JSON.stringify(result.analysis, null, 2);

    } catch (error) {
        resultBox.textContent = "Analysis failed: " + error.message;
    } finally {
        button.disabled = false;
        button.textContent = "Analyze Ticket";
    }
});

// RESOLVEAI - AI REPLY GENERATOR
$("replyForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = $("customerMessage").value.trim();
    const tone = $("replyTone").value;
    const resultBox = $("replyResult");
    const button = event.currentTarget.querySelector("button[type='submit']");

    if (!message) return;

    button.disabled = true;
    button.textContent = "Generating...";
    resultBox.textContent = "AI is preparing your reply...";

    try {
        const result = await apiRequest("/ai/generate-reply", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message, tone })
        });

        resultBox.textContent = typeof result.reply === "string"
            ? result.reply
            : JSON.stringify(result.reply, null, 2);

    } catch (error) {
        resultBox.textContent = "Reply generation failed: " + error.message;
    } finally {
        button.disabled = false;
        button.textContent = "Generate Reply";
    }
});

// CREATE TICKET FUNCTIONALITY
$("createTicketForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const status = $("ticketFormStatus");
    const payload = {
        subject: $("ticketSubject").value.trim(),
        description: $("ticketDescriptionNew").value.trim(),
        category: $("ticketCategory").value,
        priority: $("ticketPriority").value
    };

    try {
        await apiRequest("/tickets/", {
            method: "POST",
            body: JSON.stringify(payload)
        });

        status.textContent = "Ticket created successfully!";
        event.target.reset();
        await refreshDashboard();
    } catch (error) {
        status.textContent = error.message;
    }
});



// EDIT AND DELETE TICKET FUNCTIONALITY
document.addEventListener("click", async (event) => {
    const editButton = event.target.closest("[data-edit-ticket]");
    const deleteButton = event.target.closest("[data-delete-ticket]");

    if (editButton) {
        const id = editButton.dataset.editTicket;
        const subject = prompt("Enter updated ticket subject:");
        if (!subject || !subject.trim()) return;

        try {
            await apiRequest(`/tickets/${id}`, {
                method: "PATCH",
                body: JSON.stringify({ subject: subject.trim() })
            });
            notify("Ticket updated successfully!");
            await refreshDashboard();
        } catch (error) {
            notify(error.message);
        }
    }

    if (deleteButton) {
        const id = deleteButton.dataset.deleteTicket;
        if (!confirm("Are you sure you want to delete this ticket?")) return;

        try {
            await apiRequest(`/tickets/${id}`, { method: "DELETE" });
            notify("Ticket deleted successfully!");
            await refreshDashboard();
        } catch (error) {
            notify(error.message);
        }
    }
});




async function loadChatHistory() {
    const container = $("chatHistoryList");
    if (!container) return;

    try {
        const chats = await apiRequest("/chat-history/");

        if (!chats.length) {
            container.innerHTML = "<p>No previous conversations yet.</p>";
            return;
        }

        container.innerHTML = chats.map(chat => `
            <div class="history-item">
                <p class="history-question">${safeText(chat.question)}</p>
                <p class="history-answer">${safeText(chat.answer)}</p>
                <small>${new Date(chat.created_at).toLocaleString()}</small>
            </div>
        `).join("");
    } catch (error) {
        container.innerHTML = `<p>${safeText(error.message)}</p>`;
    }
}

$("refreshChatHistory")?.addEventListener("click", loadChatHistory);

loadChatHistory();


