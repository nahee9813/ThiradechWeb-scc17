// app.js — โค้ดหลักสำหรับดึงข้อมูลพยากรณ์อากาศจาก Open-Meteo (ฟรี ไม่ต้องใช้ API key)

const POPULAR_NAMES = ["กรุงเทพมหานคร", "เชียงใหม่", "ขอนแก่น", "ชลบุรี", "ภูเก็ต", "สงขลา"];
const RECENT_KEY = "thirdech_recent_provinces";
const CC17_KEY = "thirdech_cc17_mode";

// แปลงรหัสสภาพอากาศ WMO ของ Open-Meteo เป็นภาษาไทย + ไอคอน + ธีม
const WMO_MAP = {
  0: { text: "ท้องฟ้าแจ่มใส", icon: "☀️", nightIcon: "🌙", theme: "sunny" },
  1: { text: "โปร่งเป็นส่วนใหญ่", icon: "🌤️", nightIcon: "🌙", theme: "sunny" },
  2: { text: "มีเมฆบางส่วน", icon: "⛅", nightIcon: "☁️", theme: "day" },
  3: { text: "มีเมฆมาก", icon: "☁️", nightIcon: "☁️", theme: "cloudy" },
  45: { text: "มีหมอก", icon: "🌫️", nightIcon: "🌫️", theme: "cloudy" },
  48: { text: "มีหมอกหนา", icon: "🌫️", nightIcon: "🌫️", theme: "cloudy" },
  51: { text: "ฝนปรอย ๆ เบา", icon: "🌦️", nightIcon: "🌧️", theme: "rain" },
  53: { text: "ฝนปรอย ๆ", icon: "🌦️", nightIcon: "🌧️", theme: "rain" },
  55: { text: "ฝนปรอย ๆ หนัก", icon: "🌧️", nightIcon: "🌧️", theme: "rain" },
  61: { text: "ฝนตกเล็กน้อย", icon: "🌦️", nightIcon: "🌧️", theme: "rain" },
  63: { text: "ฝนตกปานกลาง", icon: "🌧️", nightIcon: "🌧️", theme: "rain" },
  65: { text: "ฝนตกหนัก", icon: "⛈️", nightIcon: "⛈️", theme: "rain" },
  80: { text: "ฝนฟ้าคะนองเล็กน้อย", icon: "🌦️", nightIcon: "🌧️", theme: "rain" },
  81: { text: "ฝนฟ้าคะนอง", icon: "🌧️", nightIcon: "🌧️", theme: "rain" },
  82: { text: "ฝนฟ้าคะนองหนัก", icon: "⛈️", nightIcon: "⛈️", theme: "rain" },
  95: { text: "พายุฝนฟ้าคะนอง", icon: "⛈️", nightIcon: "⛈️", theme: "rain" },
  96: { text: "พายุฝนฟ้าคะนองรุนแรง", icon: "⛈️", nightIcon: "⛈️", theme: "rain" },
  99: { text: "พายุฝนฟ้าคะนองรุนแรงมาก", icon: "⛈️", nightIcon: "⛈️", theme: "rain" }
};

// อ้างอิง element บนหน้าเว็บ
const el = (id) => document.getElementById(id);

const navSearch = el("nav-search");
const navWeather = el("nav-weather");
const themeToggle = el("theme-toggle");
const searchSection = el("search-section");
const weatherSection = el("weather-section");
const provinceInput = el("province-input");
const suggestionsEl = el("suggestions");
const statusMsg = el("status-msg");
const loadingState = el("loading-state");
const weatherContent = el("weather-content");

let currentProvince = THAI_PROVINCES[0];
let weatherTheme = "day";
let isCc17Mode = false;

// ใช้ธีมพื้นหลังตามโหมดปัจจุบัน (ClickCamp 17 หรือ ตามสภาพอากาศ)
function applyTheme() {
  if (isCc17Mode) {
    document.body.className = "theme-cc17";
    themeToggle.classList.add("cc17-on");
    themeToggle.textContent = "🌤️ โทนอากาศ";
  } else {
    document.body.className = `theme-${weatherTheme}`;
    themeToggle.classList.remove("cc17-on");
    themeToggle.textContent = "🥚 โทน CC17";
  }
}

