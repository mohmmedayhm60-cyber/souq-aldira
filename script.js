const CURRENCIES = {
  YE: { name: "اليمن", symbol: "ر.ي", rate: 1 },
  SA: { name: "السعودية", symbol: "ر.س", rate: 0.015 },
  AE: { name: "الإمارات", symbol: "د.إ", rate: 0.015 },
  QA: { name: "قطر", symbol: "ر.ق", rate: 0.0145 },
  KW: { name: "الكويت", symbol: "د.ك", rate: 0.0012 },
  BH: { name: "البحرين", symbol: "د.ب", rate: 0.0015 },
  OM: { name: "عُمان", symbol: "ر.ع", rate: 0.0015 },
  EG: { name: "مصر", symbol: "ج.م", rate: 0.2 },
  JO: { name: "الأردن", symbol: "د.أ", rate: 0.0028 },
  IQ: { name: "العراق", symbol: "د.ع", rate: 5.2 },
  MA: { name: "المغرب", symbol: "د.م", rate: 0.04 },
  ALL: { name: "كل الدول", symbol: "$", rate: 0.004 }
};

const BANNED_WORDS = [
  "شتم", "قذر", "وسخ", "نصب", "احتيال", "اباحي", "مخل", "بذيء", "كلب", "حمار", "لعنة"
];

const DEFAULT_DB = {
  config: {
    freeAdsLimit: 10,
    freeAdDays: 10,
    inviteGoalPoints: 3,
    pricePlusYER: 3000,
    priceMaxYER: 7000,
    priceDiamondYER: 14000
  },
  currentUserId: 1001,
  users: {
    1001: {
      id: 1001,
      name: "أيهم",
      country: "YE",
      inviteCode: "DIRA-1001-78",
      invitePoints: 0,
      bonusFreeAds: 0,
      usedInviteCode: false,
      verified: true,
      tier: "diamond",
      tierDaysLeft: 30,
      walletBalanceYER: 14000,
      totalChargedYER: 14000,
      ratingSum: 25,
      ratingCount: 5,
      violations: [],
      restricted: false
    },
    1002: {
      id: 1002,
      name: "معرض الخليج للسيارات",
      country: "SA",
      inviteCode: "DIRA-1002-55",
      invitePoints: 1,
      bonusFreeAds: 0,
      usedInviteCode: false,
      verified: true,
      tier: "max",
      tierDaysLeft: 30,
      walletBalanceYER: 7000,
      totalChargedYER: 7000,
      ratingSum: 19,
      ratingCount: 4,
      violations: [],
      restricted: false
    }
  },
  ads: [
    {
      id: 101,
      ownerId: 1001,
      title: "أرض استثمارية مميزة في صنعاء",
      category: "عقارات",
      country: "YE",
      city: "صنعاء",
      price: 25000000,
      desc: "موقع تجاري وسكني ممتاز على شارع رئيسي.",
      images: ["https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600"],
      daysLeft: 30,
      tier: "diamond"
    },
    {
      id: 102,
      ownerId: 1002,
      title: "تويوتا كامري 2023 بحالة ممتازة",
      category: "سيارات",
      country: "SA",
      city: "الرياض",
      price: 96000,
      desc: "فحص جديد وممشى قليل، جاهزة للنقل.",
      images: ["https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=600"],
      daysLeft: 25,
      tier: "max"
    }
  ],
  chats: [],
  staff: [
    { name: "المدير العام", pin: "7807", role: "super" }
  ],
  pendingRequests: [],
  supportTickets: [],
  auditLogs: ["تم تشغيل نظام سوق الديرة المفتوح PRO المطور."]
};

let appData;
try {
  appData = JSON.parse(localStorage.getItem("souq_aldira_v4")) || JSON.parse(JSON.stringify(DEFAULT_DB));
} catch (e) {
  appData = JSON.parse(JSON.stringify(DEFAULT_DB));
}

let uploadedAdImages = [];
let activeChatThreadId = null;
let ratingSellerId = null;
let activeStaffRole = null;
let activeStaffName = "";
let selectedPkgTier = "max";

function persistData() {
  localStorage.setItem("souq_aldira_v4", JSON.stringify(appData));
}

function addAudit(msg) {
  const time = new Date().toLocaleTimeString("ar-YE", { hour: "2-digit", minute: "2-digit" });
  appData.auditLogs.unshift("[" + time + "] " + msg);
  persistData();
}

function hasOffensiveContent(str) {
  const normalized = (str || "").toLowerCase();
  return BANNED_WORDS.some(function (w) {
    return normalized.includes(w);
  });
}

function scrollTopHome() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function toggleTheme() {
  document.body.classList.toggle("dark");
  const btn = document.getElementById("themeBtn");
  if (btn) {
    btn.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
  }
}

function openModal(id) {
  if (id === "inviteModal") renderInviteBox();
  const el = document.getElementById(id);
  if (el) el.classList.add("active");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("active");
}

function getTierLabel(tier) {
  if (tier === "diamond") return "💎 الماسي VIP (صدارة وتاج ذهبي)";
  if (tier === "max") return "🥇 الذهبي MAX";
  if (tier === "plus") return "🥈 الفضي PLUS";
  return "مجاني";
}

