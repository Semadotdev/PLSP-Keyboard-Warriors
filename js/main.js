document.addEventListener("DOMContentLoaded", () => {
    (async function initialize() {
        try {
            const { data: sessionData } = await sbClient.auth.getSession();
            if (sessionData?.session?.user) { handleUserLogin(sessionData.session.user); }
        } catch (e) { console.error("Session check failed:", e); }
    })();
});