// สลับเซคชั่นระหว่าง "ค้นหาจังหวัด" กับ "ดูสภาพอากาศ"
function switchSection(section) {
  const isWeather = section === "weather";
  searchSection.classList.toggle("active", !isWeather);
  weatherSection.classList.toggle("active", isWeather);
  navSearch.classList.toggle("active", !isWeather);
  navWeather.classList.toggle("active", isWeather);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ค้นหาจังหวัดจากคำที่พิมพ์ (รองรับชื่อไทย ชื่อเล่น และอังกฤษ)
function findProvinces(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return THAI_PROVINCES.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.alias.some((a) => a.toLowerCase().includes(q))
  ).slice(0, 7);
}

// แสดงรายการแนะนำใต้ช่องค้นหา
function renderSuggestions(query) {
  const matches = findProvinces(query);
  if (!matches.length) {
    suggestionsEl.classList.add("hidden");
    suggestionsEl.innerHTML = "";
    return;
  }
  suggestionsEl.innerHTML = matches
    .map(
      (p) =>
        `<li data-name="${p.name}"><span>${p.name}</span><small>${p.region}</small></li>`
    )
    .join("");
  suggestionsEl.classList.remove("hidden");

  suggestionsEl.querySelectorAll("li").forEach((li) => {
    li.addEventListener("click", () => {
      const found = THAI_PROVINCES.find((p) => p.name === li.dataset.name);
      if (found) selectProvince(found);
    });
  });
}

// บันทึกประวัติค้นหาล่าสุดใน localStorage
function saveRecent(name) {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    const next = [name, ...list.filter((n) => n !== name)].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    renderRecentChips();
  } catch (_) {}
}

function renderRecentChips() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    const group = el("recent-group");
    const wrap = el("recent-chips");
    if (!list.length) {
      group.classList.add("hidden");
      return;
    }
    group.classList.remove("hidden");
    wrap.innerHTML = list
      .map((name) => `<button class="chip" type="button" data-name="${name}">${name}</button>`)
      .join("");
    wrap.querySelectorAll(".chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = THAI_PROVINCES.find((p) => p.name === btn.dataset.name);
        if (found) selectProvince(found);
      });
    });
  } catch (_) {}
}

function renderPopularChips() {
  const wrap = el("popular-chips");
  wrap.innerHTML = POPULAR_NAMES.map(
    (name) => `<button class="chip" type="button" data-name="${name}">${name}</button>`
  ).join("");
  wrap.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = THAI_PROVINCES.find((p) => p.name === btn.dataset.name);
      if (found) selectProvince(found);
    });
  });
}

// เลือกจังหวัดแล้วไปดึงข้อมูลอากาศ
function selectProvince(province) {
  currentProvince = province;
  provinceInput.value = province.name;
  suggestionsEl.classList.add("hidden");
  statusMsg.textContent = "";
  saveRecent(province.name);
  switchSection("weather");
  loadWeather(province);
}

// แปลงองศาลมเป็นทิศภาษาไทย
function windDirectionText(deg) {
  const dirs = ["เหนือ", "ตะวันออกเฉียงเหนือ", "ตะวันออก", "ตะวันออกเฉียงใต้", "ใต้", "ตะวันตกเฉียงใต้", "ตะวันตก", "ตะวันตกเฉียงเหนือ"];
  return `ทิศ${dirs[Math.round(deg / 45) % 8]}`;
}

// แปลงค่า PM2.5 เป็นป้ายสี + คำอธิบาย
function getPm25Status(pm25) {
  if (pm25 == null) return { label: "ไม่มีข้อมูล", cls: "" };
  if (pm25 <= 15) return { label: "อากาศดีมาก", cls: "good" };
  if (pm25 <= 37.5) return { label: "ปานกลาง", cls: "moderate" };
  if (pm25 <= 75) return { label: "เริ่มมีผลต่อสุขภาพ", cls: "sensitive" };
  return { label: "มีผลต่อสุขภาพ ควรใส่หน้ากาก", cls: "bad" };
}

function getUvText(uv) {
  if (uv < 3) return "ต่ำ ปลอดภัย";
  if (uv < 6) return "ปานกลาง";
  if (uv < 8) return "สูง ควรทากันแดด";
  if (uv < 11) return "สูงมาก หลีกเลี่ยงแดดเที่ยง";
  return "อันตรายสุด ๆ";
}