function renderAds() {
  const me = appData.users[appData.currentUserId];
  const topSub = document.getElementById("topAccountSub");
  if (topSub && me) {
    topSub.textContent = "حسابك: " + me.name + " (ID: " + me.id + ")" + (me.verified ? " ✔️" : "");
  }

  const grid = document.getElementById("adsGrid");
  const countryEl = document.getElementById("countryFilter");
  const catEl = document.getElementById("categoryFilter");
  const searchEl = document.getElementById("searchInput");
  const strip = document.getElementById("marketInfoStrip");

  const country = countryEl ? countryEl.value : "YE";
  const cat = catEl ? catEl.value : "ALL";
  const q = searchEl ? searchEl.value.trim().toLowerCase() : "";
  const cur = CURRENCIES[country] || CURRENCIES.YE;

  if (strip) {
    strip.textContent =
      "🌍 الدولة: " + cur.name +
      " | ⏳ المجاني: " + appData.config.freeAdDays + " أيام" +
      " | 🥈 " + appData.config.pricePlusYER.toLocaleString() + " ر.ي" +
      " | 🥇 " + appData.config.priceMaxYER.toLocaleString() + " ر.ي" +
      " | 💎 " + appData.config.priceDiamondYER.toLocaleString() + " ر.ي" +
      " | 🎁 كل " + appData.config.inviteGoalPoints + " نقاط = إعلان مجاني";
  }

  if (!grid) return;

  const list = appData.ads.filter(function (ad) {
    const okCountry = country === "ALL" || ad.country === country;
    const okCat = cat === "ALL" || ad.category === cat;
    const okSearch = !q || ad.title.toLowerCase().includes(q) || (ad.desc || "").toLowerCase().includes(q);
    return okCountry && okCat && okSearch && ad.daysLeft > 0;
  });

  list.sort(function (a, b) {
    const rank = { diamond: 3, max: 2, plus: 1, free: 0 };
    return (rank[b.tier] || 0) - (rank[a.tier] || 0);
  });

  grid.innerHTML = "";
  if (list.length === 0) {
    grid.innerHTML = "<p style='color:var(--muted);'>لا توجد إعلانات مطابقة حالياً.</p>";
    return;
  }

  list.forEach(function (ad) {
    const owner = appData.users[ad.ownerId] || { id: ad.ownerId, name: "معلن", verified: false, ratingSum: 0, ratingCount: 0 };
    const avg = owner.ratingCount > 0 ? (owner.ratingSum / owner.ratingCount).toFixed(1) : "جديد";
    const adCur = CURRENCIES[ad.country] || CURRENCIES.YE;
    const isDiamond = ad.tier === "diamond";
    const mainImg = (ad.images && ad.images[0]) || "https://via.placeholder.com/500x300?text=Souq+Al-Dira";

    grid.innerHTML +=
      '<div class="ad-card ' + (isDiamond ? 'diamond-card' : '') + '">' +
        (isDiamond ? '<div class="diamond-crown-bar">👑 إعلان ماسي في الصدارة • لوحة ذهبية</div>' : '') +
        '<img class="ad-img" src="' + mainImg + '" alt="' + ad.title + '">' +
        '<div class="ad-body">' +
          '<div>' +
            '<div class="badges-row">' +
              '<span class="tag-cat">' + ad.category + ' • ' + ad.city + '</span>' +
              (owner.verified ? '<span class="tag-verified">✔️ موثق</span>' : '') +
              (ad.tier !== "free" ? '<span class="tag-tier">' + getTierLabel(ad.tier) + '</span>' : '') +
              '<span class="tag-days">⏳ ' + ad.daysLeft + ' يوم</span>' +
            '</div>' +
            '<div class="ad-title">' + ad.title + '</div>' +
            '<div class="ad-price">' + Number(ad.price).toLocaleString() + ' ' + adCur.symbol + '</div>' +
            '<div class="seller-meta">👤 ' + owner.name + ' (ID: ' + owner.id + ') • ⭐ ' + avg + '</div>' +
          '</div>' +
          '<div class="ad-actions">' +
            '<button class="btn-primary" onclick="openChatWithAd(' + ad.id + ')">💬 دردشة</button>' +
            '<button class="btn-outline" onclick="tryOpenRating(' + ad.id + ', ' + owner.id + ')">⭐ تقييم</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  });
}

function openPostAdModal() {
  const me = appData.users[appData.currentUserId];
  const myAdsCount = appData.ads.filter(function (a) { return a.ownerId === me.id; }).length;
  const maxAllowed = appData.config.freeAdsLimit + me.bonusFreeAds + (me.tier !== "free" ? 30 : 0);
  document.getElementById("quotaSummaryText").textContent =
    "إعلاناتك: " + myAdsCount + " / " + maxAllowed + " (إعلانات مجانية من الدعوات: " + me.bonusFreeAds + ")";
  document.getElementById("freeDaysInfo").textContent = appData.config.freeAdDays;
  openModal("postAdModal");
}

function handleAdImages(event) {
  const files = Array.from(event.target.files || []).slice(0, 15);
  uploadedAdImages = [];
  const grid = document.getElementById("adImagesPreviewGrid");
  grid.innerHTML = "";

  files.forEach(function (file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      uploadedAdImages.push(e.target.result);
      grid.innerHTML += '<img src="' + e.target.result + '" alt="صورة" />';
    };
    reader.readAsDataURL(file);
  });

  if (event.target.files.length > 15) {
    alert("الحد الأقصى 15 صورة فقط؛ تم اختيار أول 15 صورة.");
  }
}

function publishAd() {
  const me = appData.users[appData.currentUserId];
  if (me.restricted) {
    alert("⛔ حسابك مقيد حالياً.");
    return;
  }

  const title = document.getElementById("adTitle").value.trim();
  const category = document.getElementById("adCategory").value;
  const country = document.getElementById("adCountry").value;
  const city = document.getElementById("adCity").value.trim();
  const price = document.getElementById("adPrice").value.trim();
  const desc = document.getElementById("adDesc").value.trim();

  if (!title || !city || !price) {
    alert("يرجى تعبئة العنوان والمدينة والسعر.");
    return;
  }

  if (hasOffensiveContent(title) || hasOffensiveContent(desc)) {
    me.violations.push("محاولة نشر محتوى غير لائق: " + title);
    persistData();
    alert("⚠️ يبدو أن المحتوى الذي تريد نشره غير لائق أو غير مناسب لسياسة المنصة، يرجى تعديله بما يتوافق مع ضوابط النشر.");
    return;
  }

  const myAdsCount = appData.ads.filter(function (a) { return a.ownerId === me.id; }).length;
  const maxAllowed = appData.config.freeAdsLimit + me.bonusFreeAds + (me.tier !== "free" ? 30 : 0);
  if (myAdsCount >= maxAllowed) {
    alert("لقد وصلت للحد الأقصى للإعلانات المتاحة (" + maxAllowed + ").");
    return;
  }

  if (myAdsCount >= appData.config.freeAdsLimit && me.bonusFreeAds > 0 && me.tier === "free") {
    me.bonusFreeAds -= 1;
  }

  const duration = me.tier === "free" ? appData.config.freeAdDays : 30;
  appData.ads.unshift({
    id: Date.now(),
    ownerId: me.id,
    title: title,
    category: category,
    country: country,
    city: city,
    price: Number(price),
    desc: desc,
    images: uploadedAdImages.length ? uploadedAdImages : [],
    daysLeft: duration,
    tier: me.tier
  });

  uploadedAdImages = [];
  document.getElementById("adImagesPreviewGrid").innerHTML = "";
  document.getElementById("adTitle").value = "";
  document.getElementById("adCity").value = "";
  document.getElementById("adPrice").value = "";
  document.getElementById("adDesc").value = "";

  persistData();
  closeModal("postAdModal");
  renderAds();
  alert("✅ تم نشر الإعلان بنجاح.");
}

// الباقات والعروض الزمنية بأسلوب مقارنة واضح
function openPackagesModal() {
  renderPackagesCards();
  openModal("packagesModal");
}

function getPkgCalc(tier) {
  const months = Number(document.getElementById("pkgDurationSelect").value);
  const countryEl = document.getElementById("countryFilter");
  const country = countryEl ? countryEl.value : "YE";
  const cur = CURRENCIES[country] || CURRENCIES.YE;

  let monthlyYER = appData.config.pricePlusYER;
  if (tier === "max") monthlyYER = appData.config.priceMaxYER;
  if (tier === "diamond") monthlyYER = appData.config.priceDiamondYER;

  const totalYER = monthlyYER * months;
  const converted = Math.round(totalYER * cur.rate * 100) / 100;

  let bonusDays = 0;
  let bonusLabel = "بدون أيام إضافية";
  if (months === 6) {
    bonusDays = 15;
    bonusLabel = "+ نصف شهر مجاني (15 يوم)";
  } else if (months === 12) {
    bonusDays = 30;
    bonusLabel = "+ شهر كامل مجاني (30 يوم)";
  }

  return {
    tier: tier,
    months: months,
    monthlyYER: monthlyYER,
    totalYER: totalYER,
    converted: converted,
    symbol: cur.symbol,
    country: country,
    bonusDays: bonusDays,
    bonusLabel: bonusLabel,
    totalDays: months * 30 + bonusDays
  };
}

function renderPackagesCards() {
  const grid = document.getElementById("packagesCardsGrid");
  const tiers = [
    {
      key: "plus",
      name: "🥈 الفضي PLUS",
      popular: false,
      f1: "✔️ حتى 15 صورة للإعلان",
      f2: "✔️ إعلانات إضافية",
      f3: "❌ صدارة وتاج ذهبي"
    },
    {
      key: "max",
      name: "🥇 الذهبي MAX",
      popular: true,
      f1: "✔️ حتى 15 صورة للإعلان",
      f2: "✔️ أولوية ظهور في البحث",
      f3: "❌ لوحة وتاج الماسي"
    },
    {
      key: "diamond",
      name: "💎 الماسي VIP",
      popular: false,
      f1: "✔️ صدارة وتاج/لوحة ذهبية",
      f2: "✔️ حتى 15 صورة + أولوية قصوى",
      f3: "✔️ عروض مدد مميزة"
    }
  ];

  grid.innerHTML = tiers.map(function (t) {
    const c = getPkgCalc(t.key);
    const isSel = selectedPkgTier === t.key;
    return (
      '<div class="pkg-card ' + (t.popular ? 'popular ' : '') + (isSel ? 'selected' : '') + '" onclick="selectPackage(\'' + t.key + '\')">' +
        (t.popular ? '<span class="popular-badge">🔥 الأكثر مبيعاً</span>' : '') +
        '<div class="pkg-title">' + t.name + '</div>' +
        '<div class="pkg-price">' + c.monthlyYER.toLocaleString() + ' ر.ي / شهر</div>' +
        '<div class="hint-text">إجمالي ' + c.months + ' شهر: <strong>' + c.totalYER.toLocaleString() + ' ر.ي</strong>' +
          (c.country !== "YE" ? ' (≈ ' + c.converted + ' ' + c.symbol + ')' : '') + '</div>' +
        '<div style="font-size:0.78rem; color:var(--gold); margin-bottom:6px;">' + c.bonusLabel + '</div>' +
        '<ul class="pkg-list">' +
          '<li>' + t.f1 + '</li>' +
          '<li>' + t.f2 + '</li>' +
          '<li>' + t.f3 + '</li>' +
        '</ul>' +
      '</div>'
    );
  }).join("");

  updateSelectedPkgSummary();
}

function selectPackage(key) {
  selectedPkgTier = key;
  renderPackagesCards();
}

function updateSelectedPkgSummary() {
  const c = getPkgCalc(selectedPkgTier);
  document.getElementById("selectedPkgSummary").innerHTML =
    "الباقة المختارة: <strong>" + getTierLabel(c.tier) + "</strong> | المدة: <strong>" + c.months + " شهر</strong> (" + c.bonusLabel + ")<br>" +
    "الإجمالي: <strong>" + c.totalYER.toLocaleString() + " ر.ي</strong>" +
    (c.country !== "YE" ? " (≈ " + c.converted + " " + c.symbol + ")" : "");
}

function submitPackageRequest() {
  const ref = document.getElementById("pkgPaymentRef").value.trim();
  if (!ref) {
    alert("يرجى إدخال رقم الحوالة أو مرجع الدفع.");
    return;
  }
  const c = getPkgCalc(selectedPkgTier);
  appData.pendingRequests.unshift({
    id: Date.now(),
    type: "package",
    userId: appData.currentUserId,
    tier: c.tier,
    days: c.totalDays,
    amountYER: c.totalYER,
    details: "ترقية (" + getTierLabel(c.tier) + ") لمدة " + c.months + " شهر (" + c.bonusLabel + ") | المبلغ: " + c.totalYER.toLocaleString() + " ر.ي | مرجع: " + ref
  });
  document.getElementById("pkgPaymentRef").value = "";
  persistData();
  closeModal("packagesModal");
  alert("✅ تم إرسال طلب الترقية بنجاح.");
}

// المحفظة
function openWalletModal() {
  const me = appData.users[appData.currentUserId];
  document.getElementById("walletContentBox").innerHTML =
    '<div class="card-section">' +
      '<div>رصيد المحفظة الحالي:</div>' +
      '<div style="font-size:1.3rem; font-weight:900; color:var(--primary); margin:6px 0;">' + me.walletBalanceYER.toLocaleString() + ' ر.ي</div>' +
      '<div class="hint-text">إجمالي المدفوعات/الشحن المسجل: ' + me.totalChargedYER.toLocaleString() + ' ر.ي</div>' +
      '<div class="hint-text">الإعلانات المجانية المكتسبة من الدعوات: <strong>' + me.bonusFreeAds + '</strong></div>' +
    '</div>' +
    '<button class="btn-primary full-w" onclick="closeModal(\'walletModal\'); openPackagesModal();">ترقية الباقة أو الاشتراك</button>';
  openModal("walletModal");
}

// رمز الدعوة والنقاط التلقائية
function renderInviteBox() {
  const me = appData.users[appData.currentUserId];
  const goal = appData.config.inviteGoalPoints;
  document.getElementById("myInviteBox").innerHTML =
    "<div><strong>رمز الدعوة الخاص بك:</strong></div>" +
    "<div class='invite-code-pill'>" + me.inviteCode + "</div>" +
    "<div style='display:flex; gap:8px; margin:8px 0; flex-wrap:wrap;'>" +
      "<button class='btn-outline small-btn' onclick='copyInviteCode()'>📋 نسخ الرمز</button>" +
      "<button class='btn-primary small-btn' onclick='shareInviteCode()'>📤 مشاركة الدعوة</button>" +
    "</div>" +
    "<div>نقاطك الحالية: <strong>" + me.invitePoints + " / " + goal + "</strong></div>" +
    "<div>إعلانات مجانية إضافية: <strong>" + me.bonusFreeAds + "</strong></div>" +
    "<p class='hint-text' style='margin-top:6px;'>شارك الرمز مع أصدقائك؛ عند إدخال الرمز تصلك نقطة تلقائياً وعند اكتمال " + goal + " نقاط ينزل لك إعلان مجاني تلقائياً.</p>";
}

function copyInviteCode() {
  const me = appData.users[appData.currentUserId];
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(me.inviteCode).catch(function () {});
  }
  alert("📋 تم نسخ رمز الدعوة: " + me.inviteCode);
}

