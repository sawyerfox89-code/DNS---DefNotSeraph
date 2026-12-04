"use strict";

const WISP_URL = "wss://YOUR-BACKEND/wisp/";

const SEARCH_ENGINE = "https://www.google.com/search?q=%s";

const form = document.getElementById("proxy-form");
const address = document.getElementById("proxy-address");
const backBtn = document.getElementById("proxy-back");
const forwardBtn = document.getElementById("proxy-forward");
const reloadBtn = document.getElementById("proxy-reload");
const resetBtn = document.getElementById("proxy-reset");
const statusEl = document.getElementById("proxy-status");
const errorEl = document.getElementById("proxy-error");
const errorMsg = document.getElementById("proxy-error-msg");
const errorCode = document.getElementById("proxy-error-code");
const loadingEl = document.getElementById("proxy-loading");

let scramjet = null;
let connection = null;
let currentFrame = null;
let historyStack = [];
let historyIndex = -1;

function setStatus(msg) {
    statusEl.textContent = msg;
}

function showError(msg, code) {
    errorMsg.textContent = msg;
    errorCode.textContent = code || "";
    errorEl.classList.remove("hidden");
    loadingEl.classList.add("hidden");
}

function hideError() {
    errorEl.classList.add("hidden");
}

function showLoading(show) {
    if (show) {
        loadingEl.classList.remove("hidden");
        hideError();
    } else {
        loadingEl.classList.add("hidden");
    }
}

function updateNavButtons() {
    backBtn.disabled = historyIndex <= 0;
    forwardBtn.disabled = historyIndex >= historyStack.length - 1;
}

function navigateTo(url) {
    if (!currentFrame) return;

    hideError();
    showLoading(true);
    setStatus("Loading...");

    currentFrame.go(url).then(() => {
        showLoading(false);
        setStatus("Ready");
    }).catch((err) => {
        showLoading(false);
        showError("Failed to load page", err.toString());
    });
}

async function initProxy() {
    try {
        const { ScramjetController } = $scramjetLoadController();

        scramjet = new ScramjetController({
            files: {
                wasm: "/DNS---DefNotSeraph/apps/proxy/scram/scramjet.wasm.wasm",
                all: "/DNS---DefNotSeraph/apps/proxy/scram/scramjet.all.js",
                sync: "/DNS---DefNotSeraph/apps/proxy/scram/scramjet.sync.js",
            },
        });

        await scramjet.init();
        console.log("Scramjet initialized");

        const BareMux = await import("/DNS---DefNotSeraph/apps/proxy/baremux/index.mjs");
        connection = new BareMux.BareMuxConnection("/DNS---DefNotSeraph/apps/proxy/baremux/worker.js");

        await connection.setTransport("/DNS---DefNotSeraph/apps/proxy/libcurl/index.mjs", [
            { websocket: WISP_URL },
        ]);

        console.log("BareMux connection established with libcurl transport");

        const frame = scramjet.createFrame();
        frame.frame.id = "proxy-frame";
        frame.frame.style.display = "none";
        document.body.appendChild(frame.frame);
        currentFrame = frame;

        frame.frame.onload = () => {
            frame.frame.style.display = "block";
            try {
                const frameUrl = frame.frame.contentWindow.location.href;
                if (frameUrl && frameUrl !== "about:blank") {
                    if (historyIndex < historyStack.length - 1) {
                        historyStack = historyStack.slice(0, historyIndex + 1);
                    }
                    historyStack.push(frameUrl);
                    historyIndex = historyStack.length - 1;
                    updateNavButtons();
                }
            } catch (e) {
            }
        };

        frame.frame.onerror = () => {
            showError("Frame error occurred", "The proxy frame encountered an error");
        };

        setStatus("Proxy ready");
    } catch (err) {
        console.error("Proxy init failed:", err);
        showError("Failed to initialize proxy", err.toString());
        throw err;
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!scramjet || !connection) {
        await initProxy();
        if (!scramjet || !connection) return;
    }

    const url = search(address.value, SEARCH_ENGINE);
    address.value = url;

    if (historyIndex < historyStack.length - 1) {
        historyStack = historyStack.slice(0, historyIndex + 1);
    }
    historyStack.push(url);
    historyIndex = historyStack.length - 1;
    updateNavButtons();

    navigateTo(url);
});

backBtn.addEventListener("click", () => {
    if (historyIndex > 0) {
        historyIndex--;
        navigateTo(historyStack[historyIndex]);
        updateNavButtons();
    }
});

forwardBtn.addEventListener("click", () => {
    if (historyIndex < historyStack.length - 1) {
        historyIndex++;
        navigateTo(historyStack[historyIndex]);
        updateNavButtons();
    }
});

reloadBtn.addEventListener("click", () => {
    if (historyIndex >= 0 && historyIndex < historyStack.length) {
        navigateTo(historyStack[historyIndex]);
    }
});

resetBtn.addEventListener("click", async () => {
    if (!confirm("This will unregister the service worker and clear all caches. Continue?")) {
        return;
    }

    try {
        showLoading(true);
        setStatus("Resetting proxy...");

        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const reg of registrations) {
            if (reg.scope.includes("/apps/proxy/")) {
                await reg.unregister();
                console.log("Unregistered SW:", reg.scope);
            }
        }

        if ("caches" in window) {
            const cacheNames = await caches.keys();
            for (const name of cacheNames) {
                if (name.includes("proxy") || name.includes("scramjet")) {
                    await caches.delete(name);
                    console.log("Deleted cache:", name);
                }
            }
        }

        currentFrame = null;
        historyStack = [];
        historyIndex = -1;
        updateNavButtons();

        if (currentFrame?.frame) {
            currentFrame.frame.remove();
        }

        scramjet = null;
        connection = null;

        setStatus("Proxy reset. Reload page to reinitialize.");
        showLoading(false);
        showError("Proxy has been reset. Please reload the page.", "Reload required to re-register service worker and reinitialize proxy.");
    } catch (err) {
        showLoading(false);
        showError("Reset failed", err.toString());
    }
});

window.addEventListener("beforeunload", () => {
    if (currentFrame?.frame) {
        currentFrame.frame.remove();
    }
});

initProxy().catch((err) => {
    console.error("Initial proxy init failed:", err);
});