function getWeatherInfo(code, isDay = 1) {
  const info = WMO_MAP[code] || { text: "อากาศแปรปรวน", icon: "🌤️", nightIcon: "🌙", theme: "day" };
  return {
    text: info.text,
    icon: isDay ? info.icon : info.nightIcon,
    theme: isDay ? info.theme : "night"
  };
}

function formatThaiDay(dateStr, index) {
  if (index === 0) return "วันนี้";
  if (index === 1) return "พรุ่งนี้";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("th-TH", { weekday: "short", day: "numeric", month: "short" });
}

// สร้างคำแนะนำประจำวันจากสภาพอากาศ + PM2.5 + UV
function buildAdvice(maxRainProb, maxTemp, pm25, uv) {
  const tips = [];
  if (maxRainProb >= 60) {
    tips.push(`มีโอกาสฝนตกสูงถึง ${maxRainProb}% พกร่มหรือเสื้อกันฝนไปด้วยนะ`);
  } else if (maxRainProb >= 30) {
    tips.push(`อาจมีฝนเล็กน้อย (${maxRainProb}%) เผื่อร่มไว้ก็ดี`);
  }
  if (pm25 != null && pm25 > 37.5) {
    tips.push(`ค่า PM2.5 อยู่ที่ ${pm25.toFixed(0)} ควรใส่หน้ากากเวลาออกนอกบ้าน`);
  }
  if (uv >= 8) {
    tips.push(`แดดแรงมาก (UV ${uv.toFixed(0)}) อย่าลืมทากันแดดและดื่มน้ำเยอะ ๆ`);
  }
  if (maxTemp >= 36) {
    tips.push(`วันนี้อากาศร้อนจัด สูงสุด ${Math.round(maxTemp)}°C หลีกเลี่ยงการอยู่กลางแดดนาน ๆ`);
  }
  if (!tips.length) {
    tips.push("วันนี้อากาศสบายดี เหมาะกับการออกไปทำกิจกรรมข้างนอกเลย!");
  }
  return tips.join(" · ");
}

// วาดกราฟเส้นอุณหภูมิ + แท่งโอกาสฝนด้วย SVG (ไม่ต้องลงไลบรารีเพิ่ม)
function renderHourlyChart(hours) {
  const svg = el("hourly-chart");
  const w = 760;
  const h = 150;
  const padX = 24;
  const padTop = 26;
  const padBottom = 26;

  const temps = hours.map((x) => x.temp);
  const minT = Math.min(...temps) - 1;
  const maxT = Math.max(...temps) + 1;
  const rangeT = Math.max(maxT - minT, 1);
  const stepX = (w - padX * 2) / (hours.length - 1);

  const bars = hours
    .map((item, i) => {
      const x = padX + i * stepX;
      const barH = (item.rain / 100) * 48;
      return `<rect x="${x - 8}" y="${h - padBottom - barH}" width="16" height="${barH}" rx="4" fill="rgba(56,189,248,0.35)" />`;
    })
    .join("");

  const points = hours
    .map((item, i) => {
      const x = padX + i * stepX;
      const y = padTop + ((maxT - item.temp) / rangeT) * (h - padTop - padBottom - 16);
      return `${x},${y}`;
    })
    .join(" ");

  const labels = hours
    .map((item, i) => {
      if (i % 3 !== 0) return "";
      const x = padX + i * stepX;
      const y = padTop + ((maxT - item.temp) / rangeT) * (h - padTop - padBottom - 16);
      return `
        <circle cx="${x}" cy="${y}" r="4" fill="#fde047" />
        <text x="${x}" y="${y - 9}" fill="#ffffff" font-size="11" text-anchor="middle">${Math.round(item.temp)}°</text>
        <text x="${x}" y="${h - 8}" fill="rgba(255,255,255,0.75)" font-size="10" text-anchor="middle">${item.label}</text>
      `;
    })
    .join("");

  svg.innerHTML = `
    ${bars}
    <polyline fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${points}" />
    ${labels}
  `;
}

