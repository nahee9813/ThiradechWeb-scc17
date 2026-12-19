// supabase_features.js — ระบบล็อกอิน รางวัลรายวัน ร้านค้าธีม และคอมมิวประจำจังหวัด (เชื่อม Supabase)

const SESSION_KEY = "thirdech_session_user";
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let currentUser = null;
let authMode = "login"; // 'login' | 'register'

// อ้างอิง element
const navCommunity = el("nav-community");
const navShop = el("nav-shop");
const communitySection = el("community-section");
const shopSection = el("shop-section");
const authBtn = el("auth-btn");
const tokenBadge = el("token-badge");
const tokenCount = el("token-count");
const authModal = el("auth-modal");
const authForm = el("auth-form");
const authUsername = el("auth-username");
const authPassword = el("auth-password");
const authConfirm = el("auth-confirm");
const confirmWrap = el("confirm-wrap");
const authError = el("auth-error");
const authSubmit = el("auth-submit");
const tabLogin = el("tab-login");
const tabRegister = el("tab-register");

// แฮชรหัสผ่านด้วย SHA-256 ก่อนส่งเก็บใน Supabase
async function hashPassword(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// คืนวันที่ปัจจุบันตามเวลาไทย (YYYY-MM-DD)
function getBangkokDate(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(d);
}

// สลับหน้า (รองรับ 4 เซคชั่น: search, weather, community, shop)
function showSection(name) {
  const map = {
    search: [searchSection, navSearch],
    weather: [weatherSection, navWeather],
    community: [communitySection, navCommunity],
    shop: [shopSection, navShop]
  };
  Object.values(map).forEach(([sec, nav]) => {
    sec.classList.remove("active");
    nav.classList.remove("active");
  });
  if (map[name]) {
    map[name][0].classList.add("active");
    map[name][1].classList.add("active");
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "community") loadCommunity();
  if (name === "shop") renderShop();
}

navSearch.onclick = () => showSection("search");
navWeather.onclick = () => {
  showSection("weather");
  if (!el("w-temp").textContent || el("w-temp").textContent === "--") {
    loadWeather(currentProvince);
  }
};
navCommunity.onclick = () => showSection("community");
navShop.onclick = () => showSection("shop");
el("back-search-btn").onclick = () => showSection("search");
el("comm-change-prov").onclick = () => showSection("search");
tokenBadge.onclick = () => showSection("shop");

// ปรับธีมตามที่เลือก (รองรับธีมจากร้านค้าทุกอัน)
function applyActiveTheme(themeId) {
  if (themeId === "default") {
    isCc17Mode = false;
    document.body.className = `theme-${weatherTheme}`;
    themeToggle.classList.remove("cc17-on");
    themeToggle.textContent = "🥚 CC17";
  } else if (themeId === "cc17") {
    isCc17Mode = true;
    document.body.className = "theme-cc17";
    themeToggle.classList.add("cc17-on");
    themeToggle.textContent = "🌤️ อากาศ";
  } else {
    isCc17Mode = false;
    document.body.className = `theme-${themeId}`;
    themeToggle.classList.remove("cc17-on");
    themeToggle.textContent = "🥚 CC17";
  }
}

// อัปเดต UI ตามสถานะล็อกอิน
function refreshUserUI() {
  if (currentUser) {
    authBtn.textContent = `👤 ${currentUser.username} (ออก)`;
    tokenBadge.classList.remove("hidden");
    tokenCount.textContent = currentUser.tokens;
    el("streak-count").textContent = currentUser.streak_count || 0;
    el("comm-login-notice").classList.add("hidden");
    el("post-form").classList.remove("hidden");
    applyActiveTheme(currentUser.active_theme || "default");
  } else {
    authBtn.textContent = "เข้าสู่ระบบ";
    tokenBadge.classList.add("hidden");
    el("streak-count").textContent = 0;
    el("comm-login-notice").classList.remove("hidden");
    el("post-form").classList.add("hidden");
  }
  renderShop();
  updateRewardButton();
}

function updateRewardButton() {
  const btn = el("claim-reward-btn");
  const status = el("reward-status");
  if (!currentUser) {
    btn.disabled = true;
    btn.textContent = "เข้าสู่ระบบเพื่อรับรางวัล";
    status.textContent = "";
    return;
  }
  const today = getBangkokDate();
  if (currentUser.last_claim_date === today) {
    btn.disabled = true;
    btn.textContent = "รับรางวัลวันนี้แล้ว ✓";
    status.textContent = "กลับมาพรุ่งนี้เพื่อรับโทเคนต่อนะ!";
  } else {
    btn.disabled = false;
    btn.textContent = "🎁 รับรางวัลวันนี้";
    status.textContent = "";
  }
}

// เปิด/ปิดหน้าต่าง Login & Register
function openAuthModal(mode = "login") {
  authMode = mode;
  tabLogin.classList.toggle("active", mode === "login");
  tabRegister.classList.toggle("active", mode === "register");
  confirmWrap.classList.toggle("hidden", mode === "login");
  authConfirm.required = mode === "register";
  authSubmit.textContent = mode === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก";
  authError.textContent = "";
  authModal.classList.remove("hidden");
}

authBtn.addEventListener("click", () => {
  if (currentUser) {
    currentUser = null;
    localStorage.removeItem(SESSION_KEY);
    refreshUserUI();
    loadCommunity();
  } else {
    openAuthModal("login");
  }
});

el("auth-close").addEventListener("click", () => authModal.classList.add("hidden"));
tabLogin.addEventListener("click", () => openAuthModal("login"));
tabRegister.addEventListener("click", () => openAuthModal("register"));

// ส่งฟอร์มเข้าสู่ระบบ / สมัครสมาชิก
authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  authError.textContent = "";
  const username = authUsername.value.trim();
  const password = authPassword.value;

  if (authMode === "register" && password !== authConfirm.value) {
    authError.textContent = "รหัสผ่านทั้งสองช่องไม่ตรงกันนะ!";
    return;
  }

  try {
    const pwHash = await hashPassword(password);
    if (authMode === "register") {
      const { data, error } = await sb
        .from("weather_users")
        .insert({ username, password_hash: pwHash, tokens: 50 })
        .select()
        .single();
      if (error) {
        authError.textContent = error.code === "23505" ? "ชื่อผู้ใช้นี้มีคนใช้แล้ว ลองชื่ออื่นนะ" : error.message;
        return;
      }
      currentUser = data;
    } else {
      const { data, error } = await sb
        .from("weather_users")
        .select("*")
        .eq("username", username)
        .eq("password_hash", pwHash)
        .maybeSingle();
      if (error || !data) {
        authError.textContent = "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง";
        return;
      }
      currentUser = data;
    }

    localStorage.setItem(SESSION_KEY, currentUser.id);
    authModal.classList.add("hidden");
    authForm.reset();
    refreshUserUI();
    loadCommunity();
  } catch (err) {
    authError.textContent = "เชื่อมต่อฐานข้อมูลไม่สำเร็จ: " + err.message;
  }
});