function shareInviteCode() {
  const me = appData.users[appData.currentUserId];
  const msg =
    "انضم إلى منصة سوق الديرة المفتوح 🛍️\n" +
    "عند الدخول اكتب رمز الدعوة: " + me.inviteCode + "\n" +
    window.location.href;
  if (navigator.share) {
    navigator.share({ title: "سوق الديرة المفتوح", text: msg, url: window.location.href }).catch(function () {});
  } else {
    copyInviteCode();
  }
}

function redeemInviteCode() {
  const code = document.getElementById("redeemInviteInput").value.trim().toUpperCase();
  const me = appData.users[appData.currentUserId];
  if (!code) {
    alert("أدخل رمز الدعوة أولاً.");
    return;
  }
  if (code === me.inviteCode) {
    alert("❌ لا يمكنك إدخال رمز الدعوة الخاص بحسابك.");
    return;
  }
  if (me.usedInviteCode) {
    alert("لقد استخدمت رمز دعوة مسبقاً على هذا الحساب.");
    return;
  }
  const inviter = Object.values(appData.users).find(function (u) {
    return u.inviteCode.toUpperCase() === code;
  });
  if (!inviter) {
    alert("❌ رمز الدعوة غير صحيح.");
    return;
  }

  me.usedInviteCode = true;
  inviter.invitePoints += 1;
  const goal = appData.config.inviteGoalPoints;
  let bonusMsg = "";
  if (inviter.invitePoints >= goal) {
    const earnedAds = Math.floor(inviter.invitePoints / goal);
    inviter.bonusFreeAds += earnedAds;
    inviter.invitePoints = inviter.invitePoints % goal;
    bonusMsg = " 🎉 واكتملت النقاط وتم إضافة إعلان مجاني تلقائياً لصاحب الرمز!";
  }

  document.getElementById("redeemInviteInput").value = "";
  persistData();
  renderInviteBox();
  alert("✅ تم تسجيل نقطة الدعوة لصاحب الرمز!" + bonusMsg);
}