// ดึงข้อมูลจริงจาก Open-Meteo (Weather + Air Quality)
async function loadWeather(province) {
  loadingState.classList.remove("hidden");
  weatherContent.classList.add("hidden");

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${province.lat}&longitude=${province.lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m` +
    `&hourly=temperature_2m,precipitation_probability,weather_code,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset` +
    `&timezone=Asia%2FBangkok&forecast_days=7`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${province.lat}&longitude=${province.lon}` +
    `&current=pm2_5,us_aqi&timezone=Asia%2FBangkok`;

  try {
    const [wRes, aRes] = await Promise.all([fetch(weatherUrl), fetch(aqiUrl)]);
    if (!wRes.ok) throw new Error("ดึงข้อมูลอากาศไม่สำเร็จ");
    const wData = await wRes.json();
    const aData = aRes.ok ? await aRes.json() : null;

    const cur = wData.current;
    const info = getWeatherInfo(cur.weather_code, cur.is_day);

    // เปลี่ยนธีมพื้นหลังตามสภาพอากาศ
    weatherTheme = info.theme;
    applyTheme();

    // การ์ดหลัก Hero
    el("w-province").textContent = province.name;
    el("w-updated").textContent = `อัปเดตล่าสุด ${new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })} น.`;
    el("w-icon").textContent = info.icon;
    el("w-temp").textContent = Math.round(cur.temperature_2m);
    el("w-condition").textContent = info.text;
    el("w-feels").textContent = Math.round(cur.apparent_temperature);
    el("w-high").textContent = Math.round(wData.daily.temperature_2m_max[0]);
    el("w-low").textContent = Math.round(wData.daily.temperature_2m_min[0]);

    // รายละเอียดเพิ่มเติม
    const pm25 = aData?.current?.pm2_5 ?? null;
    const pmStatus = getPm25Status(pm25);
    el("w-pm25").textContent = pm25 != null ? pm25.toFixed(1) : "--";
    const badge = el("w-aqi-badge");
    badge.textContent = pmStatus.label;
    badge.className = `badge ${pmStatus.cls}`;

    el("w-humidity").textContent = Math.round(cur.relative_humidity_2m);
    el("w-humidity-desc").textContent = cur.relative_humidity_2m >= 75 ? "อากาศค่อนข้างชื้น" : "กำลังสบาย";
    el("w-wind").textContent = cur.wind_speed_10m.toFixed(1);
    el("w-wind-dir").textContent = windDirectionText(cur.wind_direction_10m);

    const uvMax = wData.daily.uv_index_max[0];
    el("w-uv").textContent = uvMax.toFixed(1);
    el("w-uv-desc").textContent = getUvText(uvMax);

    el("w-sunrise").textContent = wData.daily.sunrise[0].slice(11, 16);
    el("w-sunset").textContent = wData.daily.sunset[0].slice(11, 16);

    // หาชั่วโมงปัจจุบันแล้วดึง 24 ชั่วโมงข้างหน้า
    const nowTime = cur.time.slice(0, 13);
    let startIdx = wData.hourly.time.findIndex((t) => t.startsWith(nowTime));
    if (startIdx < 0) startIdx = 0;

    const next24 = [];
    for (let i = startIdx; i < Math.min(startIdx + 24, wData.hourly.time.length); i++) {
      const hStr = wData.hourly.time[i].slice(11, 16);
      const hInfo = getWeatherInfo(wData.hourly.weather_code[i], wData.hourly.is_day[i]);
      next24.push({
        label: i === startIdx ? "ตอนนี้" : hStr,
        temp: wData.hourly.temperature_2m[i],
        rain: wData.hourly.precipitation_probability[i] ?? 0,
        icon: hInfo.icon,
        isNow: i === startIdx
      });
    }

    el("hourly-list").innerHTML = next24
      .map(
        (item) => `
        <div class="hour-item ${item.isNow ? "now" : ""}">
          <div class="hour-time">${item.label}</div>
          <div class="hour-icon">${item.icon}</div>
          <div class="hour-temp">${Math.round(item.temp)}°</div>
          <div class="hour-rain">💧 ${item.rain}%</div>
        </div>`
      )
      .join("");

    renderHourlyChart(next24);

    // คำแนะนำประจำวัน
    const todayMaxRain = wData.daily.precipitation_probability_max[0] ?? 0;
    el("w-advice").textContent = buildAdvice(
      todayMaxRain,
      wData.daily.temperature_2m_max[0],
      pm25,
      uvMax
    );

    // พยากรณ์ล่วงหน้า 7 วัน
    const weekMin = Math.min(...wData.daily.temperature_2m_min);
    const weekMax = Math.max(...wData.daily.temperature_2m_max);
    const weekRange = Math.max(weekMax - weekMin, 1);

    el("daily-list").innerHTML = wData.daily.time
      .map((dateStr, i) => {
        const dInfo = getWeatherInfo(wData.daily.weather_code[i], 1);
        const low = wData.daily.temperature_2m_min[i];
        const high = wData.daily.temperature_2m_max[i];
        const rain = wData.daily.precipitation_probability_max[i] ?? 0;
        const leftPct = ((low - weekMin) / weekRange) * 100;
        const widthPct = Math.max(((high - low) / weekRange) * 100, 10);

        return `
        <div class="day-row">
          <div class="day-name">${formatThaiDay(dateStr, i)}</div>
          <div style="font-size:1.4rem;text-align:center">${dInfo.icon}</div>
          <div class="day-rain">💧 ${rain}%</div>
          <div class="temp-bar-wrap">
            <span class="temp-low">${Math.round(low)}°</span>
            <div class="temp-bar-bg">
              <div class="temp-bar-fill" style="left:${leftPct}%;width:${widthPct}%"></div>
            </div>
            <span class="temp-high">${Math.round(high)}°</span>
          </div>
          <div class="muted day-cond" style="text-align:right">${rain >= 50 ? "ฝน" : "โปร่ง"}</div>
        </div>`;
      })
      .join("");

    loadingState.classList.add("hidden");
    weatherContent.classList.remove("hidden");
  } catch (err) {
    loadingState.classList.add("hidden");
    weatherContent.classList.remove("hidden");
    el("w-province").textContent = "โหลดข้อมูลไม่สำเร็จ";
    el("w-condition").textContent = "เช็กอินเทอร์เน็ตแล้วลองใหม่อีกครั้งนะ";
    el("w-advice").textContent = err.message;
  }
}

// ใช้ตำแหน่งปัจจุบันของเครื่อง แล้วหาจังหวัดที่ใกล้ที่สุด
function useMyLocation() {
  if (!navigator.geolocation) {
    statusMsg.textContent = "เบราว์เซอร์นี้ไม่รองรับการดึงตำแหน่ง";
    return;
  }
  statusMsg.textContent = "กำลังค้นหาตำแหน่งของคุณ...";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      let nearest = THAI_PROVINCES[0];
      let bestDist = Infinity;
      for (const p of THAI_PROVINCES) {
        const d = Math.hypot(p.lat - latitude, p.lon - longitude);
        if (d < bestDist) {
          bestDist = d;
          nearest = p;
        }
      }
      statusMsg.textContent = "";
      selectProvince(nearest);
    },
    () => {
      statusMsg.textContent = "ไม่สามารถเข้าถึงตำแหน่งได้ ลองพิมพ์ชื่อจังหวัดแทนนะ";
    }
  );
}

