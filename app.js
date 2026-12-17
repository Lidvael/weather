const LAT = 53.71;
const LON = 91.69;
const API = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code,wind_speed_10m,is_day&hourly=temperature_2m,wind_speed_10m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FKrasnoyarsk&wind_speed_unit=ms&forecast_days=7`;
const FETCH_TIMEOUT_MS = 10000;
const DEBUG_DISPLAY_TEMP = null;

const WMO = {
    0: ['Ясно','☀️','🌙'],
    1: ['Малооблачно','🌤️','🌙'],
    2: ['Облачно','⛅','☁️'],
    3: ['Пасмурно','☁️','☁️'],
    45: ['Туман','🌫️','🌫️'],
    48: ['Изморозь','🌫️','🌫️'],
    51: ['Морось','🌦️','🌧️'],
    53: ['Морось','🌦️','🌧️'],
    55: ['Сильная морось','🌧️','🌧️'],
    61: ['Дождь','🌦️','🌧️'],
    63: ['Умеренный дождь','🌧️','🌧️'],
    65: ['Сильный дождь','🌧️','🌧️'],
    66: ['Ледяной дождь','🌧️','🌧️'],
    67: ['Ледяной ливень','🌧️','🌧️'],
    71: ['Снег','🌨️','🌨️'],
    73: ['Умеренный снег','🌨️','🌨️'],
    75: ['Сильный снег','❄️','❄️'],
    77: ['Снежные зёрна','🌨️','🌨️'],
    80: ['Ливень','🌦️','🌧️'],
    81: ['Сильный ливень','🌧️','🌧️'],
    82: ['Шторм','⛈️','⛈️'],
    85: ['Снегопад','🌨️', '🌨️'],
    86: ['Сильный снегопад','❄️','❄️'],
    95: ['Гроза','⛈️','⛈️'],
    96: ['Гроза с градом','⛈️','⛈️'],
    99: ['Гроза с градом','⛈️','⛈️'],
};

const DAYS_SHORT = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб'];
const MONTHS = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];

function getWmo(code, isDay) {
    const w = WMO[code] || ['Неизвестно','❓','❓'];
    return { desc: w[0], icon: isDay ? w[1] : w[2] };
}

function formatDay(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return 'Сегодня';
    if (d.toDateString() === tomorrow.toDateString()) return 'Завтра';
    return DAYS_SHORT[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
}

function getTodayRemainingStats(hourly) {
    const now = new Date();
    const todayKey =
        `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const todayIdx = [];
    const remainingIdx = [];

    for (let i = 0; i < hourly.time.length; i++) {
        const t = hourly.time[i];
        if (!t || !t.startsWith(todayKey)) continue;
        todayIdx.push(i);
        if (new Date(t).getTime() >= now.getTime()) {
            remainingIdx.push(i);
        }
    }

    const sourceIdx = remainingIdx.length ? remainingIdx : todayIdx;
    const temps = sourceIdx
        .map(i => hourly.temperature_2m[i])
        .filter(v => typeof v === 'number' && Number.isFinite(v));
    const winds = sourceIdx
        .map(i => hourly.wind_speed_10m[i])
        .filter(v => typeof v === 'number' && Number.isFinite(v));

    return {
        maxTemp: temps.length ? Math.max(...temps) : null,
        minTemp: temps.length ? Math.min(...temps) : null,
        maxWind: winds.length ? Math.max(...winds) : null
    };
}

async function fetchWeather() {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
        const res = await fetch(API, { cache: 'no-store', signal: controller.signal });
        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        renderCurrent(data.current, data.hourly);
        renderHourly(data.hourly);
        renderForecast(data.daily);
        document.getElementById('updateTime').textContent =
            'обновлено ' + new Date().toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'});
    } catch (e) {
        document.getElementById('currentDesc').textContent = 'Ошибка загрузки данных';
        document.getElementById('updateTime').textContent = 'нет подключения к погоде';
        console.error(e);
    } finally {
        clearTimeout(timeoutId);
    }
}