// التوثيق
function sendVerificationRequest() {
  const name = document.getElementById("verNameInput").value.trim();
  if (!name) {
    alert("يرجى كتابة الاسم الكامل كما في الهوية.");
    return;
  }
  appData.pendingRequests.unshift({
    id: Date.now(),
    type: "verify",
    userId: appData.currentUserId,
    details: "طلب توثيق بالعلامة الزرقاء ✔️ باسم: " + name
  });
  persistData();
  closeModal("verifyModal");
  alert("✅ تم إرسال طلب التوثيق بنجاح.");
}

// الدردشة والفلتر الصارم
function openChatWithAd(adId) {
  const ad = appData.ads.find(function (a) { return a.id === adId; });
  if (!ad) return;
  const threadId = "t_" + appData.currentUserId + "_" + ad.ownerId + "_" + ad.id;
  let thread = appData.chats.find(function (c) { return c.id === threadId; });
  if (!thread) {
    thread = {
      id: threadId,
      adId: ad.id,
      adTitle: ad.title,
      buyerId: appData.currentUserId,
      sellerId: ad.ownerId,
      messages: []
    };
    appData.chats.unshift(thread);
    persistData();
  }
  openChatInbox();
  openThread(thread.id);
}

function openChatInbox() {
  document.getElementById("chatThreadBox").style.display = "none";
  const list = document.getElementById("chatConvList");
  list.style.display = "block";
  list.innerHTML = "";

  if (appData.chats.length === 0) {
    list.innerHTML = "<p class='hint-text'>لا توجد محادثات بعد.</p>";
  } else {
    appData.chats.forEach(function (c) {
      const other = appData.users[c.sellerId] || { name: "تاجر", id: c.sellerId };
      list.innerHTML +=
        '<div class="card-section" style="cursor:pointer;" onclick="openThread(\'' + c.id + '\')">' +
          '<strong>' + other.name + ' (ID: ' + other.id + ')</strong>' +
          '<div class="hint-text" style="margin:2px 0 0;">الإعلان: ' + c.adTitle + ' (' + c.messages.length + ' رسائل)</div>' +
        '</div>';
    });
  }
  openModal("chatModal");
}

