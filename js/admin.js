async function loadAdminDashboard() {
    const { count: userCount } = await sbClient.from('profiles').select('*', { count: 'exact', head: true });
    document.getElementById('adminTotalUsers').innerText = userCount || 0;
    loadAdminLeaderboardTable();
}

async function loadAdminLeaderboardTable() {
    document.getElementById('adminLeaderboardBody').innerHTML = '<tr><td colspan="5" class="p-8 text-center text-gray-500">Loading leaderboard...</td></tr>';
    cachedData.adminLb = await getLeaderboardData('scores', null, 500);
    let totalMatches = 0, globalWpmSum = 0, highestWpm = 0;
    if(cachedData.adminLb.length > 0) {
        cachedData.adminLb.forEach(p => {
            totalMatches++;
            globalWpmSum += p.wpm;
            if(p.wpm > highestWpm) highestWpm = p.wpm;
        });
    }
    document.getElementById('adminGlobalWpm').innerText = totalMatches > 0 ? Math.round(globalWpmSum / totalMatches) : 0;
    document.getElementById('adminHighestWpm').innerText = highestWpm;
    pgState.adminLb = 1;
    renderAdminLb();
}

function renderAdminLb() {
    const tbody = document.getElementById('adminLeaderboardBody');
    const start = (pgState.adminLb - 1) * PAGE_LIMIT;
    const currentBatch = cachedData.adminLb.slice(start, start + PAGE_LIMIT);
    if(currentBatch.length > 0) {
        tbody.innerHTML = currentBatch.map((p, index) => {
            const i = start + index;
            return `
            <tr class="hover:bg-ccse-maroon/20 transition-colors border-t border-ccse-maroon/30">
                <td class="p-3 sm:p-4 text-center text-lg sm:text-xl font-bold text-gray-400">${i===0?'\u{1F947}':i===1?'\u{1F948}':i===2?'\u{1F949}':i+1}</td>
                <td class="p-3 sm:p-4 text-white font-bold text-sm sm:text-base whitespace-nowrap">${p.name}</td>
                <td class="p-3 sm:p-4 text-[10px] sm:text-xs text-gray-400 whitespace-nowrap">${p.collegeFull}</td>
                <td class="p-3 sm:p-4 text-right text-ccse-orange font-black mono text-base sm:text-lg">${p.wpm}</td>
                <td class="p-3 sm:p-4 text-right mono text-gray-300 text-sm">${p.acc}%</td>
            </tr>`;
        }).join('');
    } else {
        tbody.innerHTML = '<tr><td colspan="5" class="p-8 text-center text-gray-500 text-sm">No valid scores recorded globally yet.</td></tr>';
    }
    renderPaginationControls(cachedData.adminLb.length, pgState.adminLb, PAGE_LIMIT, 'adminLeaderboardPagination', 'setPageAdminLb');
}

async function loadAdminUsersTable() {
    document.getElementById('adminUsersBody').innerHTML = '<tr><td colspan="4" class="p-8 text-center text-gray-500">Loading warriors...</td></tr>';
    const { data: profiles } = await sbClient.from('profiles').select('*').order('created_at', { ascending: false });
    if(!profiles) return;
    cachedData.adminUsers = profiles;
    pgState.adminUsers = 1;
    renderAdminUsers();
}

function renderAdminUsers() {
    const tbody = document.getElementById('adminUsersBody');
    const start = (pgState.adminUsers - 1) * PAGE_LIMIT;
    const currentBatch = cachedData.adminUsers.slice(start, start + PAGE_LIMIT);
    if(currentBatch.length > 0) {
        tbody.innerHTML = currentBatch.map(p => {
            const name = `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Unknown';
            const isBanned = p.is_banned === true;
            return `<tr class="hover:bg-white/5 transition-colors border-t border-ccse-maroon/30"><td class="p-3 sm:p-4 text-white font-bold text-sm sm:text-base whitespace-nowrap">${name}</td><td class="p-3 sm:p-4 text-[10px] sm:text-xs text-gray-400 whitespace-nowrap">${p.college || 'Independent'}</td><td class="p-3 sm:p-4 text-center">${isBanned ? `<span class="px-2 py-1 bg-red-500/20 text-red-400 border border-red-500/30 rounded text-[10px] uppercase font-bold tracking-widest">Banned</span>` : `<span class="px-2 py-1 bg-green-500/20 text-green-400 border border-green-500/30 rounded text-[10px] uppercase font-bold tracking-widest">Active</span>`}</td><td class="p-3 sm:p-4 text-right whitespace-nowrap"><button type="button" onclick="openViewUserModal('${p.id}', '${name.replace(/'/g, "\\'")}', '${p.college}')" class="px-3 py-1.5 bg-ccse-dark border border-gray-600 hover:border-white text-gray-300 hover:text-white rounded text-xs font-bold transition-all mr-2">View</button><button type="button" onclick="openBanModal('${p.id}', ${isBanned}, '${name.replace(/'/g, "\\'")}')" class="px-3 py-1.5 ${isBanned?'bg-gray-700 hover:bg-gray-600':'bg-ccse-maroon hover:bg-red-800'} text-white rounded text-xs font-bold transition-all w-16 text-center">${isBanned?'Unban':'Ban'}</button></td></tr>`;
        }).join('');
    } else {
         tbody.innerHTML = '<tr><td colspan="4" class="p-8 text-center text-gray-500">No warriors found.</td></tr>';
    }
    renderPaginationControls(cachedData.adminUsers.length, pgState.adminUsers, PAGE_LIMIT, 'adminUsersPagination', 'setPageAdminUsers');
}

