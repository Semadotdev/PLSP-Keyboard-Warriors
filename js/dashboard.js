async function loadPlayerDashboard() {
    if (!currentUser) return;
    const { data: scores } = await sbClient.from('scores').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false });
    let pb = 0, sumAcc = 0, total = scores ? scores.length : 0;
    if (total > 0) { pb = Math.max(...scores.map(s => s.wpm)); sumAcc = scores.reduce((sum, s) => sum + s.accuracy, 0); }
    document.getElementById('playerPb').innerText = pb;
    document.getElementById('playerAvgAcc').innerText = total > 0 ? Math.round(sumAcc / total) : 0;
    document.getElementById('playerTotalMatches').innerText = total;
    cachedData.recent = scores || [];
    pgState.recent = 1;
    renderRecentScores();
    cachedData.warriorLb = await getLeaderboardData('scores', null, 100);
    pgState.warriorLb = 1;
    renderWarriorLb();
}

function renderRecentScores() {
    const body = document.getElementById('warriorRecentBody');
    body.innerHTML = '';
    const start = (pgState.recent - 1) * PAGE_LIMIT;
    const currentBatch = cachedData.recent.slice(start, start + PAGE_LIMIT);
    if (currentBatch.length > 0) {
        currentBatch.forEach(s => {
            let d = new Date(s.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
            body.innerHTML += `<tr class="hover:bg-ccse-maroon/20 transition-colors border-t border-ccse-maroon/30"><td class="p-3 sm:p-4 text-gray-400 text-[10px] sm:text-xs mono whitespace-nowrap">${d}</td><td class="p-3 sm:p-4 text-right text-ccse-orange font-black mono text-base sm:text-lg">${s.wpm}</td><td class="p-3 sm:p-4 text-right mono text-gray-300">${s.accuracy}%</td><td class="p-3 sm:p-4">${renderRoundsFinished(s.rounds_finished)}</td></tr>`;
        });
    } else {
        body.innerHTML = '<tr><td colspan="4" class="p-10 text-center text-gray-500 italic text-sm">No matches recorded. Start typing!</td></tr>';
    }
    renderPaginationControls(cachedData.recent.length, pgState.recent, PAGE_LIMIT, 'warriorRecentPagination', 'setPageRecent');
}

function renderWarriorLb() {
    const body = document.getElementById('warriorLeaderboardBody');
    const start = (pgState.warriorLb - 1) * PAGE_LIMIT;
    const currentBatch = cachedData.warriorLb.slice(start, start + PAGE_LIMIT);
    if (currentBatch.length > 0) {
        body.innerHTML = currentBatch.map((p, index) => {
            const i = start + index;
            return `
            <tr class="${p.isUser ? 'bg-ccse-orange/10 border-ccse-orange/30' : 'hover:bg-white/5'} transition-colors border-t border-ccse-maroon/30">
                <td class="p-3 sm:p-4 text-center text-lg sm:text-xl font-bold text-gray-400">${i===0?'\u{1F947}':i===1?'\u{1F948}':i===2?'\u{1F949}':i+1}</td>
                <td class="p-3 sm:p-4 ${p.isUser ? 'text-ccse-orange font-bold drop-shadow-md' : 'text-white'} text-sm sm:text-base whitespace-nowrap">${p.name}</td>
                <td class="p-3 sm:p-4 text-[10px] sm:text-xs text-gray-400 font-mono whitespace-nowrap">${p.collegeFull !== 'Independent' ? p.collegeFull.split(' ').map(w=>w[0]).join('').substring(0,4).toUpperCase() : 'UNK'}</td>
                <td class="p-3 sm:p-4 text-right text-ccse-orange font-black mono text-base sm:text-lg">${p.wpm}</td>
                <td class="p-3 sm:p-4 text-right mono text-gray-300 text-sm">${p.acc}%</td>
            </tr>`;
        }).join('');
    } else {
        body.innerHTML = '<tr><td colspan="5" class="p-8 text-center text-gray-500 text-sm">No scores recorded globally yet.</td></tr>';
    }
    renderPaginationControls(cachedData.warriorLb.length, pgState.warriorLb, PAGE_LIMIT, 'warriorLeaderboardPagination', 'setPageWarriorLb');
}

async function loadWarriorEvents() {
    const list = document.getElementById('warriorEventsList');
    list.innerHTML = '<p class="text-gray-500 col-span-2 text-center py-8">Fetching special events...</p>';
    const now = new Date();
    const { data: events } = await sbClient.from('events').select('*').order('reg_start', { ascending: true });
    const { data: regs } = await sbClient.from('event_registrations').select('event_id').eq('user_id', currentUser.id);
    const registeredEventIds = new Set(regs ? regs.map(r => r.event_id) : []);
    if (!events || events.length === 0) {
        list.innerHTML = '<p class="text-gray-500 col-span-2 text-center py-8 italic">No special events currently scheduled.</p>';
        return;
    }
    list.innerHTML = '';
    events.forEach(ev => {
        const regStart = new Date(ev.reg_start), regEnd = new Date(ev.reg_end);
        const evStart = new Date(ev.event_start), evEnd = new Date(ev.event_end);
        const isRegistered = registeredEventIds.has(ev.id);
        let status = ""; let buttons = [];
        let timeStr = `${evStart.toLocaleDateString()} @ ${evStart.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}`;

        if (now < regStart) {
            status = `<span class="text-gray-400 border border-gray-600 bg-gray-800/50 px-2 py-0.5 rounded text-[9px] uppercase tracking-widest">Upcoming</span>`;
            buttons.push(`<button type="button" disabled class="flex-1 py-3 bg-gray-800 text-gray-500 rounded-xl font-bold cursor-not-allowed text-xs">Reg Opens ${regStart.toLocaleDateString()}</button>`);
        } else if (now >= regStart && now <= regEnd) {
            status = `<span class="text-blue-400 border border-blue-500/50 bg-blue-900/30 px-2 py-0.5 rounded text-[9px] uppercase tracking-widest animate-pulse">Reg Open</span>`;
            if (!isRegistered) {
                buttons.push(`<button type="button" onclick="registerForEvent('${ev.id}')" class="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-black shadow-[0_0_15px_rgba(37,99,235,0.4)] active:scale-95 transition-all text-xs uppercase">Register Now</button>`);
            } else {
                buttons.push(`<button type="button" disabled class="flex-1 py-3 bg-green-900/40 border border-green-500/30 text-green-400 rounded-xl font-bold text-xs shadow-inner">Registered</button>`);
            }
        } else if (now > regEnd && now < evStart) {
            status = `<span class="text-yellow-400 border border-yellow-500/50 bg-yellow-900/30 px-2 py-0.5 rounded text-[9px] uppercase tracking-widest">Waiting</span>`;
            if (isRegistered) {
                buttons.push(`<button type="button" disabled class="flex-1 py-3 bg-green-900/40 border border-green-500/30 text-green-400 rounded-xl font-bold text-xs shadow-inner">Awaiting Start</button>`);
            } else {
                buttons.push(`<button type="button" disabled class="flex-1 py-3 bg-gray-800 text-gray-500 rounded-xl font-bold cursor-not-allowed text-xs">Reg Closed</button>`);
            }
        } else if (now >= evStart && now <= evEnd) {
            status = `<span class="text-red-400 border border-red-500/50 bg-red-900/30 px-2 py-0.5 rounded text-[9px] uppercase font-black tracking-widest animate-pulse">LIVE NOW</span>`;
            if(isRegistered) {
                buttons.push(`<button type="button" onclick="startChallenge('${ev.id}', '${encodeURIComponent(JSON.stringify(ev.words))}')" class="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-black shadow-[0_0_20px_rgba(220,38,38,0.5)] active:scale-95 transition-all text-xs uppercase">ENTER ARENA</button>`);
            } else {
                buttons.push(`<button type="button" disabled class="flex-1 py-3 bg-gray-800 text-gray-500 rounded-xl font-bold cursor-not-allowed text-xs">Reg Closed</button>`);
            }
        } else {
            status = `<span class="text-gray-500 border border-gray-700 bg-gray-900/50 px-2 py-0.5 rounded text-[9px] uppercase tracking-widest">Ended</span>`;
        }

        if ((isRegistered && now >= evStart) || now > evEnd) {
            buttons.push(`<button type="button" onclick="openEventLeaderboard('${ev.id}', '${ev.title.replace(/'/g, "\\'")}')" class="w-24 sm:w-32 py-3 bg-ccse-dark border border-ccse-maroon hover:border-ccse-orange text-white rounded-xl font-bold active:scale-95 transition-all text-[10px] sm:text-xs uppercase">Standings</button>`);
        }

        let actionBtnHTML = `<div class="flex gap-2 w-full mt-6 items-center">${buttons.join('')}</div>`;

        list.innerHTML += `
            <div class="glass bg-black/40 p-5 sm:p-6 rounded-2xl border border-ccse-maroon shadow-inner flex flex-col justify-between hover:border-ccse-orange/40 transition-colors">
                <div>
                    <div class="flex justify-between items-start mb-3">
                        <h3 class="text-lg font-black text-white leading-tight drop-shadow-md">${ev.title}</h3>
                        ${status}
                    </div>
                    <p class="text-xs text-gray-400 font-mono mb-1">Date: ${timeStr}</p>
                    <p class="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Word Bank: ${ev.words.length}</p>
                </div>
                ${actionBtnHTML}
            </div>
        `;
    });
}

function registerForEvent(eventId) {
    pendingEventId = eventId;
    document.getElementById('registrationModal').classList.remove('hidden-view');
    const confirmBtn = document.getElementById('confirmRegistrationBtn');
    confirmBtn.onclick = async () => {
        confirmBtn.innerText = "ENTERING...";
        confirmBtn.disabled = true;
        const { error } = await sbClient.from('event_registrations').insert({ event_id: pendingEventId, user_id: currentUser.id });
        if(error) { showToast("Registration failed: " + error.message, 'error'); }
        else { showToast("You are now in the roster!", 'success'); loadWarriorEvents(); }
        closeRegistrationModal();
        confirmBtn.innerText = "I'M READY";
        confirmBtn.disabled = false;
    };
}

function closeRegistrationModal() {
    document.getElementById('registrationModal').classList.add('hidden-view');
    pendingEventId = null;
}

async function openEventLeaderboard(eventId, title) {
    document.getElementById('elTitle').innerText = `${title} Standings`;
    document.getElementById('elBody').innerHTML = '<tr><td colspan="4" class="p-8 text-center text-gray-500">Loading standings...</td></tr>';
    document.getElementById('eventLeaderboardModal').classList.remove('hidden-view');
    cachedData.eventLb = await getLeaderboardData('event_scores', eventId, 100);
    pgState.eventLb = 1;
    renderEventLb();
}

function renderEventLb() {
    const body = document.getElementById('elBody');
    const start = (pgState.eventLb - 1) * PAGE_LIMIT;
    const currentBatch = cachedData.eventLb.slice(start, start + PAGE_LIMIT);
    if (currentBatch.length > 0) {
        body.innerHTML = currentBatch.map((p, index) => {
            const i = start + index;
            return `
            <tr class="${p.isUser ? 'bg-ccse-orange/10' : 'hover:bg-white/5'} transition-colors">
                <td class="p-3 sm:p-4 text-center font-bold text-gray-400">${i===0?'\u{1F947}':i===1?'\u{1F948}':i===2?'\u{1F949}':i+1}</td>
                <td class="p-3 sm:p-4 ${p.isUser ? 'text-ccse-orange font-bold' : 'text-white'} text-sm sm:text-base">${p.name}</td>
                <td class="p-3 sm:p-4 text-right text-ccse-orange font-black mono text-base sm:text-lg">${p.wpm}</td>
                <td class="p-3 sm:p-4 text-right mono text-gray-300 text-sm">${p.acc}%</td>
            </tr>`;
        }).join('');
    } else {
        body.innerHTML = '<tr><td colspan="4" class="p-8 text-center text-gray-500 text-sm">No scores submitted for this event.</td></tr>';
    }
    renderPaginationControls(cachedData.eventLb.length, pgState.eventLb, PAGE_LIMIT, 'eventLeaderboardPagination', 'setPageEventLb');
}

function closeEventLeaderboardModal() { document.getElementById('eventLeaderboardModal').classList.add('hidden-view'); }