// ผูกอีเวนต์ต่าง ๆ
navSearch.addEventListener("click", () => switchSection("search"));
navWeather.addEventListener("click", () => {
  switchSection("weather");
  if (!el("w-temp").textContent || el("w-temp").textContent === "--") {
    loadWeather(currentProvince);
  }
});
el("back-search-btn").addEventListener("click", () => switchSection("search"));
el("geo-btn").addEventListener("click", useMyLocation);

provinceInput.addEventListener("input", () => renderSuggestions(provinceInput.value));
provinceInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    el("search-btn").click();
  }
});

el("search-btn").addEventListener("click", () => {
  const matches = findProvinces(provinceInput.value);
  if (matches.length) {
    selectProvince(matches[0]);
  } else {
    statusMsg.textContent = "ไม่พบจังหวัดนี้ ลองพิมพ์เช่น กรุงเทพฯ, เชียงใหม่, ภูเก็ต";
  }
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-box")) {
    suggestionsEl.classList.add("hidden");
  }
});

// สลับโทนสีค่าย ClickCamp 17 กับโทนตามสภาพอากาศ
themeToggle.addEventListener("click", () => {
  isCc17Mode = !isCc17Mode;
  try {
    localStorage.setItem(CC17_KEY, isCc17Mode ? "1" : "0");
  } catch (_) {}
  applyTheme();
});

// เริ่มต้นแสดงปุ่มจังหวัดยอดนิยม ประวัติล่าสุด และโหลดโทนที่เลือกไว้
try {
  isCc17Mode = localStorage.getItem(CC17_KEY) === "1";
} catch (_) {}
applyTheme();
renderPopularChips();
renderRecentChips();