async function loadAdminEventsTable() {
    const list = document.getElementById('adminEventsList');
    list.innerHTML = '<p class="text-gray-500 text-center col-span-2">Loading events...</p>';
    const { data: events } = await sbClient.from('events').select('*').order('created_at', { ascending: false });
    if(!events || events.length === 0) { list.innerHTML = '<p class="text-gray-500 text-center col-span-2 italic">No events found.</p>'; return; }
    cachedAdminEvents = events;
    list.innerHTML = events.map(ev => `
        <div class="bg-black/30 p-4 rounded-xl border border-ccse-maroon shadow-inner flex flex-col justify-between">
            <div>
                <h4 class="text-white font-bold text-lg leading-tight mb-2">${ev.title}</h4>
                <p class="text-[9px] text-gray-400 uppercase tracking-widest">Reg: ${new Date(ev.reg_start).toLocaleDateString()} - ${new Date(ev.reg_end).toLocaleDateString()}</p>
                <p class="text-[9px] text-gray-400 uppercase tracking-widest mb-2">Live: ${new Date(ev.event_start).toLocaleDateString()} - ${new Date(ev.event_end).toLocaleDateString()}</p>
            </div>
            <div class="flex justify-between items-center mt-2 pt-3 border-t border-ccse-maroon/50">
                <span class="text-xs text-ccse-orange font-mono">${ev.words.length} words</span>
                <div class="flex gap-2">
                    <button type="button" onclick="openEventDetailsModal('${ev.id}')" class="text-xs font-bold text-white bg-ccse-navy border border-gray-600 px-3 py-1.5 rounded hover:border-white transition-colors">Details</button>
                    <button type="button" onclick="openEventLeaderboard('${ev.id}', '${ev.title.replace(/'/g, "\\'")}')" class="text-xs font-bold text-white bg-ccse-dark border border-gray-600 px-3 py-1.5 rounded hover:border-white transition-colors">Standings</button>
                </div>
            </div>
        </div>
    `).join('');
}

function openEventDetailsModal(eventId) {
    const ev = cachedAdminEvents.find(e => e.id === eventId);
    if(!ev) return;
    document.getElementById('detTitle').innerText = ev.title;
    const rs = new Date(ev.reg_start), re = new Date(ev.reg_end);
    const es = new Date(ev.event_start), ee = new Date(ev.event_end);
    document.getElementById('detRegStart').innerText = "Start: " + rs.toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
    document.getElementById('detRegEnd').innerText   = "End:   " + re.toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
    document.getElementById('detEvStart').innerText  = "Start: " + es.toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
    document.getElementById('detEvEnd').innerText    = "End:   " + ee.toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
    document.getElementById('detWordCount').innerText = `${ev.words.length} Unique Words`;
    const wordsHtml = ev.words.map(w => `<span class="bg-ccse-dark/60 px-2 py-1 rounded text-gray-300 border border-gray-700 shadow-inner">${w}</span>`).join('');
    document.getElementById('detWordsList').innerHTML = wordsHtml;
    document.getElementById('eventDetailsModal').classList.remove('hidden-view');
}

function closeEventDetailsModal() { document.getElementById('eventDetailsModal').classList.add('hidden-view'); }