// รับรางวัลล็อกอินรายวัน
el("claim-reward-btn").addEventListener("click", async () => {
  if (!currentUser) return;
  const today = getBangkokDate();
  const yesterday = getBangkokDate(-1);
  if (currentUser.last_claim_date === today) return;

  const newStreak = currentUser.last_claim_date === yesterday ? (currentUser.streak_count || 0) + 1 : 1;
  const reward = Math.min(10 + (newStreak - 1) * 5, 50);
  const newTokens = currentUser.tokens + reward;

  const { data, error } = await sb
    .from("weather_users")
    .update({ tokens: newTokens, streak_count: newStreak, last_claim_date: today })
    .eq("id", currentUser.id)
    .select()
    .single();

  if (!error && data) {
    currentUser = data;
    el("reward-status").textContent = `เย้! ได้รับ +${reward} โทเคน (ต่อเนื่อง ${newStreak} วัน)`;
    refreshUserUI();
  }
});

// แสดงร้านค้าธีมสภาพแวดล้อม
function renderShop() {
  const grid = el("shop-grid");
  const owned = currentUser?.owned_themes || ["default", "cc17"];
  const active = currentUser?.active_theme || "default";

  grid.innerHTML = ENVIRONMENT_THEMES.map((t) => {
    const isOwned = owned.includes(t.id);
    const isActive = active === t.id;
    let btnHtml = "";
    if (isActive) {
      btnHtml = `<button class="btn-ghost" disabled>กำลังใช้งาน ✓</button>`;
    } else if (isOwned) {
      btnHtml = `<button class="btn-primary shop-action" data-action="equip" data-id="${t.id}">ใช้งานธีมนี้</button>`;
    } else {
      btnHtml = `<button class="btn-primary shop-action" data-action="buy" data-id="${t.id}" data-price="${t.price}">ซื้อ (${t.price} 🪙)</button>`;
    }
    return `
      <div class="shop-item">
        <div class="shop-preview" style="background:${t.preview}">${t.icon}</div>
        <div class="shop-info">
          <h4>${t.name}</h4>
          <p>${t.desc}</p>
          ${btnHtml}
        </div>
      </div>`;
  }).join("");

  grid.querySelectorAll(".shop-action").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const themeId = btn.dataset.id;
      if (btn.dataset.action === "equip") {
        applyActiveTheme(themeId);
        if (currentUser) {
          const { data } = await sb
            .from("weather_users")
            .update({ active_theme: themeId })
            .eq("id", currentUser.id)
            .select()
            .single();
          if (data) currentUser = data;
        }
        renderShop();
      } else {
        if (!currentUser) {
          openAuthModal("login");
          return;
        }
        const price = Number(btn.dataset.price);
        if (currentUser.tokens < price) {
          alert("โทเคนยังไม่พอนะ กดรับรางวัลรายวันก่อนได้!");
          return;
        }
        const newOwned = [...(currentUser.owned_themes || []), themeId];
        const { data } = await sb
          .from("weather_users")
          .update({
            tokens: currentUser.tokens - price,
            owned_themes: newOwned,
            active_theme: themeId
          })
          .eq("id", currentUser.id)
          .select()
          .single();
        if (data) {
          currentUser = data;
          applyActiveTheme(themeId);
          refreshUserUI();
        }
      }
    });
  });
}

