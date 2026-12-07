//auth.js 25101198 체 아담 하리스 빈 체 모하마드 슈크리

let currentUser = null;
let savedPlaces = [];
let savedTrips = [];

const messageState = {};

function t(key) {
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'ko';
    return (translations[lang] && translations[lang][key]) || key;
}

function showMessage(elId, key, type = 'error') {
    messageState[elId] = key ? { key, type } : null;
    const el = document.getElementById(elId);
    if (!el) return;
    if (!key) {
        el.textContent = '';
        el.className = 'form-message';
        return;
    }
    el.textContent = t(key);
    el.className = `form-message ${type}`;
}

async function api(method, path, body) {
    try {
        const res = await fetch('/api' + path, {
            method,
            headers: body ? { 'Content-Type': 'application/json' } : {},
            credentials: 'same-origin',
            body: body ? JSON.stringify(body) : undefined
        });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            return { ok: false, error: 'SERVER_OFFLINE' };
        }
        const data = await res.json();
        return res.ok ? { ok: true, data } : { ok: false, error: data.error || 'UNKNOWN' };
    } catch (error) {
        return { ok: false, error: 'SERVER_OFFLINE' };
    }
}

function errKey(code) {
    return `err_${code}`;
}

function renderAuthUI() {
    const loggedOut = document.getElementById('authLoggedOut');
    const loggedIn = document.getElementById('authLoggedIn');
    const savedBody = document.getElementById('savedBody');
    const savedHint = document.getElementById('savedLoginHint');
    if (!loggedOut || !loggedIn) return;

    loggedOut.classList.toggle('hidden', !!currentUser);
    loggedIn.classList.toggle('hidden', !currentUser);
    savedBody.classList.toggle('hidden', !currentUser);
    savedHint.classList.toggle('hidden', !!currentUser);

    if (currentUser) {
        document.getElementById('authWelcome').textContent = t('welcomeText').replace('{name}', currentUser.username);
    }

    Object.keys(messageState).forEach(id => {
        const state = messageState[id];
        if (state) showMessage(id, state.key, state.type);
    });

    renderSavedLists();
}

function makeListItem(mainText, subText, onOpen, onDelete) {
    const li = document.createElement('li');

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'saved-item-btn';

    const nameEl = document.createElement('strong');
    nameEl.textContent = mainText; 
    const subEl = document.createElement('small');
    subEl.textContent = subText;
    openBtn.append(nameEl, subEl);
    openBtn.addEventListener('click', onOpen);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'saved-del';
    delBtn.textContent = '×';
    delBtn.title = t('deleteLabel');
    delBtn.setAttribute('aria-label', t('deleteLabel'));
    delBtn.addEventListener('click', onDelete);

    li.append(openBtn, delBtn);
    return li;
}

function renderSavedLists() {
    const placeList = document.getElementById('placeList');
    const tripList = document.getElementById('tripList');
    if (!placeList || !tripList) return;

    placeList.innerHTML = '';
    tripList.innerHTML = '';

    if (savedPlaces.length === 0) {
        placeList.innerHTML = `<li class="saved-empty">${t('noSavedPlaces')}</li>`;
    }
    savedPlaces.forEach(place => {
        const elevText = typeof place.elevation === 'number' ? ` · ${place.elevation} m` : '';
        const sub = `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}${elevText}`;
        placeList.appendChild(makeListItem(
            place.name,
            sub,
            () => jumpToCoordinates(place.lat, place.lng),
            () => deletePlace(place.id)
        ));
    });

    if (savedTrips.length === 0) {
        tripList.innerHTML = `<li class="saved-empty">${t('noSavedTrips')}</li>`;
    }
    savedTrips.forEach(trip => {
        const sub = `${trip.points.length} ${t('pointsUnit')} · ${formatDistanceText(trip.distanceM)}`;
        tripList.appendChild(makeListItem(
            trip.name,
            sub,
            () => loadTrip(trip),
            () => deleteTrip(trip.id)
        ));
    });
}

async function submitAuth(mode) {
    const username = document.getElementById('authUsername').value.trim();
    const password = document.getElementById('authPassword').value;

    const result = await api('POST', mode === 'register' ? '/register' : '/login', { username, password });
    if (!result.ok) {
        showMessage('authError', errKey(result.error), 'error');
        return;
    }

    showMessage('authError', null);
    currentUser = result.data.user;
    document.getElementById('authPassword').value = '';
    await loadSaved();
    renderAuthUI();
}