targetBanUserId = null; targetBanStatus = false;
function openBanModal(userId, currentBanStatus, userName) {
    targetBanUserId = userId; targetBanStatus = currentBanStatus;
    const modal = document.getElementById("banModal"), title = document.getElementById("banModalTitle"), desc = document.getElementById("banModalDesc"), btn = document.getElementById("banModalConfirmBtn"), icon = document.getElementById("banModalIcon");
    modal.classList.remove("hidden-view");
    if (currentBanStatus) { title.innerText = "Unban Warrior"; title.className = "text-2xl sm:text-3xl font-black text-green-400 mb-2 uppercase tracking-tighter drop-shadow-md"; desc.innerHTML = `Restore access for <strong class="text-white">${userName}</strong>?`; btn.innerText = "Unban User"; btn.className = "w-full py-4 rounded-xl bg-green-600 hover:bg-green-500 text-white font-black transition-all active:scale-95 shadow-[0_0_15px_rgba(34,197,94,0.4)]"; icon.innerText = "\u{1F513}"; }
    else { title.innerText = "Ban Warrior"; title.className = "text-2xl sm:text-3xl font-black text-red-500 mb-2 uppercase tracking-tighter drop-shadow-md"; desc.innerHTML = `Revoke access for <strong class="text-white">${userName}</strong>?`; btn.innerText = "Ban User"; btn.className = "w-full py-4 rounded-xl bg-ccse-maroon hover:bg-red-800 text-white font-black transition-all active:scale-95 shadow-[0_0_15px_rgba(97,27,34,0.5)]"; icon.innerText = "\u{1F6AB}"; }
}
function closeBanModal() { document.getElementById("banModal").classList.add("hidden-view"); targetBanUserId = null; }
async function executeBanToggle() {
    if (!targetBanUserId) return;
    document.getElementById("banModalConfirmBtn").innerText = "Processing...";
    try {
        await sbClient.from('profiles').update({ is_banned: !targetBanStatus }).eq('id', targetBanUserId);
        showToast(targetBanStatus ? "User unbanned." : "User banned.", "success");
    } catch (e) {
        showToast("Error: " + e.message, "error");
    }
    closeBanModal(); loadAdminUsersTable(); loadAdminDashboard();
}

async function openViewUserModal(userId, name, college) {
    document.getElementById('viewUserName').innerText = name;
    document.getElementById('viewUserCollege').innerText = college && college !== 'undefined' ? college : 'Independent';
    const hB = document.getElementById('viewUserHistoryBody');
    hB.innerHTML = '<tr><td colspan="3" class="p-4 text-center text-gray-500 text-xs">Loading records...</td></tr>';
    document.getElementById('adminViewUserModal').classList.remove('hidden-view');
    const { data: scores } = await sbClient.from('scores').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (scores && scores.length > 0) {
        document.getElementById('viewUserPb').innerText = Math.max(...scores.map(s => s.wpm));
        document.getElementById('viewUserAcc').innerText = Math.round(scores.reduce((sum, s) => sum + s.accuracy, 0) / scores.length) + '%';
        document.getElementById('viewUserMatches').innerText = scores.length;
        hB.innerHTML = scores.map(s => `<tr class="hover:bg-white/5 transition-colors"><td class="p-3 text-gray-400 font-mono whitespace-nowrap">${new Date(s.created_at).toLocaleString([],{dateStyle:'short',timeStyle:'short'})}</td><td class="p-3 text-right text-ccse-orange font-bold mono">${s.wpm}</td><td class="p-3 text-right text-gray-300 mono">${s.accuracy}%</td></tr>`).join('');
    } else {
        document.getElementById('viewUserPb').innerText = '0';
        document.getElementById('viewUserAcc').innerText = '0%';
        document.getElementById('viewUserMatches').innerText = '0';
        hB.innerHTML = '<tr><td colspan="3" class="p-6 text-center text-gray-500 text-xs italic">No battle records found.</td></tr>';
    }
}
function closeViewUserModal() { document.getElementById('adminViewUserModal').classList.add('hidden-view'); }

