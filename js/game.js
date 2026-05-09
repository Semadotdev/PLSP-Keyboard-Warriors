function startChallenge(eventId = null, encodedWords = null) {
    if(!currentUser) { openAuth('login'); showToast("You must be logged in to start.", "error"); return; }
    isSaving = false; finishedRounds = []; roundHistory = [];
    if (eventId && encodedWords) {
        activeEventId = eventId;
        currentWordsList = JSON.parse(decodeURIComponent(encodedWords));
        document.getElementById("gameEventBadge").classList.remove('hidden-view');
    } else {
        activeEventId = null;
        currentWordsList = GLOBAL_WORDS;
        document.getElementById("gameEventBadge").classList.add('hidden-view');
    }
    switchView('gameView');
    startRound(1);
}

function endGameAndReturn() {
    document.getElementById("resultsModal").classList.add("hidden-view");
    switchView('playerDashboardView');
}

function startRound(r) {
    currentRound = r;
    document.getElementById("roundNum").innerText = r;
    clearInterval(interval);
    wIndex=0; cIndex=0; total=0; correct=0; timer=30; playing=false;
    document.getElementById("time").innerText=30;
    document.getElementById("wpm").innerText=0;
    document.getElementById("acc").innerText=100;
    words = [...currentWordsList].sort(() => Math.random() - 0.5).slice(0, 15);
    const container = document.getElementById("text");
    container.innerHTML = "";
    words.forEach((w,i)=>{
        let span=document.createElement("span");
        span.className="inline-block mr-3 sm:mr-5 mb-2 transition-all";
        w.split("").forEach((c,j)=>{ let ch=document.createElement("span"); ch.innerText=c; ch.id=`c-${i}-${j}`; span.appendChild(ch); });
        container.appendChild(span);
    });
    updateCursor();
    document.removeEventListener("keydown", handleKeydown);
    document.addEventListener("keydown", handleKeydown);
    const mkb = document.getElementById("mobileKb");
    mkb.value = "";
    mkb.focus();
    document.getElementById("textContainer").onclick = () => mkb.focus();
    mkb.oninput = (e) => {
        if (e.inputType === 'deleteContentBackward') { type({ key: 'Backspace' }); }
        else if (mkb.value.length > 0) { type({ key: mkb.value.slice(-1) }); }
        mkb.value = "";
    };
}

function handleKeydown(e) {
    const mkb = document.getElementById("mobileKb");
    if (document.getElementById("gameView").classList.contains("hidden-view")) return;
    if (e.keyCode === 229 || e.key === "Unidentified") return;
    type(e);
    if (e.target === mkb) e.preventDefault();
}

function updateCursor() {
    document.querySelectorAll(".cursor").forEach(e=>e.classList.remove("cursor"));
    let el=document.getElementById(`c-${wIndex}-${cIndex}`);
    if(el) el.classList.add("cursor");
}

function updateLiveStats() {
    let tE = (30 - timer) / 60;
    document.getElementById("wpm").innerText = tE > 0 ? Math.round((correct / 5) / tE) : 0;
    document.getElementById("acc").innerText = total > 0 ? Math.round((correct / total) * 100) : 100;
}

function type(e){
    if(timer <= 0 || isSaving) return;
    if(e.key.length > 1 && e.key !== "Backspace" && e.key !== " ") return;
    if(!playing) {
        playing = true;
        interval = setInterval(()=>{
            timer--;
            document.getElementById("time").innerText = timer;
            if(timer <= 0) { clearInterval(interval); endRound(false); }
            updateLiveStats();
        }, 1000);
    }
    let word = words[wIndex];
    if(e.key === "Backspace") {
        if(cIndex > 0) {
            cIndex--; total--;
            let el = document.getElementById(`c-${wIndex}-${cIndex}`);
            if(el.classList.contains("text-white")) correct--;
            el.className = "";
            updateCursor();
            updateLiveStats();
        }
        return;
    }
    if(e.key === " ") {
        if(typeof e.preventDefault === 'function') e.preventDefault();
        if (cIndex > 0) {
            let skipped = word.length - cIndex;
            if (skipped > 0) {
                total += skipped;
                for (let k = cIndex; k < word.length; k++) {
                    let el = document.getElementById(`c-${wIndex}-${k}`);
                    if(el) el.className = "text-ccse-maroon opacity-50";
                }
            }
            if (wIndex === words.length - 1) { clearInterval(interval); document.removeEventListener("keydown", handleKeydown); updateLiveStats(); endRound(true); return; }
            wIndex++; cIndex = 0; updateCursor(); updateLiveStats();
        }
        return;
    }
    if(cIndex < word.length){
        let el = document.getElementById(`c-${wIndex}-${cIndex}`);
        total++;
        if(e.key === word[cIndex]) {
            el.className = "text-white font-bold drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]";
            correct++;
        } else {
            el.className = "text-ccse-orange font-bold";
        }
        cIndex++;
        updateCursor();
        updateLiveStats();
        if (wIndex === words.length - 1 && cIndex === word.length) {
            clearInterval(interval);
            document.removeEventListener("keydown", handleKeydown);
            endRound(true);
        }
    }
}