// โหลดคอมมิวของจังหวัดปัจจุบัน (แสดงเฉพาะวันนี้เท่านั้น ของเก่าเก็บไว้ใน Supabase)
async function loadCommunity() {
  const today = getBangkokDate();
  el("comm-province").textContent = currentProvince.name;
  el("comm-date").textContent = today;
  const listEl = el("posts-list");
  listEl.innerHTML = `<p class="muted">กำลังโหลดข้อความ...</p>`;

  const { data: posts, error } = await sb
    .from("weather_posts")
    .select("*")
    .eq("province", currentProvince.name)
    .eq("post_date", today)
    .order("created_at", { ascending: false });

  if (error) {
    listEl.innerHTML = `<p class="status-msg">โหลดคอมมิวไม่สำเร็จ: ${error.message}</p>`;
    return;
  }

  if (!posts.length) {
    listEl.innerHTML = `<p class="muted">ยังไม่มีโพสต์วันนี้ใน${currentProvince.name} เป็นคนแรกที่ทักทายเลย!</p>`;
    return;
  }

  const ids = posts.map((p) => p.id);
  const { data: reactions } = await sb
    .from("weather_reactions")
    .select("*")
    .in("post_id", ids);

  const rList = reactions || [];
  const topPosts = posts.filter((p) => !p.parent_id);

  listEl.innerHTML = topPosts
    .map((post) => {
      const likes = rList.filter((r) => r.post_id === post.id && r.kind === "like");
      const hearts = rList.filter((r) => r.post_id === post.id && r.kind === "heart");
      const myLike = currentUser && likes.some((r) => r.user_id === currentUser.id);
      const myHeart = currentUser && hearts.some((r) => r.user_id === currentUser.id);
      const replies = posts
        .filter((p) => p.parent_id === post.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      const timeStr = new Date(post.created_at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });

      return `
        <div class="post-card">
          <div class="post-meta">
            <span class="post-author">${post.username}</span>
            <span class="muted">${timeStr} น.</span>
          </div>
          <div class="post-body">${post.content.replace(/</g, "&lt;")}</div>
          <div class="post-actions">
            <button class="react-btn ${myLike ? "active" : ""}" data-react="like" data-post="${post.id}">
              👍 ไลค์ ${likes.length}
            </button>
            <button class="react-btn ${myHeart ? "active" : ""}" data-react="heart" data-post="${post.id}">
              ❤️ ใจ ${hearts.length}
            </button>
          </div>
          ${replies.length ? `<div class="replies">${replies.map((rp) => `<div class="reply-item"><strong>${rp.username}:</strong> ${rp.content.replace(/</g, "&lt;")}</div>`).join("")}</div>` : ""}
          ${
            currentUser
              ? `<form class="reply-form" data-parent="${post.id}">
                   <input type="text" placeholder="ตอบกลับ ${post.username}..." required />
                   <button class="react-btn" type="submit">ส่ง</button>
                 </form>`
              : ""
          }
        </div>`;
    })
    .join("");

  // ปุ่มไลค์ / กดใจ
  listEl.querySelectorAll("[data-react]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!currentUser) return openAuthModal("login");
      const postId = btn.dataset.post;
      const kind = btn.dataset.react;
      const exists = rList.find(
        (r) => r.post_id === postId && r.user_id === currentUser.id && r.kind === kind
      );
      if (exists) {
        await sb.from("weather_reactions").delete().eq("id", exists.id);
      } else {
        await sb.from("weather_reactions").insert({ post_id: postId, user_id: currentUser.id, kind });
      }
      loadCommunity();
    });
  });

  // ฟอร์มตอบกลับ
  listEl.querySelectorAll(".reply-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser) return openAuthModal("login");
      const input = form.querySelector("input");
      const content = input.value.trim();
      if (!content) return;
      await sb.from("weather_posts").insert({
        province: currentProvince.name,
        user_id: currentUser.id,
        username: currentUser.username,
        content,
        post_date: getBangkokDate(),
        parent_id: form.dataset.parent
      });
      loadCommunity();
    });
  });
}

// โพสต์ข้อความใหม่ในคอมมิว
el("post-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return openAuthModal("login");
  const content = el("post-input").value.trim();
  if (!content) return;

  const { error } = await sb.from("weather_posts").insert({
    province: currentProvince.name,
    user_id: currentUser.id,
    username: currentUser.username,
    content,
    post_date: getBangkokDate()
  });

  if (error) {
    el("post-status").textContent = "โพสต์ไม่สำเร็จ: " + error.message;
  } else {
    el("post-input").value = "";
    el("post-status").textContent = "";
    loadCommunity();
  }
});

// กู้คืนเซสชันเดิมตอนเปิดเว็บ
async function restoreSession() {
  const savedId = localStorage.getItem(SESSION_KEY);
  if (!savedId) {
    refreshUserUI();
    return;
  }
  const { data } = await sb.from("weather_users").select("*").eq("id", savedId).maybeSingle();
  if (data) currentUser = data;
  refreshUserUI();
}

restoreSession();
