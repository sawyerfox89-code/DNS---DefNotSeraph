"use strict";

const PROXY_SW = "./sw.js";

const swAllowedHostnames = ["localhost", "127.0.0.1"];

async function registerSW() {
    if (!navigator.serviceWorker) {
        if (
            location.protocol !== "https:" &&
            !swAllowedHostnames.includes(location.hostname)
        )
            throw new Error("Service workers cannot be registered without https.");

        throw new Error("Your browser doesn't support service workers.");
    }

    const reg = await navigator.serviceWorker.register(PROXY_SW, { scope: "./" });
    console.log("Proxy service worker registered, scope:", reg.scope);
    return reg;
}

window.registerSW = registerSW;