function endRound(finishedAll) {
    clearInterval(interval);
    let timeElapsed = (30 - timer) / 60;
    let rWpm = Math.round((correct / 5) / timeElapsed);
    let rAcc = total > 0 ? Math.round((correct / total) * 100) : 100;
    roundHistory.push({ wpm: rWpm, acc: rAcc });
    if(finishedAll) finishedRounds.push(`Round ${currentRound}`);
    if (currentRound < MAX_ROUNDS) {
        document.getElementById("transitionOverlay").classList.remove("hidden-view");
        document.getElementById("transRoundCompleted").innerText = currentRound;
        document.getElementById("transWpm").innerText = rWpm;
        document.getElementById("transAcc").innerText = rAcc;
    } else {
        finalizeGame();
    }
}

function startNextRound() {
    document.getElementById("transitionOverlay").classList.add("hidden-view");
    startRound(currentRound + 1);
}

async function finalizeGame() {
    if(isSaving) return;
    isSaving = true;
    const avgWpm = Math.round(roundHistory.reduce((sum, r) => sum + r.wpm, 0) / MAX_ROUNDS);
    const avgAcc = Math.round(roundHistory.reduce((sum, r) => sum + r.acc, 0) / MAX_ROUNDS);
    const roundsStr = finishedRounds.length ? finishedRounds.join(", ") : "";
    document.getElementById("finalWpm").innerText = avgWpm;
    document.getElementById("finalAcc").innerHTML = `${avgAcc}<span class="text-xl sm:text-2xl text-gray-500">%</span>`;
    let targetTable = activeEventId ? 'event_scores' : 'scores';
    let insertData = { user_id: currentUser.id, wpm: avgWpm, accuracy: avgAcc, rounds_finished: roundsStr };
    if(activeEventId) insertData.event_id = activeEventId;
    if (currentUser) { await sbClient.from(targetTable).insert([insertData]); }
    const leaderboard = await getLeaderboardData(targetTable, activeEventId, 5);
    document.getElementById("resultModalLbTitle").innerText = activeEventId ? "\u{1F3C6} EVENT TOP 5" : "\u{1F3C6} GLOBAL TOP 5";
    const lbContainer = document.getElementById("leaderboardList");
    lbContainer.innerHTML = "";
    leaderboard.forEach((player, index) => {
        let rankBadge = index === 0 ? "\u{1F947}" : index === 1 ? "\u{1F948}" : index === 2 ? "\u{1F949}" : `${index + 1}`;
        let bgClass = player.isUser ? "bg-ccse-orange/20 border-ccse-orange/50" : "bg-ccse-dark/80 border-ccse-maroon";
        let textClass = player.isUser ? "text-ccse-orange font-bold drop-shadow-md" : "text-white";
        let collegeAcr = player.collegeFull !== 'Independent' ? player.collegeFull.split(' ').map(w=>w[0]).join('').substring(0,4).toUpperCase() : 'UNK';
        lbContainer.innerHTML += `
            <div class="flex items-center justify-between p-3 sm:p-4 rounded-xl sm:rounded-2xl border ${bgClass} shadow-inner transition-all">
                <div class="flex items-center gap-3 sm:gap-4"><div class="w-6 sm:w-8 text-center text-lg sm:text-xl font-bold text-gray-500">${rankBadge}</div><div><div class="${textClass} text-base sm:text-lg font-bold leading-tight">${player.name}</div><div class="text-[9px] sm:text-[10px] text-gray-500 font-mono mt-0.5 uppercase tracking-widest">${collegeAcr}</div></div></div>
                <div class="text-right mono"><div class="font-black text-ccse-orange text-xl sm:text-2xl drop-shadow-md">${player.wpm}</div><div class="text-[9px] sm:text-[10px] text-gray-400">WPM</div></div>
            </div>`;
    });
    document.getElementById("resultsModal").classList.remove("hidden-view");
    loadPlayerDashboard();
}