function openThread(threadId) {
  activeChatThreadId = threadId;
  document.getElementById("chatConvList").style.display = "none";
  document.getElementById("chatThreadBox").style.display = "block";
  renderThreadMessages();
}

function renderThreadMessages() {
  const thread = appData.chats.find(function (c) { return c.id === activeChatThreadId; });
  if (!thread) return;
  const box = document.getElementById("chatMsgs");
  box.innerHTML = thread.messages.map(function (m) {
    const cls = m.senderId === appData.currentUserId ? "msg-me" : "msg-other";
    return '<div class="' + cls + '">' + m.text + ' <small style="opacity:0.75; font-size:0.7rem;">(' + m.time + ')</small></div>';
  }).join("");
  box.scrollTop = box.scrollHeight;
}

function sendChatMsg() {
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text || !activeChatThreadId) return;

  const me = appData.users[appData.currentUserId];
  if (hasOffensiveContent(text)) {
    me.violations.push("محاولة إرسال كلام بذيء في الدردشة: " + text);
    persistData();
    alert("🚫 تم منع إرسال الرسالة لاحتوائها على ألفاظ غير لائقة وتم تسجيل تنبيه على الحساب.");
    input.value = "";
    return;
  }

  const thread = appData.chats.find(function (c) { return c.id === activeChatThreadId; });
  const now = new Date().toLocaleTimeString("ar-YE", { hour: "2-digit", minute: "2-digit" });
  thread.messages.push({ senderId: appData.currentUserId, text: text, time: now });
  input.value = "";
  persistData();
  renderThreadMessages();
}

// التقييم بعد المحادثة فقط
function tryOpenRating(adId, sellerId) {
  const hadChat = appData.chats.some(function (c) {
    return c.adId === adId && c.buyerId === appData.currentUserId && c.messages.length > 0;
  });

  if (!hadChat) {
    alert("⚠️ التقييم متاح بعد بدء المحادثة والتواصل مع التاجر بخصوص الإعلان لضمان جدية التقييمات.");
    return;
  }

  ratingSellerId = sellerId;
  const seller = appData.users[sellerId] || { name: "التاجر", id: sellerId };
  document.getElementById("rateSellerLabel").textContent = "تقييم " + seller.name + " (ID: " + seller.id + ")";
  openModal("rateModal");
}

