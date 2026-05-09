function handleUserLogin(user) {
    currentUser = user;
    const authBtns = document.getElementById("authButtons");
    const userProf = document.getElementById("userProfile");
    if(authBtns) authBtns.classList.add("hidden-view");
    if(userProf) userProf.classList.remove("hidden-view");
    let meta = user.user_metadata || {};
    let displayName = meta.first_name ? `${meta.first_name} ${meta.last_name || ''}` : user.email.split('@')[0];
    const unDisp = document.getElementById("userNameDisplay");
    const ucDisp = document.getElementById("userCollegeDisplay");
    if(unDisp) unDisp.innerText = displayName;
    if(ucDisp) ucDisp.innerText = meta.college || 'Guest Warrior';
    if (user.email.toLowerCase().includes('admin') || (meta.first_name && meta.first_name.toLowerCase().includes('admin'))) {
        document.getElementById("adminBtn").classList.remove("hidden-view");
        document.getElementById("playerDashBtn").classList.add("hidden-view");
        switchView('adminDashboardView');
    } else {
        document.getElementById("adminBtn").classList.add("hidden-view");
        document.getElementById("playerDashBtn").classList.remove("hidden-view");
        switchView('playerDashboardView');
    }
}

function openAuth(mode) {
    authMode = mode;
    const modal = document.getElementById("authModal");
    if(!modal) return;
    modal.classList.remove("hidden-view");
    if (mode === "signup") {
        document.getElementById("authTitle").innerText = "Create Profile";
        document.getElementById("authBtnText").innerText = "JOIN ARENA";
        document.getElementById("authSwitchBtn").innerText = "Login Here";
        document.getElementById("signupFields").classList.remove("hidden-view");
        document.getElementById("credsHeader").classList.remove("hidden-view");
    } else {
        document.getElementById("authTitle").innerText = "Warrior Entrance";
        document.getElementById("authBtnText").innerText = "ENTER ARENA";
        document.getElementById("authSwitchBtn").innerText = "Register Now";
        document.getElementById("signupFields").classList.add("hidden-view");
        document.getElementById("credsHeader").classList.add("hidden-view");
    }
    document.getElementById("authError").classList.add("hidden-view");
}

function closeAuth() {
    const modal = document.getElementById("authModal");
    if(modal) modal.classList.add("hidden-view");
}

function switchMode() { openAuth(authMode === "login" ? "signup" : "login"); }
function openLogoutModal() { document.getElementById("logoutModal").classList.remove("hidden-view"); }
function closeLogoutModal() { document.getElementById("logoutModal").classList.add("hidden-view"); }

async function handleLogout() {
    document.getElementById("logoutModal").classList.add("hidden-view");
    await sbClient.auth.signOut();
    location.reload();
}

const authForm = document.getElementById("authForm");

if (authForm) {
    authForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const errBox = document.getElementById("authError");
        errBox.innerText = "Authenticating...";
        errBox.classList.remove("hidden-view");
        try {
            if (authMode === "signup") {
                const f = document.getElementById("regFirst").value.trim();
                const l = document.getElementById("regLast").value.trim();
                const m = document.getElementById("regMiddle").value.trim();
                const c = document.getElementById("regCollege").value;
                if (!f || !l || !c) throw new Error("First Name, Last Name, and College are required.");
                const { error } = await sbClient.auth.signUp({
                    email: document.getElementById("authEmail").value,
                    password: document.getElementById("authPassword").value,
                    options: { data: { first_name: f, middle_name: m, last_name: l, college: c } }
                });
                if (error) throw error;
                errBox.classList.add("hidden-view");
                showToast("Registered! Please login to continue.", 'success');
                setTimeout(() => openAuth('login'), 1500);
            } else {
                const { data, error } = await sbClient.auth.signInWithPassword({
                    email: document.getElementById("authEmail").value,
                    password: document.getElementById("authPassword").value
                });
                if (error) throw error;
                if (data && data.user) {
                    const { data: pCheck } = await sbClient.from('profiles').select('is_banned').eq('id', data.user.id).single();
                    if (pCheck && pCheck.is_banned) {
                        await sbClient.auth.signOut();
                        throw new Error("This account is banned by an administrator.");
                    }
                    errBox.classList.add("hidden-view");
                    showToast("Login successful!", 'success');
                    handleUserLogin(data.user);
                    closeAuth();
                }
            }
        } catch(err) {
            errBox.classList.add("hidden-view");
            showToast(err.message || "An error occurred.", 'error');
        }
    });
}