function validateEventTimeline() {
    const rS_val = document.getElementById('evRegStart').value;
    const rE_val = document.getElementById('evRegEnd').value;
    const eS_val = document.getElementById('evStart').value;
    const eE_val = document.getElementById('evEnd').value;

    const badge = document.getElementById('timelineBadge');
    const btn = document.getElementById('evSubmitBtn');
    if(!badge || !btn) return;

    const liAll = document.getElementById('check-dates-filled');
    const liMid = document.getElementById('check-reg-to-event');

    const setVal = (el, valid, text) => {
        if(!el) return;
        el.innerHTML = `<span class="w-4">${valid ? '\u2705' : '\u274C'}</span> ${text}`;
        el.className = valid ? 'text-green-400 flex items-center gap-2' : 'text-red-400 flex items-center gap-2';
    };
    const resetVal = (el, text) => {
        if(!el) return;
        el.innerHTML = `<span class="w-4 text-xs">\u26AA</span> ${text}`;
        el.className = 'text-gray-500 flex items-center gap-2';
    };

    if (!rS_val || !rE_val || !eS_val || !eE_val) {
        setVal(liAll, false, "All dates configured");
        resetVal(liMid, "Registration ends before Event begins");
        disableSubmitBtn(); return;
    } else {
        setVal(liAll, true, "All dates configured");
    }

    const rE = new Date(rE_val);
    const eS = new Date(eS_val);

    let isValid = true;

    if (rE >= eS) { setVal(liMid, false, "Registration must end before Event begins"); isValid = false; }
    else { setVal(liMid, true, "Registration ends before Event begins"); }

    if (isValid) {
        badge.innerText = "VALID";
        badge.className = "px-2 py-0.5 rounded text-[8px] font-bold bg-green-500/20 text-green-400 border border-green-500/30 tracking-widest";
        btn.disabled = false;
        btn.innerText = "CREATE EVENT";
        btn.className = "w-full py-4 rounded-xl bg-ccse-orange hover:bg-[#c95b12] text-white font-black text-lg transition-all active:scale-95 shadow-[0_0_20px_rgba(230,106,25,0.4)] mt-2";
    } else {
        disableSubmitBtn();
    }

    function disableSubmitBtn() {
        badge.innerText = "INVALID";
        badge.className = "px-2 py-0.5 rounded text-[8px] font-bold bg-red-500/20 text-red-400 border border-red-500/30 tracking-widest";
        btn.disabled = true;
        btn.innerText = "FIX TIMELINE TO CREATE";
        btn.className = "w-full py-4 rounded-xl bg-gray-700 border border-gray-600 text-gray-400 font-black text-lg transition-all mt-2 cursor-not-allowed";
    }
}

function openCreateEventModal() {
    const form = document.getElementById('createEventForm');
    if (form) form.reset();
    parsedEventWords = [];
    const wordCount = document.getElementById('evWordCount');
    if(wordCount) wordCount.classList.add('hidden-view');

    ['evRegStart', 'evRegEnd', 'evStart', 'evEnd'].forEach(id => {
        const el = document.getElementById(id);
        if(el) el.value = "";
    });
    ['evReg', 'evEvent'].forEach(id => {
        const textEl = document.getElementById('text-'+id);
        const dispEl = document.getElementById('display-'+id);
        if(textEl) textEl.innerText = "Select Start & End Date";
        if(dispEl) {
            dispEl.classList.replace('border-green-500/50', 'border-ccse-maroon');
            dispEl.classList.remove('text-white', 'font-bold');
        }
    });

    validateEventTimeline();
    document.getElementById('createEventModal').classList.remove('hidden-view');
}

function closeCreateEventModal() { document.getElementById('createEventModal').classList.add('hidden-view'); }

const evWordsFile = document.getElementById('evWordsFile');
if (evWordsFile) {
    evWordsFile.addEventListener('change', function(e) {
        const file = e.target.files[0];
        const display = document.getElementById('evWordCount');
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const text = e.target.result;
                let words = text.split(/[\s,]+/).map(w => w.trim().toLowerCase().replace(/[^a-z]/g, '')).filter(w => w.length > 0);
                parsedEventWords = [...new Set(words)];
                const duplicatesRemoved = words.length - parsedEventWords.length;
                let msg = `${parsedEventWords.length} unique words loaded.`;
                if(duplicatesRemoved > 0) msg += ` (Removed ${duplicatesRemoved} duplicates)`;
                if(display) {
                    display.innerText = msg;
                    display.classList.remove('hidden-view');
                }
            };
            reader.readAsText(file);
        } else {
            parsedEventWords = [];
            if(display) display.classList.add('hidden-view');
        }
    });
}

const createEventForm = document.getElementById('createEventForm');
if (createEventForm) {
    createEventForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if(parsedEventWords.length < 15) return showToast("Text file must contain at least 15 valid words.", 'error');

        const btn = document.getElementById('evSubmitBtn');
        const title = document.getElementById('evTitle').value;
        const rS = document.getElementById('evRegStart').value;
        const rE = document.getElementById('evRegEnd').value;
        const eS = document.getElementById('evStart').value;
        const eE = document.getElementById('evEnd').value;

        btn.innerText = "CREATING...";
        btn.disabled = true;
        const { error } = await sbClient.from('events').insert({
            title: title, reg_start: rS, reg_end: rE, event_start: eS, event_end: eE, words: parsedEventWords
        });

        if(error) {
            showToast(error.message, 'error');
            btn.innerText = "CREATE EVENT";
            btn.disabled = false;
        }
        else {
            showToast("Event created successfully!", 'success');
            closeCreateEventModal();
            loadAdminEventsTable();
        }
    });
}