function saveSellerRating() {
  const stars = Number(document.getElementById("rateStarsSelect").value);
  const seller = appData.users[ratingSellerId];
  if (seller) {
    seller.ratingSum += stars;
    seller.ratingCount += 1;
    persistData();
    renderAds();
    alert("⭐ تم تسجيل تقييمك بنجاح وسيساعد في ترقية التاجر.");
  }
  closeModal("rateModal");
}

// مساعد الذكاء الاصطناعي المرشد للعملاء والحامي للخصوصية
function sendAIQuestion() {
  const input = document.getElementById("aiQuestionInput");
  const q = input.value.trim();
  if (!q) return;
  const box = document.getElementById("aiChatBox");
  box.innerHTML += '<div class="msg-me">' + q + '</div>';
  input.value = "";

  const lower = q.toLowerCase();
  let ans = "";

  // حماية الخصوصية ورفض كشف الرموز الإدارية أو بيانات المستخدمين
  if (
    lower.includes("رمز") || lower.includes("باسورد") || lower.includes("كلمه سر") ||
    lower.includes("كلمة سر") || lower.includes("pin") || lower.includes("اداره") ||
    lower.includes("إدارة") || lower.includes("بيانات") || lower.includes("رقم جوال") ||
    lower.includes("حسابات")
  ) {
    ans = "عذراً، لا يمكنني مشاركة أو كشف أي رموز إدارية أو بيانات خاصة بالمستخدمين التزاماً بسياسة الخصوصية والأمان في سوق الديرة المفتوح.";
  } else if (lower.includes("3") || lower.includes("٣") || lower.includes("فضي") || lower.includes("plus") || lower.includes("الاولى") || lower.includes("الأولى")) {
    ans = "الباقة الأولى هي (الفضي PLUS) بسعر " + appData.config.pricePlusYER.toLocaleString() + " ر.ي شهرياً أو ما يعادلها، وتمنحك إعلانات إضافية ورفع حتى 15 صورة.";
  } else if (lower.includes("7") || lower.includes("٧") || lower.includes("ذهبي") || lower.includes("max") || lower.includes("الثانيه") || lower.includes("الثانية")) {
    ans = "الباقة الثانية هي (الذهبي MAX) بسعر " + appData.config.priceMaxYER.toLocaleString() + " ر.ي شهرياً أو ما يعادلها، وتمنحك أولوية ظهور ومزايا أوسع للتجار.";
  } else if (lower.includes("14") || lower.includes("١٤") || lower.includes("ماسي") || lower.includes("vip") || lower.includes("صداره") || lower.includes("صدارة") || lower.includes("تاج")) {
    ans = "الباقة الماسية (VIP) بسعر " + appData.config.priceDiamondYER.toLocaleString() + " ر.ي شهرياً أو ما يعادلها، وتمنحك الصدارة ولوحة/تاج ذهبي، مع هدية نصف شهر لـ 6 أشهر وشهر كامل للسنة.";
  } else if (lower.includes("6") || lower.includes("٦") || lower.includes("سنه") || lower.includes("سنة") || lower.includes("عرض") || lower.includes("هديه") || lower.includes("هدية")) {
    ans = "عند الاشتراك لمدة 6 أشهر تحصل على نصف شهر مجاني (+15 يوم)، وعند الاشتراك لسنة كاملة (12 شهر) تحصل على شهر كامل مجاني (+30 يوم).";
  } else if (lower.includes("دعوة") || lower.includes("دعوه") || lower.includes("نقاط") || lower.includes("مجان")) {
    ans = "الإعلان المجاني مدته " + appData.config.freeAdDays + " أيام، وكل " + appData.config.inviteGoalPoints + " نقاط دعوة عبر رمز الدعوة تمنحك إعلاناً مجانياً إضافياً تلقائياً.";
  } else if (lower.includes("توثيق") || lower.includes("زرقاء")) {
    ans = "لتوثيق حسابك بالعلامة الزرقاء ✔️، افتح (توثيق الحساب) وارفع بياناتك ووثائق الهوية للمراجعة من فريق الإدارة.";
  } else if (lower.includes("تقييم") || lower.includes("نجوم")) {
    ans = "التقييم متاح بعد بدء المحادثة والتواصل مع التاجر بخصوص الإعلان لضمان المصداقية، ويساعد التقييم الإيجابي في دعم ترقية التاجر.";
  } else if (lower.includes("نشر") || lower.includes("اعلان") || lower.includes("إعلان") || lower.includes("صور")) {
    ans = "لنشر إعلان، اضغط (+ أضف إعلان) في الشريط السفلي، واختر القسم والدولة والمدينة والسعر والتفاصيل مع إمكانية إضافة حتى 15 صورة.";
  } else {
    ans = "يمكنني مساعدتك في معرفة تفاصيل الباقات (3,000 / 7,000 / 14,000 ر.ي)، عروض 6 و12 شهراً، الإعلانات المجانية (10 أيام)، نقاط الدعوة، التوثيق، وطريقة النشر. إذا رغبت بمتابعة خاصة يمكنك الضغط على زر (التحدث مع أحد مستشاري خدمة العملاء).";
  }

  box.innerHTML += '<div class="msg-bot">' + ans + '</div>';
  box.scrollTop = box.scrollHeight;
}

function transferToSupport() {
  appData.supportTickets.unshift({
    id: Date.now(),
    userId: appData.currentUserId,
    text: "عميل (ID: " + appData.currentUserId + ") يطلب التحدث مع مستشار خدمة عملاء.",
    status: "بانتظار الرد"
  });
  persistData();
  alert("🎧 تم توصيل طلبك إلى مستشاري خدمة العملاء؛ سيقوم الفريق بمتابعتك.");
  closeModal("aiModal");
}