async function logout() {
    await api('POST', '/logout');
    currentUser = null;
    savedPlaces = [];
    savedTrips = [];
    if (typeof clearMeasurement === 'function') {
        clearMeasurement();
    }
    showMessage('saveStatus', null);

    const measureToggle = document.getElementById('toggleMeasure');
    if (measureToggle && measureToggle.checked) {
        measureToggle.checked = false;
        measureToggle.dispatchEvent(new Event('change'));
    }

    renderAuthUI();
}

async function loadSaved() {
    const [places, trips] = await Promise.all([api('GET', '/places'), api('GET', '/trips')]);
    savedPlaces = places.ok ? places.data.places : [];
    savedTrips = trips.ok ? trips.data.trips : [];
}

async function saveCurrentPlace() {
    if (!lastClickedData) {
        showMessage('saveStatus', 'err_NO_PLACE', 'error');
        return;
    }
    if (lastClickedData.isLoading) {
        showMessage('saveStatus', 'err_ELEV_LOADING', 'error');
        return;
    }

    const { lat, lng, elevation } = lastClickedData;
    const nameInput = document.getElementById('saveName');
    const name = nameInput.value.trim() || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

    const result = await api('POST', '/places', { name, lat, lng, elevation });
    if (!result.ok) {
        showMessage('saveStatus', errKey(result.error), 'error');
        return;
    }
    savedPlaces.unshift(result.data.place);
    nameInput.value = '';
    showMessage('saveStatus', 'msg_placeSaved', 'ok');
    renderSavedLists();
}

async function deletePlace(id) {
    const result = await api('DELETE', `/places/${id}`);
    if (!result.ok) {
        showMessage('saveStatus', errKey(result.error), 'error');
        return;
    }
    savedPlaces = savedPlaces.filter(p => p.id !== id);
    renderSavedLists();
}

async function saveCurrentTrip() {
    if (measurePoints.length < 2) {
        showMessage('saveStatus', 'err_NO_ROUTE', 'error');
        return;
    }

    const points = measurePoints.map(pt => ({
        lat: pt.latlng.lat,
        lng: pt.latlng.lng,
        elevation: typeof pt.elevation === 'number' ? pt.elevation : null
    }));
    const distanceM = calculateTotalDistance(measurePoints);

    const nameInput = document.getElementById('saveName');
    const name = nameInput.value.trim() || `${t('defaultTripName')} ${savedTrips.length + 1}`;

    const result = await api('POST', '/trips', { name, points, distanceM });
    if (!result.ok) {
        showMessage('saveStatus', errKey(result.error), 'error');
        return;
    }
    savedTrips.unshift(result.data.trip);
    nameInput.value = '';
    showMessage('saveStatus', 'msg_tripSaved', 'ok');
    renderSavedLists();
}

async function deleteTrip(id) {
    const result = await api('DELETE', `/trips/${id}`);
    if (!result.ok) {
        showMessage('saveStatus', errKey(result.error), 'error');
        return;
    }
    savedTrips = savedTrips.filter(tr => tr.id !== id);
    renderSavedLists();
}

function loadTrip(trip) {
    clearMeasurement();

    trip.points.forEach(pt => {
        const latlng = L.latLng(pt.lat, pt.lng);
        measurePoints.push({ latlng, elevation: pt.elevation });
        measureMarkers.push(L.circleMarker(latlng, {
            radius: 6,
            fillColor: "#e11d48",
            color: "#ffffff",
            weight: 2,
            opacity: 1,
            fillOpacity: 0.95
        }).addTo(map));
    });

    redrawMeasurePath();
    renderMeasureUI();
    map.fitBounds(measurePoints.map(pt => pt.latlng), { padding: [40, 40] });
}

function initAuth() {
    document.getElementById('loginBtn').addEventListener('click', () => submitAuth('login'));
    document.getElementById('registerBtn').addEventListener('click', () => submitAuth('register'));
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('savePlaceBtn').addEventListener('click', saveCurrentPlace);
    document.getElementById('saveTripBtn').addEventListener('click', saveCurrentTrip);
    document.getElementById('authPassword').addEventListener('keydown', e => {
        if (e.key === 'Enter') submitAuth('login');
    });

    api('GET', '/me').then(async result => {
        if (result.ok && result.data.user) {
            currentUser = result.data.user;
            await loadSaved();
        } else if (!result.ok && result.error === 'SERVER_OFFLINE') {
            showMessage('authError', 'err_SERVER_OFFLINE', 'error');
        }
        renderAuthUI();
    });
}

initAuth();