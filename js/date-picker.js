const dpHour = document.getElementById("dpHour");
const dpMinute = document.getElementById("dpMinute");

if (dpHour && dpMinute) {
    for(let i=1; i<=12; i++) { let opt = document.createElement('option'); opt.value = i; opt.text = i.toString().padStart(2, '0'); dpHour.add(opt); }
    for(let i=0; i<60; i+=5) { let opt = document.createElement('option'); opt.value = i; opt.text = i.toString().padStart(2, '0'); dpMinute.add(opt); }
}

function updateTimeDropdowns(dateObj) {
    if (!dpHour) return;
    let h = dateObj.getHours();
    let ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12; h = h ? h : 12;
    let m = Math.round(dateObj.getMinutes() / 5) * 5;
    if(m === 60) m = 55;
    document.getElementById('dpHour').value = h;
    document.getElementById('dpMinute').value = m;
    document.getElementById('dpAmPm').value = ampm;
}

function renderCalendar() {
    const grid = document.getElementById('dpGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const year = dpCurrentDate.getFullYear();
    const month = dpCurrentDate.getMonth();
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    document.getElementById('dpMonthYear').innerText = `${monthNames[month]} ${year}`;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    today.setHours(0,0,0,0);
    let targetDate = dpActiveTab === 'start' ? dpStartDate : dpEndDate;
    for(let i=0; i<firstDay; i++) { grid.innerHTML += `<div></div>`; }
    for(let i=1; i<=daysInMonth; i++) {
        const dateObj = new Date(year, month, i);
        const isPast = dateObj < today;
        let isSelected = targetDate.getDate() === i && targetDate.getMonth() === month && targetDate.getFullYear() === year;
        let cls = "calendar-day";
        if(isPast) cls += " disabled";
        if(isSelected) cls += " selected";
        grid.innerHTML += `<div class="${cls}" onclick="selectDate(${i})">${i}</div>`;
    }
}

function openDualDatePicker(startId, endId, displayId, title) {
    dpTargetIdStart = startId;
    dpTargetIdEnd = endId;
    dpDisplayId = displayId;
    document.getElementById('dpTitle').innerText = title;
    let existingStart = document.getElementById(startId).value;
    let existingEnd = document.getElementById(endId).value;
    dpStartDate = existingStart ? new Date(existingStart) : new Date();
    if (existingEnd) {
        dpEndDate = new Date(existingEnd);
    } else {
        dpEndDate = new Date();
        dpEndDate.setHours(dpEndDate.getHours() + 1);
    }
    switchDpTab('start');
    document.getElementById('dualDatePickerModal').classList.remove('hidden-view');
}

function closeDualDatePicker() {
    document.getElementById('dualDatePickerModal').classList.add('hidden-view');
}

function switchDpTab(tab) {
    dpActiveTab = tab;
    const btnClassActive = "flex-1 py-2 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-widest bg-ccse-orange text-white shadow transition-all";
    const btnClassInactive = "flex-1 py-2 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-widest text-gray-400 hover:text-white transition-all";
    if(tab === 'start') {
        document.getElementById('dpTabStart').className = btnClassActive;
        document.getElementById('dpTabEnd').className = btnClassInactive;
        dpCurrentDate = new Date(dpStartDate);
    } else {
        document.getElementById('dpTabEnd').className = btnClassActive;
        document.getElementById('dpTabStart').className = btnClassInactive;
        dpCurrentDate = new Date(dpEndDate);
    }
    updateTimeDropdowns(tab === 'start' ? dpStartDate : dpEndDate);
    renderCalendar();
}

function changeMonth(dir) {
    dpCurrentDate.setMonth(dpCurrentDate.getMonth() + dir);
    renderCalendar();
}

function selectDate(day) {
    let targetDate = dpActiveTab === 'start' ? dpStartDate : dpEndDate;
    targetDate.setFullYear(dpCurrentDate.getFullYear());
    targetDate.setMonth(dpCurrentDate.getMonth());
    targetDate.setDate(day);
    renderCalendar();
}

function syncTime() {
    let h = parseInt(document.getElementById('dpHour').value);
    let m = parseInt(document.getElementById('dpMinute').value);
    let ampm = document.getElementById('dpAmPm').value;
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    let targetDate = dpActiveTab === 'start' ? dpStartDate : dpEndDate;
    targetDate.setHours(h, m, 0, 0);
}

if (dpHour) document.getElementById('dpHour').addEventListener('change', syncTime);
if (dpMinute) document.getElementById('dpMinute').addEventListener('change', syncTime);
const dpAmPm = document.getElementById('dpAmPm');
if (dpAmPm) dpAmPm.addEventListener('change', syncTime);

function confirmDualDatePicker() {
    if(dpStartDate >= dpEndDate) {
        return showToast("End date/time must be after Start date/time.", "error");
    }
    document.getElementById(dpTargetIdStart).value = dpStartDate.toISOString();
    document.getElementById(dpTargetIdEnd).value = dpEndDate.toISOString();
    const fStart = dpStartDate.toLocaleString([], {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
    const fEnd = dpEndDate.toLocaleString([], {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
    document.getElementById('text-' + dpDisplayId).innerText = `${fStart} \u2014 ${fEnd}`;
    document.getElementById('display-' + dpDisplayId).classList.replace('border-ccse-maroon', 'border-green-500/50');
    document.getElementById('display-' + dpDisplayId).classList.add('text-white', 'font-bold');
    closeDualDatePicker();
    validateEventTimeline();
}