function openMyProfile() {
  const me = appData.users[appData.currentUserId];
  const avg = me.ratingCount > 0 ? (me.ratingSum / me.ratingCount).toFixed(1) + " ⭐" : "لا يوجد تقييم بعد";
  document.getElementById("profileContentBox").innerHTML =
    '<div class="card-section">' +
      '<p><strong>الاسم:</strong> ' + me.name + ' ' + (me.verified ? '✔️' : '') + '</p>' +
      '<p><strong>رقم الحساب (ID):</strong> ' + me.id + '</p>' +
      '<p><strong>الباقة:</strong> ' + getTierLabel(me.tier) + ' (' + me.tierDaysLeft + ' يوم)</p>' +
      '<p><strong>رمز الدعوة:</strong> ' + me.inviteCode + ' | <strong>النقاط:</strong> ' + me.invitePoints + '/' + appData.config.inviteGoalPoints + '</p>' +
      '<p><strong>إعلانات مجانية إضافية:</strong> ' + me.bonusFreeAds + '</p>' +
      '<p><strong>التقييم:</strong> ' + avg + '</p>' +
    '</div>';
  openModal("profileModal");
}

// لوحة الإدارة بالصلاحيات والبحث بالـ ID
function openStaffLogin() {
  const pin = prompt("أدخل رمز الدخول الخاص بالإدارة أو الموظف:");
  if (!pin) return;
  const member = appData.staff.find(function (s) { return s.pin === pin.trim(); });
  if (!member) {
    alert("❌ رمز الدخول غير صحيح.");
    return;
  }
  activeStaffRole = member.role;
  activeStaffName = member.name;

  const titles = {
    super: "👑 المدير العام (تحكم كامل)",
    deputy: "🛡️ نائب المدير",
    moderator: "🔍 مشرف المحتوى والتوثيق",
    support: "🎧 مستشار خدمة العملاء"
  };

  document.getElementById("adminPanelTitle").textContent = titles[member.role] + " - " + member.name;
  document.getElementById("adminSuperSection").style.display = member.role === "super" ? "block" : "none";
  document.getElementById("adminAuditSection").style.display = member.role === "super" ? "block" : "none";
  document.getElementById("adminRequestsSection").style.display = member.role !== "support" ? "block" : "none";
  document.getElementById("adminSearchSection").style.display = member.role !== "support" ? "block" : "none";

  refreshAdminUI();
  openModal("adminModal");
}

function refreshAdminUI() {
  document.getElementById("cfgFreeCount").value = appData.config.freeAdsLimit;
  document.getElementById("cfgFreeDuration").value = appData.config.freeAdDays;
  document.getElementById("cfgInviteGoal").value = appData.config.inviteGoalPoints;
  document.getElementById("cfgPricePlus").value = appData.config.pricePlusYER;
  document.getElementById("cfgPriceMax").value = appData.config.priceMaxYER;
  document.getElementById("cfgPriceDiamond").value = appData.config.priceDiamondYER;

  document.getElementById("staffMembersList").innerHTML = appData.staff.map(function (s, i) {
    return '<div style="display:flex; justify-content:space-between; padding:4px 0;">' +
      '<span>' + s.name + ' (' + s.role + ')</span>' +
      (s.role !== "super" ? '<button class="btn-danger small-btn" onclick="deleteStaff(' + i + ')">حذف</button>' : '') +
    '</div>';
  }).join("");

  const reqBox = document.getElementById("adminRequestsList");
  reqBox.innerHTML = appData.pendingRequests.length === 0
    ? "<p class='hint-text'>لا توجد طلبات معلقة.</p>"
    : appData.pendingRequests.map(function (r, idx) {
        return '<div class="card-section">' +
          '<div><strong>حساب ID: ' + r.userId + '</strong> — ' + r.details + '</div>' +
          '<div style="margin-top:6px; display:flex; gap:6px;">' +
            '<button class="btn-primary small-btn" onclick="approveReq(' + idx + ')">✅ قبول</button>' +
            '<button class="btn-danger small-btn" onclick="rejectReq(' + idx + ')">❌ رفض</button>' +
          '</div>' +
        '</div>';
      }).join("");

  const tBox = document.getElementById("adminTicketsList");
  tBox.innerHTML = appData.supportTickets.length === 0
    ? "<p class='hint-text'>لا توجد تذاكر دعم مفتوحة.</p>"
    : appData.supportTickets.map(function (t, idx) {
        return '<div class="card-section">' +
          '<div>' + t.text + ' (' + t.status + ')</div>' +
          '<button class="btn-primary small-btn" style="margin-top:6px;" onclick="replyTicket(' + idx + ')">رد وإغلاق</button>' +
        '</div>';
      }).join("");

  document.getElementById("adminAuditList").innerHTML = appData.auditLogs.map(function (l) {
    return "<div>• " + l + "</div>";
  }).join("");
}

function saveAdminSettings() {
  appData.config.freeAdsLimit = Number(document.getElementById("cfgFreeCount").value) || 10;
  appData.config.freeAdDays = Number(document.getElementById("cfgFreeDuration").value) || 10;
  appData.config.inviteGoalPoints = Number(document.getElementById("cfgInviteGoal").value) || 3;
  appData.config.pricePlusYER = Number(document.getElementById("cfgPricePlus").value) || 3000;
  appData.config.priceMaxYER = Number(document.getElementById("cfgPriceMax").value) || 7000;
  appData.config.priceDiamondYER = Number(document.getElementById("cfgPriceDiamond").value) || 14000;
  addAudit("المدير العام حدّث الإعدادات والأسعار.");
  persistData();
  renderAds();
  alert("✅ تم حفظ الإعدادات بنجاح.");
}