function renderCurrent(c, hourly) {
    const w = getWmo(c.weather_code, c.is_day);
    const currentWind = Math.round(c.wind_speed_10m);
    const stats = getTodayRemainingStats(hourly);
    const liveCurrentTemp = Math.round(c.temperature_2m);
    const liveMaxTempToday = stats.maxTemp !== null ? Math.round(stats.maxTemp) : liveCurrentTemp;
    const liveMinTempToday = stats.minTemp !== null ? Math.round(stats.minTemp) : liveCurrentTemp;
    const maxWindToday = stats.maxWind !== null ? Math.round(stats.maxWind) : currentWind;
    const currentTemp = DEBUG_DISPLAY_TEMP ?? liveCurrentTemp;
    const maxTempToday = DEBUG_DISPLAY_TEMP ?? liveMaxTempToday;
    const minTempToday = DEBUG_DISPLAY_TEMP ?? liveMinTempToday;

    document.getElementById('currentIcon').textContent = w.icon;
    document.getElementById('currentTemp').textContent = String(currentTemp);
    document.getElementById('todayMaxTemp').textContent = maxTempToday + '°';
    document.getElementById('todayMinTemp').textContent = minTempToday + '°';
    document.getElementById('currentDesc').innerHTML = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/>
        </svg>
        <span>${currentWind} м/с</span>
        <span class="wind-max">(${maxWindToday} м/с)</span>
    `;
}

function renderHourly(h) {
    const container = document.getElementById('hourlyScroll');
    const now = new Date();
    const currentHour = now.getHours();
    let html = '';
    const startIdx = h.time.findIndex(t => new Date(t).getHours() === currentHour && new Date(t).getDate() === now.getDate());
    const start = startIdx >= 0 ? startIdx : 0;
    
    for (let i = start; i < Math.min(start + 24, h.time.length - 1); i += 2) {
        // Stop if not today anymore
        if (new Date(h.time[i]).getDate() !== now.getDate()) break;

        const isNow = i === start;
        const code = Math.max(h.weather_code[i], h.weather_code[i+1] !== undefined ? h.weather_code[i+1] : h.weather_code[i]);
        const w = getWmo(code, h.is_day ? h.is_day[i] : 1);
        
        const t1 = h.temperature_2m[i];
        const t2 = h.temperature_2m[i+1] !== undefined ? h.temperature_2m[i+1] : t1;
        const avgTemp = Math.round((t1 + t2) / 2);
        
        const h1 = new Date(h.time[i]).getHours().toString().padStart(2,'0');
        const h2 = new Date(h.time[i+1] || h.time[i]).getHours().toString().padStart(2,'0');
        let timeStr = `${h1}-${h2}`;
        if (isNow && h1 === h2) timeStr = 'Сейчас';
        else if (isNow) timeStr = `Сейчас`;
        
        html += `<div class="hourly-item${isNow ? ' now' : ''}">
            <span class="h-time">${timeStr}</span>
            <span class="h-temp">${avgTemp}°</span>
            <span class="h-icon">${w.icon}</span>
        </div>`;
    }
    container.innerHTML = html;
}

function renderForecast(d) {
    const container = document.getElementById('forecastList');
    const allMin = Math.min(...d.temperature_2m_min);
    const allMax = Math.max(...d.temperature_2m_max);
    const range = allMax - allMin || 1;
    let html = '';
    for (let i = 0; i < d.time.length; i++) {
        const w = getWmo(d.weather_code[i], true);
        const lo = Math.round(d.temperature_2m_min[i]);
        const hi = Math.round(d.temperature_2m_max[i]);
        const left = ((d.temperature_2m_min[i] - allMin) / range) * 100;
        const width = ((d.temperature_2m_max[i] - d.temperature_2m_min[i]) / range) * 100;
        html += `<div class="forecast-item">
            <span class="forecast-day">${formatDay(d.time[i])}</span>
            <span class="forecast-icon">${w.icon}</span>
            <div class="forecast-bar"><div class="forecast-bar-fill" style="left:${left}%;width:${Math.max(width,8)}%"></div></div>
            <span class="forecast-temps"><span class="hi">${hi}°</span><span class="lo">${lo}°</span></span>
        </div>`;
    }
    container.innerHTML = html;
}

// Init
fetchWeather();
setInterval(fetchWeather, 30 * 60 * 1000);

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
