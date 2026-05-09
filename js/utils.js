function showToast(message, type = 'error') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    const bg = type === 'error' ? 'bg-red-500' : 'bg-green-500';
    toast.className = `px-5 py-3 rounded-lg shadow-xl text-white text-sm font-bold toast-enter ${bg} pointer-events-auto flex items-center justify-between gap-4 border border-white/20`;
    toast.innerHTML = `<span>${message}</span><button onclick="this.parentElement.remove()" class="text-white/80 hover:text-white text-lg">&times;</button>`;
    container.appendChild(toast);
    setTimeout(() => { if(toast.parentElement) toast.remove(); }, 5000);
}

function renderPaginationControls(total, page, limit, containerId, onPageChangeStr) {
    const totalPages = Math.ceil(total / limit) || 1;
    const container = document.getElementById(containerId);
    if(!container || totalPages <= 1) { if(container) container.innerHTML = ''; return; }
    let html = `<div class="flex items-center justify-center gap-4 py-4 mt-auto">`;
    html += `<button type="button" onclick="${onPageChangeStr}(${page - 1})" ${page === 1 ? 'disabled' : ''} class="w-8 h-8 flex items-center justify-center bg-ccse-dark border border-ccse-maroon text-gray-400 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed hover:bg-ccse-maroon hover:text-white transition-all text-xs font-bold">&lt;</button>`;
    html += `<span class="text-[10px] sm:text-xs text-gray-400 font-mono tracking-widest uppercase">Page <span class="text-white font-bold">${page}</span> of ${totalPages}</span>`;
    html += `<button type="button" onclick="${onPageChangeStr}(${page + 1})" ${page === totalPages ? 'disabled' : ''} class="w-8 h-8 flex items-center justify-center bg-ccse-dark border border-ccse-maroon text-gray-400 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed hover:bg-ccse-maroon hover:text-white transition-all text-xs font-bold">&gt;</button>`;
    html += `</div>`;
    container.innerHTML = html;
}

function setPageRecent(p) { pgState.recent = p; renderRecentScores(); }
function setPageWarriorLb(p) { pgState.warriorLb = p; renderWarriorLb(); }
function setPageAdminLb(p) { pgState.adminLb = p; renderAdminLb(); }
function setPageAdminUsers(p) { pgState.adminUsers = p; renderAdminUsers(); }
function setPageEventLb(p) { pgState.eventLb = p; renderEventLb(); }

function switchView(viewId) {
    document.querySelectorAll('.app-view').forEach(view => view.classList.add('hidden-view'));
    const targetView = document.getElementById(viewId);
    if (targetView) targetView.classList.remove('hidden-view');
    if(viewId === 'playerDashboardView') loadPlayerDashboard();
    if(viewId === 'adminDashboardView') loadAdminDashboard();
}

function switchWarriorTab(tab) {
    const btnRec = document.getElementById('tabRecent'), btnLb = document.getElementById('tabLeaderboard'), btnEv = document.getElementById('tabEvents');
    const vRec = document.getElementById('warriorRecentView'), vLb = document.getElementById('warriorLeaderboardView'), vEv = document.getElementById('warriorEventsView');
    if(!btnRec || !vRec) return;
    btnRec.className = btnLb.className = btnEv.className = "text-base sm:text-lg font-bold text-gray-500 hover:text-gray-300 border-b-2 border-transparent pb-1 transition-colors";
    vRec.classList.add('hidden-view'); vLb.classList.add('hidden-view'); vEv.classList.add('hidden-view');
    const activeBtnClass = "text-base sm:text-lg font-bold text-ccse-orange border-b-2 border-ccse-orange pb-1 transition-colors drop-shadow-md flex items-center gap-2";
    if(tab === 'recent') { btnRec.className = activeBtnClass; vRec.classList.remove('hidden-view'); }
    else if (tab === 'leaderboard') { btnLb.className = activeBtnClass; vLb.classList.remove('hidden-view'); }
    else { btnEv.className = activeBtnClass; vEv.classList.remove('hidden-view'); loadWarriorEvents(); }
}

function switchAdminTab(tab) {
    const btnLb = document.getElementById('adminTabLeaderboard'), btnUsr = document.getElementById('adminTabUsers'), btnEv = document.getElementById('adminTabEvents');
    const vLb = document.getElementById('adminLeaderboardView'), vUsr = document.getElementById('adminUsersView'), vEv = document.getElementById('adminEventsView');
    if(!btnLb || !vLb) return;
    btnLb.className = btnUsr.className = btnEv.className = "text-base sm:text-lg font-bold text-gray-500 hover:text-gray-300 border-b-2 border-transparent pb-1 transition-colors";
    vLb.classList.add('hidden-view'); vUsr.classList.add('hidden-view'); vEv.classList.add('hidden-view');
    const activeBtnClass = "text-base sm:text-lg font-bold text-ccse-orange border-b-2 border-ccse-orange pb-1 transition-colors drop-shadow-md";
    if(tab === 'leaderboard') { btnLb.className = activeBtnClass; vLb.classList.remove('hidden-view'); loadAdminLeaderboardTable(); }
    else if(tab === 'users') { btnUsr.className = activeBtnClass; vUsr.classList.remove('hidden-view'); loadAdminUsersTable(); }
    else { btnEv.className = activeBtnClass; vEv.classList.remove('hidden-view'); loadAdminEventsTable(); }
}

function renderRoundsFinished(str) {
    const finished = str ? str.split(', ') : [];
    return `<div class="flex gap-1.5 sm:gap-2 justify-center">` + [1, 2, 3].map(r => {
        const isDone = finished.includes(`Round ${r}`);
        return `<div class="w-4 h-4 sm:w-5 sm:h-5 rounded border ${isDone ? 'bg-green-500 border-green-400 shadow-[0_0_8px_rgba(34,197,94,0.4)] text-white' : 'border-gray-700 bg-black/30 text-transparent'} flex items-center justify-center text-[8px] sm:text-[10px] font-bold transition-all shadow-inner">${isDone ? '\u2713' : ''}</div>`;
    }).join('') + `</div>`;
}

async function getLeaderboardData(tableName, eventId = null, limit = 100) {
    let query = sbClient.from(tableName).select('*').order('wpm', { ascending: false });
    if (eventId) query = query.eq('event_id', eventId);
    const { data: topScores, error: scoreError } = await query;
    if (scoreError || !topScores) return [];
    const userIds = [...new Set(topScores.map(s => s.user_id))];
    const { data: profilesData } = await sbClient.from('profiles').select('id, first_name, last_name, college, is_banned').in('id', userIds);
    const profileMap = {};
    if (profilesData) profilesData.forEach(p => { if(!p.is_banned) profileMap[p.id] = p; });
    let leaderboard = [];
    let seenUsers = new Set();
    if (topScores && topScores.length > 0) {
        topScores.forEach(score => {
            let p = profileMap[score.user_id];
            if (!p) return;
            let name = `${p.first_name || 'Warrior'} ${p.last_name ? p.last_name[0] + '.' : ''}`.trim();
            if (!seenUsers.has(score.user_id) && leaderboard.length < limit) {
                seenUsers.add(score.user_id);
                leaderboard.push({ name: name, collegeFull: p.college || 'Independent', wpm: score.wpm, acc: score.accuracy, isUser: currentUser && score.user_id === currentUser.id });
            }
        });
    }
    return leaderboard;
}