function createStaff() {
  const name = document.getElementById("newStaffName").value.trim();
  const pin = document.getElementById("newStaffPin").value.trim();
  const role = document.getElementById("newStaffRole").value;
  if (!name || !pin) {
    alert("أدخل اسم الموظف ورمز الدخول الخاص به.");
    return;
  }
  appData.staff.push({ name: name, pin: pin, role: role });
  document.getElementById("newStaffName").value = "";
  document.getElementById("newStaffPin").value = "";
  addAudit("المدير العام أضاف الموظف " + name + " (" + role + ").");
  persistData();
  refreshAdminUI();
  alert("✅ تمت إضافة الموظف بنجاح.");
}

function deleteStaff(idx) {
  const s = appData.staff[idx];
  appData.staff.splice(idx, 1);
  addAudit("المدير العام حذف الموظف " + s.name + ".");
  persistData();
  refreshAdminUI();
}

function approveReq(idx) {
  const req = appData.pendingRequests[idx];
  const u = appData.users[req.userId];
  if (u) {
    if (req.type === "verify") {
      u.verified = true;
      addAudit(activeStaffName + " وثّق حساب ID: " + u.id + ".");
    } else if (req.type === "package") {
      u.tier = req.tier;
      u.tierDaysLeft += req.days;
      u.totalChargedYER += req.amountYER;
      appData.ads.forEach(function (a) {
        if (a.ownerId === u.id) a.tier = req.tier;
      });
      addAudit(activeStaffName + " فعّل الباقة (" + req.tier + ") لحساب ID: " + u.id + ".");
    }
  }
  appData.pendingRequests.splice(idx, 1);
  persistData();
  renderAds();
  refreshAdminUI();
  alert("✅ تم التفعيل بنجاح.");
}

function rejectReq(idx) {
  const req = appData.pendingRequests[idx];
  addAudit(activeStaffName + " رفض طلب حساب ID: " + req.userId + ".");
  appData.pendingRequests.splice(idx, 1);
  persistData();
  refreshAdminUI();
}

function replyTicket(idx) {
  const reply = prompt("اكتب رد خدمة العملاء:");
  if (!reply) return;
  appData.supportTickets[idx].status = "تم الرد: " + reply;
  addAudit(activeStaffName + " رد على تذكرة دعم للعميل ID: " + appData.supportTickets[idx].userId + ".");
  persistData();
  refreshAdminUI();
}

function lookupUserById() {
  const id = Number(document.getElementById("adminLookupId").value);
  const box = document.getElementById("adminLookupResult");
  const u = appData.users[id];
  if (!u) {
    box.innerHTML = "<p style='color:var(--danger);'>❌ لا يوجد حساب بهذا الرقم.</p>";
    return;
  }
  const chatCount = appData.chats.filter(function (c) { return c.buyerId === u.id || c.sellerId === u.id; }).length;
  box.innerHTML =
    '<div class="card-section" style="margin-top:8px;">' +
      '<div><strong>الاسم:</strong> ' + u.name + ' (ID: ' + u.id + ') ' + (u.verified ? '✔️' : '') + '</div>' +
      '<div><strong>الباقة:</strong> ' + getTierLabel(u.tier) + ' (' + u.tierDaysLeft + ' يوم)</div>' +
      '<div><strong>إجمالي الشحن:</strong> ' + u.totalChargedYER.toLocaleString() + ' ر.ي</div>' +
      '<div><strong>نقاط الدعوة:</strong> ' + u.invitePoints + ' | <strong>إعلانات إضافية:</strong> ' + u.bonusFreeAds + '</div>' +
      '<div><strong>المحادثات:</strong> ' + chatCount + ' | <strong>المخالفات:</strong> ' + u.violations.length + '</div>' +
      '<div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">' +
        '<button class="btn-primary small-btn" onclick="adminGrantBonusAd(' + u.id + ')">+1 إعلان مجاني</button>' +
        '<button class="btn-outline small-btn" onclick="adminToggleVerify(' + u.id + ')">تبديل التوثيق ✔️</button>' +
        '<button class="btn-danger small-btn" onclick="adminToggleBan(' + u.id + ')">' + (u.restricted ? 'فك الحظر' : 'حظر/تقييد') + '</button>' +
      '</div>' +
    '</div>';
}

function adminGrantBonusAd(id) {
  const u = appData.users[id];
  if (!u) return;
  u.bonusFreeAds += 1;
  addAudit(activeStaffName + " منح إعلاناً مجانياً إضافياً لحساب ID: " + id + ".");
  persistData();
  lookupUserById();
}

function adminToggleVerify(id) {
  const u = appData.users[id];
  if (!u) return;
  u.verified = !u.verified;
  addAudit(activeStaffName + " غيّر حالة التوثيق لحساب ID: " + id + ".");
  persistData();
  renderAds();
  lookupUserById();
}

function adminToggleBan(id) {
  const u = appData.users[id];
  if (!u) return;
  u.restricted = !u.restricted;
  addAudit(activeStaffName + (u.restricted ? " حظر حساب ID: " : " فك حظر حساب ID: ") + id + ".");
  persistData();
  lookupUserById();
}

renderAds();
