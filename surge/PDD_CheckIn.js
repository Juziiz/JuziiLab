var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};
let PDD_CTX = null;
const PDD_NAME = "\u62FC\u591A\u591A\u6253\u5361";
const PDD_STATE_KEY = "pdd_qx_state_v1";
const PDD_API_BASE = "https://m.pinduoduo.net/proxy/api/api";
const PDD_DEFAULT_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Model/iPhone15,3 phh_ios_version/8.35.0 phh_ios_build/202612071710 pversion/0";
const PDD_PAGE_URL = "https://m.pinduoduo.net/tandy_vase.html?__rp_name=xbrand_points_landing&_pdd_fs=1&_pdd_tc=ffffff&_pdd_sbs=1&access_from=home&anchor_module=point_sign_module";
function pddHeader(headers, name) {
  const keys = Object.keys(headers || {});
  const target = String(name).toLowerCase();
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === target) return String(headers[keys[i]] || "");
  }
  return "";
}
function pddLoad() {
  try {
    const raw = PDD_CTX.storage.get(PDD_STATE_KEY);
    const obj = JSON.parse(raw || "{}");
    return obj && typeof obj === "object" ? obj : {};
  } catch (e) {
    return {};
  }
}
function pddSave(state) {
  PDD_CTX.storage.set(PDD_STATE_KEY, JSON.stringify(state));
}
function pddNotify(title, body) {
  PDD_CTX.notify({ title: PDD_NAME, body: title + (body ? "\n" + body : "") });
}
function pddLog(text) {
  console.log("[\u62FC\u591A\u591A\u6253\u5361] " + text);
}
function pddError(err) {
  return err && (err.message || err.error) || String(err || "\u672A\u77E5\u9519\u8BEF");
}
function pddSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function pddParseCookie(str) {
  const map = {};
  String(str || "").split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx <= 0) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) map[key] = val;
  });
  return map;
}
function pddCookieLine(map) {
  return Object.keys(map || {}).filter((k) => map[k] !== void 0 && map[k] !== "").map((k) => k + "=" + map[k]).join("; ");
}
function pddMergeCookies(dst, src) {
  let changed = false;
  Object.keys(src || {}).forEach((key) => {
    const val = String(src[key] === void 0 ? "" : src[key]);
    if (!val) return;
    if (String(dst[key] === void 0 ? "" : dst[key]) !== val) {
      dst[key] = val;
      changed = true;
    }
  });
  return changed;
}
function pddNum(val, fallback) {
  const n = Number(val);
  return isFinite(n) ? n : fallback;
}
function pddVal(obj, keys) {
  if (!obj || typeof obj !== "object") return void 0;
  for (let i = 0; i < keys.length; i++) {
    const v = obj[keys[i]];
    if (v !== void 0 && v !== null) return v;
  }
  return void 0;
}
function pddParseQuery(url) {
  const out = {};
  const s = String(url || "");
  const q = s.indexOf("?");
  if (q < 0) return out;
  let str = s.slice(q + 1);
  const h = str.indexOf("#");
  if (h >= 0) str = str.slice(0, h);
  str.split("&").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx <= 0) return;
    const key = pair.slice(0, idx);
    let val = pair.slice(idx + 1);
    try {
      val = decodeURIComponent(val.replace(/\+/g, "%20"));
    } catch (e) {
    }
    out[key] = val;
  });
  return out;
}
function pddCaptureRequest(req) {
  const url = String(req && req.url || "");
  const headers = req && req.headers || {};
  const st = pddLoad();
  const isApiHost = /^https?:\/\/api\.pinduoduo\.com\//i.test(url);
  const bucketName = isApiHost ? "apiCookies" : "cookies";
  if (!st[bucketName] || typeof st[bucketName] !== "object") st[bucketName] = {};
  let dirty = false;
  const oldToken = st.token || "";
  const cookieMap = pddParseCookie(pddHeader(headers, "cookie"));
  if (Object.keys(cookieMap).length && pddMergeCookies(st[bucketName], cookieMap)) dirty = true;
  const ckEtag = cookieMap.ETag || cookieMap.etag || "";
  const hdrEtag = pddHeader(headers, "etag").trim();
  const etag = hdrEtag || ckEtag;
  if (etag && etag !== st.etag) {
    st.etag = etag;
    dirty = true;
  }
  const hdrToken = pddHeader(headers, "accesstoken").trim();
  const web = st.cookies || {};
  if (hdrToken) {
    if (hdrToken !== oldToken) {
      st.token = hdrToken;
      st.cookies = st.cookies || {};
      st.cookies.PDDAccessToken = hdrToken;
      dirty = true;
    }
  } else if (web.PDDAccessToken && web.PDDAccessToken !== oldToken) {
    st.token = web.PDDAccessToken;
    dirty = true;
  }
  if (st.token && st.token !== oldToken) st.tokenAt = Date.now();
  const uidMatch = url.match(/[?&]pdduid=(\d+)/);
  const uidCandidate = (uidMatch && uidMatch[1] !== "0" ? uidMatch[1] : "") || (web.pdd_user_id && web.pdd_user_id !== "0" ? web.pdd_user_id : "");
  if (uidCandidate && uidCandidate !== "0" && uidCandidate !== st.uid) {
    st.uid = uidCandidate;
    dirty = true;
  }
  if (web.pdd_user_uin && web.pdd_user_uin !== st.uin) {
    st.uin = web.pdd_user_uin;
    dirty = true;
  }
  const anti = pddHeader(headers, "anti-token").trim();
  if (anti && anti.length >= 20 && anti !== st.antiToken) {
    st.antiToken = anti;
    st.antiTokenAt = Date.now();
    dirty = true;
  }
  const ua = pddHeader(headers, "user-agent").trim();
  if (ua && !isApiHost && /iPhone|iPad|Android/i.test(ua) && ua !== st.ua) {
    st.ua = ua;
    dirty = true;
  }
  const referer = pddHeader(headers, "referer").trim();
  if (referer && /xbrand_points_landing|tandy_vase/i.test(referer) && referer !== st.pageUrl) {
    st.pageUrl = referer;
    dirty = true;
  }
  const urlQuery = pddParseQuery(url);
  const refQuery = pddParseQuery(referer);
  if (urlQuery.access_from && urlQuery.access_from !== st.accessFrom) {
    st.accessFrom = urlQuery.access_from;
    dirty = true;
  }
  if (!isApiHost && /m\.pinduoduo\.net/i.test(url) && /brand_activity_subsidy\.html/i.test(url) && /[?&]home_rec_goods=/i.test(url) && url !== st.bsPageUrl) {
    st.bsPageUrl = url;
    dirty = true;
  }
  const lightByUrl = /(?:[?&]__rp_name=xbrand_special_sale(?:&|$)|xbrand_special_sale\.html)/i.test(url);
  const lightByRef = /(?:[?&]__rp_name=xbrand_special_sale(?:&|$)|xbrand_special_sale\.html)/i.test(referer);
  if (lightByUrl || lightByRef) {
    const encrypt = lightByUrl && urlQuery.encrypt_access_from || lightByRef && refQuery.encrypt_access_from || "";
    if (encrypt && encrypt !== st.lightEncrypt) {
      st.lightEncrypt = encrypt;
      dirty = true;
    }
    const accessFrom = lightByUrl && urlQuery.access_from || lightByRef && refQuery.access_from || "";
    if (accessFrom && accessFrom !== st.lightAccessFrom) {
      st.lightAccessFrom = accessFrom;
      dirty = true;
    }
    const now = Date.now();
    if (!st.lightPageSeenAt || now - st.lightPageSeenAt > 864e5) {
      st.lightPageSeenAt = now;
      dirty = true;
    }
  }
  const tokenChanged = !!(st.token && st.token !== oldToken);
  if (dirty) {
    st.updatedAt = Date.now();
    pddSave(st);
    if (tokenChanged) {
      pddLog("CK \u5DF2" + (oldToken ? "\u66F4\u65B0" : "\u83B7\u53D6") + "\uFF0CCookie \u9879\u6570=" + Object.keys(st.cookies || {}).length + "\uFF0Canti-token=" + (st.antiToken ? "\u6709" : "\u65E0"));
      if (!oldToken) {
        pddNotify("CK \u83B7\u53D6\u6210\u529F", "\u767B\u5F55\u51ED\u8BC1\u5DF2\u81EA\u52A8\u4FDD\u5B58\uFF0C\u6BCF\u65E5\u81EA\u52A8\u6253\u5361");
      } else {
        pddNotify("CK \u5DF2\u66F4\u65B0", "\u5DF2\u6355\u83B7\u65B0\u7684\u767B\u5F55\u51ED\u8BC1");
      }
    }
  }
}
function pddBuildCookie(st) {
  const map = Object.assign({}, st.cookies || {});
  if (st.token) map.PDDAccessToken = st.token;
  if (st.uid) map.pdd_user_id = st.uid;
  if (st.uin) map.pdd_user_uin = st.uin;
  return pddCookieLine(map);
}
function pddEtagOf(st) {
  return st.etag || st.cookies && (st.cookies.ETag || st.cookies.etag) || "";
}
function pddCaptureSetCookie(st, res) {
  try {
    const hdrs = res && res.headers;
    if (!hdrs) return;
    let list = [];
    if (typeof hdrs.getAll === "function") list = hdrs.getAll("set-cookie") || [];
    else if (hdrs["set-cookie"]) list = [].concat(hdrs["set-cookie"]);
    if (!list.length) return;
    if (!st.cookies || typeof st.cookies !== "object") st.cookies = {};
    let changed = false;
    list.forEach((line) => {
      const first = String(line || "").split(";")[0];
      const idx = first.indexOf("=");
      if (idx <= 0) return;
      const k = first.slice(0, idx).trim();
      const v = first.slice(idx + 1).trim();
      if (!k || !v || v === "deleted") return;
      if (st.cookies[k] !== v) {
        st.cookies[k] = v;
        changed = true;
      }
      if (k === "PDDAccessToken" && v !== st.token) {
        st.token = v;
        st.tokenAt = Date.now();
        changed = true;
        pddLog("\u670D\u52A1\u7AEF\u8F6E\u6362\u4E86 PDDAccessToken\uFF0C\u5DF2\u4FDD\u5B58\u65B0 token");
      }
    });
    if (changed) pddSave(st);
  } catch (e) {
  }
}
function pddPost(st, path, payload) {
  const url = PDD_API_BASE + path + (path.indexOf("?") >= 0 ? "&" : "?") + "pdduid=" + encodeURIComponent(st.uid || "0");
  const headers = {
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "zh-CN,zh-Hans;q=0.9",
    "Content-Type": "application/json;charset=UTF-8",
    "Origin": "https://m.pinduoduo.net",
    "Referer": st.pageUrl || PDD_PAGE_URL,
    "User-Agent": st.ua || PDD_DEFAULT_UA,
    "Cookie": pddBuildCookie(st),
    "p-mode": "1"
  };
  if (st.antiToken) headers["anti-token"] = st.antiToken;
  const etag = pddEtagOf(st);
  if (etag) headers["ETag"] = etag;
  const opts = {
    url,
    method: "POST",
    headers,
    body: JSON.stringify(payload || {})
  };
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("\u8BF7\u6C42\u8D85\u65F6"));
    }, 2e4);
    PDD_CTX.http.post(opts.url, { headers: opts.headers, body: opts.body, timeout: 2e4 }).then((res) => __async(null, null, function* () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      pddCaptureSetCookie(st, res);
      let json = null;
      try {
        json = yield res.json();
      } catch (e) {
        json = null;
      }
      resolve({ status: res && res.status, json, body: json ? JSON.stringify(json).slice(0, 500) : "" });
    }), (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(pddError(err)));
    });
  });
}
function pddRespCode(json) {
  if (!json || typeof json !== "object") return null;
  if (json.error_code !== void 0 && json.error_code !== null) return pddNum(json.error_code, null);
  if (json.errorCode !== void 0 && json.errorCode !== null) return pddNum(json.errorCode, null);
  return null;
}
function pddRespMsg(json) {
  if (!json || typeof json !== "object") return "";
  return String(json.error_msg || json.errorMsg || json.message || json.toast || "");
}
function pddIsAuthFail(json) {
  const code = pddRespCode(json);
  return code === 40001 || code === 40003 || code === 43058;
}
function pddIsRisk(json) {
  const code = pddRespCode(json);
  const msg = pddRespMsg(json);
  return code === 54001 || code === 54002 || code === 54003 || code === 43042 || code === 10018 || /风控|验证|拦截|频繁|异常|anti/i.test(msg);
}
function pddAnalyzeIndex(json) {
  const root = json && (json.result || json.data) || {};
  const signIn = root.signIn || root.sign_in || {};
  const rawList = signIn.sevenSignItemList || signIn.seven_sign_item_list || [];
  const list = Array.isArray(rawList) ? rawList : [];
  const btn = signIn.signBtnStatus !== void 0 ? pddNum(signIn.signBtnStatus, -1) : pddNum(signIn.sign_btn_status, -1);
  let today = null;
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    if (it && (it.todayItem === true || it.today_item === true)) {
      today = it;
      break;
    }
  }
  if (!today) {
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it && (pddNum(it.status, -1) === 0 || pddNum(it.status, -1) === 3)) {
        today = it;
        break;
      }
    }
  }
  const status = today ? pddNum(today.status, -1) : -1;
  const isDraw = !!(today && (today.isDraw === true || today.is_draw === true));
  let state = "unknown";
  if (isDraw) state = "draw";
  else if (today && status === 0) state = "can";
  else if (today && (status === 1 || status === 3)) state = "signed";
  else if (!today && btn === 0) state = "can";
  else if (!today && btn > 0) state = "signed";
  else if (status === 4) state = "notSign";
  const daysRaw = signIn.signInStatus !== void 0 ? signIn.signInStatus : signIn.sign_in_status;
  const days = daysRaw !== void 0 && daysRaw !== null && daysRaw !== "" && isFinite(Number(daysRaw)) ? Number(daysRaw) : null;
  const pointRaw = root.point !== void 0 ? root.point : root.userPoint;
  const point = pointRaw !== void 0 && pointRaw !== null && pointRaw !== "" && isFinite(Number(pointRaw)) ? Number(pointRaw) : null;
  return {
    state,
    status,
    btn,
    isDraw,
    days,
    point,
    hasSignModule: !!(root.signIn || root.sign_in)
  };
}
function pddSummary(info) {
  const parts = [];
  if (info && info.point !== null && info.point !== void 0) parts.push("\u79EF\u5206\uFF1A" + info.point);
  if (info && info.days !== null && info.days !== void 0) parts.push("\u8FDE\u7EED\u6253\u5361\uFF1A" + info.days + " \u5929");
  return parts.join("\n");
}
let pddAuthFailed = false;
function pddSignCron() {
  return __async(this, null, function* () {
    const st = pddLoad();
    if (!st.token && !st.uid) {
      pddNotify("\u672A\u83B7\u53D6\u5230 CK", "\u8BF7\u5148\u6253\u5F00\u62FC\u591A\u591A \u2192 \u767E\u4EBF\u8865\u8D34\u4F1A\u5458\u9875\uFF08\u6253\u5361\u9875\uFF09\u4E00\u6B21\uFF0C\u81EA\u52A8\u83B7\u53D6\u767B\u5F55\u51ED\u8BC1");
      return;
    }
    if (!st.token || !st.uid) {
      pddNotify("CK \u4E0D\u5B8C\u6574", "\u7F3A\u5C11 " + (!st.token ? "PDDAccessToken" : "pdd_user_id") + "\uFF0C\u8BF7\u6253\u5F00\u62FC\u591A\u591A\u767E\u4EBF\u8865\u8D34\u4F1A\u5458\u9875\u4E00\u6B21");
      return;
    }
    pddLog("\u5F00\u59CB\uFF1Auid=" + st.uid + "\uFF0Ctoken \u957F\u5EA6=" + st.token.length);
    let indexRes;
    try {
      indexRes = yield pddPost(st, "/brand-burberry/bybt_point/index", { access_from: "home", isPostRisk: true });
    } catch (e) {
      pddNotify("\u6253\u5361\u5931\u8D25", "\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25\uFF1A" + pddError(e));
      return;
    }
    pddLog("index HTTP=" + indexRes.status + " body=" + String(indexRes.body || "").slice(0, 200));
    if (pddIsAuthFail(indexRes.json)) {
      pddAuthFailed = true;
      pddNotify("\u62FC\u591A\u591A CK \u5DF2\u5931\u6548", "\u8BF7\u6253\u5F00\u62FC\u591A\u591A App \u6216\u767E\u4EBF\u8865\u8D34\u4F1A\u5458\u6253\u5361\u9875\u4E00\u6B21\uFF0C\u81EA\u52A8\u6355\u83B7\u65B0\u7684 CK");
      return;
    }
    if (!indexRes.json || indexRes.json.success === false) {
      const msg = pddRespMsg(indexRes.json) || "HTTP " + indexRes.status;
      const code = pddRespCode(indexRes.json);
      pddNotify(pddIsRisk(indexRes.json) ? "\u6253\u5361\u88AB\u98CE\u63A7" : "\u6253\u5361\u5931\u8D25", (code !== null ? "\u9519\u8BEF\u7801\uFF1A" + code + "\n" : "") + msg);
      return;
    }
    const before = pddAnalyzeIndex(indexRes.json);
    pddLog("\u72B6\u6001=" + before.state + "\uFF0Cbtn=" + before.btn + "\uFF0C\u4ECA\u65E5status=" + before.status + "\uFF0C\u79EF\u5206=" + before.point + "\uFF0C\u8FDE\u7EED=" + before.days);
    if (before.state === "signed") {
      pddNotify("\u4ECA\u65E5\u5DF2\u6253\u5361", pddSummary(before) || "\u660E\u65E5\u53EF\u7EE7\u7EED\u6253\u5361");
      st.lastRunDate = pddToday();
      st.lastResult = "signed";
      pddSave(st);
      return;
    }
    if (before.state === "draw") {
      pddNotify("\u4ECA\u65E5\u4E3A\u6253\u5361\u62BD\u5956\u65E5", "\u5DF2\u8DF3\u8FC7\uFF0C\u4E0D\u81EA\u52A8\u62BD\u5956" + (pddSummary(before) ? "\n" + pddSummary(before) : ""));
      st.lastRunDate = pddToday();
      st.lastResult = "draw";
      pddSave(st);
      return;
    }
    if (before.state !== "can") {
      pddNotify("\u4ECA\u65E5\u6682\u4E0D\u53EF\u6253\u5361", (before.hasSignModule ? "\u672A\u627E\u5230\u53EF\u6253\u5361\u72B6\u6001" : "\u9875\u9762\u672A\u8FD4\u56DE\u6253\u5361\u6A21\u5757") + (pddSummary(before) ? "\n" + pddSummary(before) : ""));
      st.lastRunDate = pddToday();
      st.lastResult = "unknown";
      pddSave(st);
      return;
    }
    let signRes;
    try {
      signRes = yield pddPost(st, "/brand-burberry/bybt_point/manual_sign", { is_draw: false, isPostRisk: true });
    } catch (e) {
      pddNotify("\u6253\u5361\u5931\u8D25", "\u7B7E\u5230\u8BF7\u6C42\u5931\u8D25\uFF1A" + pddError(e));
      return;
    }
    pddLog("manual_sign HTTP=" + signRes.status + " body=" + String(signRes.body || "").slice(0, 200));
    if (pddIsAuthFail(signRes.json)) {
      pddAuthFailed = true;
      pddNotify("\u62FC\u591A\u591A CK \u5DF2\u5931\u6548", "\u8BF7\u6253\u5F00\u62FC\u591A\u591A App \u6216\u767E\u4EBF\u8865\u8D34\u4F1A\u5458\u6253\u5361\u9875\u4E00\u6B21\uFF0C\u81EA\u52A8\u6355\u83B7\u65B0\u7684 CK");
      return;
    }
    if (!signRes.json || signRes.json.success === false) {
      const msg = pddRespMsg(signRes.json) || "HTTP " + signRes.status;
      const code = pddRespCode(signRes.json);
      if (/已打卡|已签到|已签|重复/.test(msg)) {
        pddNotify("\u4ECA\u65E5\u5DF2\u6253\u5361", (pddSummary(before) ? pddSummary(before) + "\n" : "") + msg);
        return;
      }
      pddNotify(pddIsRisk(signRes.json) ? "\u6253\u5361\u88AB\u98CE\u63A7" : "\u6253\u5361\u5931\u8D25", (code !== null ? "\u9519\u8BEF\u7801\uFF1A" + code + "\n" : "") + msg);
      return;
    }
    const signResult = signRes.json && (signRes.json.result || {}) || {};
    const toast = String(signResult.toast || signRes.json.toast || "").trim();
    yield pddSleep(1e3);
    let after = before;
    try {
      const again = yield pddPost(st, "/brand-burberry/bybt_point/index", { access_from: "home", isPostRisk: true });
      if (again.json && again.json.success !== false && !pddIsAuthFail(again.json)) after = pddAnalyzeIndex(again.json);
    } catch (e) {
      pddLog("\u590D\u67E5\u5931\u8D25\uFF1A" + pddError(e));
    }
    const lines = [];
    if (toast) lines.push(toast);
    if (after.point !== null && before.point !== null && after.point !== before.point) {
      lines.push("\u79EF\u5206\uFF1A" + before.point + " \u2192 " + after.point + "\uFF08+" + (after.point - before.point) + "\uFF09");
    } else if (after.point !== null) {
      lines.push("\u79EF\u5206\uFF1A" + after.point);
    }
    if (after.days !== null && after.days !== void 0) lines.push("\u8FDE\u7EED\u6253\u5361\uFF1A" + after.days + " \u5929");
    pddNotify("\u62FC\u591A\u591A\u6253\u5361\u6210\u529F", lines.join("\n") || "\u6253\u5361\u5B8C\u6210");
    st.lastRunDate = pddToday();
    st.lastResult = "signed";
    pddSave(st);
  });
}
const PDD_LIGHT_INDEX = "/brand-sega/special-sale-coupon/index";
const PDD_LIGHT_START = "/brand-sega/light-up/start_task";
const PDD_LIGHT_END = "/brand-sega/light-up/end_task";
const PDD_LIGHT_MAX_WAIT = 55;
const PDD_LIGHT_STATUS_TEXT = {
  20: "\u53EF\u70B9\u4EAE",
  21: "\u70B9\u4EAE\u4E2D",
  22: "\u4ECA\u65E5\u5DF2\u70B9\u4EAE",
  23: "\u53EF\u70B9\u4EAE",
  24: "\u5DF2\u8FBE\u6807\u5F85\u5151\u6362",
  25: "\u70B9\u4EAE\u5931\u8D25",
  26: "\u5DF2\u5151\u6362",
  27: "\u5DF2\u5151\u6362",
  28: "\u9700\u89E3\u9501",
  29: "\u9700\u89E3\u9501",
  30: "\u7248\u672C\u4E0D\u652F\u6301",
  40: "\u5F85\u9886\u5238",
  41: "\u8865\u5238\u4E2D",
  99: "\u8BBE\u5907\u9650\u5236"
};
function pddLightEncryptOf(st) {
  return st.lightEncrypt || st.encryptAccessFrom || "";
}
function pddLightPayload(st, extra, enc) {
  const body = { isPostRisk: true };
  const af = st.lightAccessFrom || st.accessFrom;
  if (af) body.access_from = af;
  const e = enc !== void 0 ? enc : pddLightEncryptOf(st);
  if (e) body.encrypt_access_from = e;
  return Object.assign(body, extra || {});
}
function pddFetchPage(url, st) {
  const headers = {
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh-Hans;q=0.9",
    "Referer": "https://m.pinduoduo.net/index.html",
    "User-Agent": st.ua || PDD_DEFAULT_UA,
    "Cookie": pddBuildCookie(st)
  };
  const pageEtag = pddEtagOf(st);
  if (pageEtag) headers["ETag"] = pageEtag;
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("\u8BF7\u6C42\u8D85\u65F6"));
    }, 2e4);
    PDD_CTX.http.get(url, { headers, timeout: 2e4 }).then((res) => __async(null, null, function* () {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      pddCaptureSetCookie(st, res);
      let text = "";
      try {
        text = yield res.text();
      } catch (e) {
        text = "";
      }
      resolve({ status: res && res.status, body: text || "" });
    }), (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(pddError(err)));
    });
  });
}
function pddExtractLightEncrypt(html) {
  const s = String(html || "");
  const m = s.match(/"encrypt_access_from"\s*:\s*"([^"]+)"/);
  if (m) return m[1];
  const m2 = s.match(/encrypt_access_from(?:=|%3D)([^&"'\\]+)/i);
  if (m2) {
    try {
      return decodeURIComponent(m2[1]);
    } catch (e) {
      return m2[1];
    }
  }
  return "";
}
function pddRefreshLightEncrypt(st) {
  return __async(this, null, function* () {
    if (!st.bsPageUrl) return "";
    const res = yield pddFetchPage(st.bsPageUrl, st);
    if (!res || res.status !== 200) return "";
    const enc = pddExtractLightEncrypt(res.body);
    if (enc) {
      if (enc !== st.lightEncrypt) {
        st.lightEncrypt = enc;
        pddSave(st);
      }
      return enc;
    }
    return "";
  });
}
function pddLightUnwrap(json) {
  const root = json && (json.result || json.data) || {};
  if (root && typeof root === "object" && root.data && typeof root.data === "object") return { outer: root, data: root.data };
  return { outer: root || {}, data: root || {} };
}
function pddLightIndex(st, enc) {
  return __async(this, null, function* () {
    const res = yield pddPost(st, PDD_LIGHT_INDEX, pddLightPayload(st, { access_from: st.lightAccessFrom || st.accessFrom || "home" }, enc));
    const json = res.json;
    const root = json && (json.result || json.data) || {};
    const lm = pddVal(root, ["light_up_module", "lightUpModule"]) || {};
    return {
      res,
      json,
      ok: !!(json && json.success !== false && !pddIsAuthFail(json)),
      auth: pddIsAuthFail(json),
      status: pddNum(pddVal(lm, ["activity_status", "activityStatus"]), -1),
      cur: pddNum(pddVal(lm, ["current_num", "currentNum"]), -1),
      target: pddNum(pddVal(lm, ["target_num", "targetNum"]), -1),
      text: String(pddVal(lm, ["narrow_style_text", "narrowStyleText"]) || "")
    };
  });
}
function pddLightStart(st) {
  return __async(this, null, function* () {
    const res = yield pddPost(st, PDD_LIGHT_START, pddLightPayload(st));
    const u = pddLightUnwrap(res.json);
    return {
      res,
      json: res.json,
      auth: pddIsAuthFail(res.json),
      code: pddNum(pddVal(u.outer, ["code"]), null),
      msg: String(pddVal(u.outer, ["msg"]) || pddRespMsg(res.json) || ""),
      status: pddNum(pddVal(u.data, ["status"]), -1),
      toast: String(pddVal(u.data, ["toast"]) || ""),
      taskId: pddVal(u.data, ["taskId", "task_id"]),
      duration: pddNum(pddVal(u.data, ["taskDuration", "task_duration"]), NaN)
    };
  });
}
function pddLightEnd(st, taskId) {
  return __async(this, null, function* () {
    const res = yield pddPost(st, PDD_LIGHT_END, pddLightPayload(st, { task_id: taskId }));
    const u = pddLightUnwrap(res.json);
    return {
      res,
      json: res.json,
      auth: pddIsAuthFail(res.json),
      code: pddNum(pddVal(u.outer, ["code"]), null),
      msg: String(pddVal(u.outer, ["msg"]) || pddRespMsg(res.json) || ""),
      status: pddNum(pddVal(u.data, ["status"]), -1),
      toast: String(pddVal(u.data, ["toast"]) || ""),
      allSuccess: !!(pddVal(u.data, ["allSuccess", "all_success"]) === true),
      failCode: pddVal(u.data, ["failCode", "fail_code"])
    };
  });
}
function pddLightProgress(idx) {
  if (idx && idx.cur >= 0 && idx.target > 0) return "\u70B9\u4EAE\u8FDB\u5EA6\uFF1A" + idx.cur + "/" + idx.target;
  return "";
}
function pddLightUpCron() {
  return __async(this, null, function* () {
    const st = pddLoad();
    if (!st.token || !st.uid) return;
    let enc = pddLightEncryptOf(st);
    let encSource = st.lightEncrypt ? "\u9875\u9762" : st.encryptAccessFrom ? "\u65E7\u7F13\u5B58" : "\u65E0";
    if (!st.lightEncrypt && st.bsPageUrl) {
      try {
        const fetched = yield pddRefreshLightEncrypt(st);
        if (fetched) {
          enc = fetched;
          encSource = "\u81EA\u52A8\u83B7\u53D6";
        }
      } catch (e) {
        pddLog("\u70B9\u4EAE\uFF1A\u83B7\u53D6\u5165\u53E3\u53C2\u6570\u5931\u8D25\uFF1A" + pddError(e));
      }
    }
    let idx;
    try {
      idx = yield pddLightIndex(st, enc);
    } catch (e) {
      pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5931\u8D25", "\u67E5\u8BE2\u72B6\u6001\u5931\u8D25\uFF1A" + pddError(e));
      return;
    }
    if (idx.ok && (idx.status === 99 || idx.status === 28 || idx.status === -1) && st.bsPageUrl) {
      let fresh = "";
      try {
        fresh = yield pddRefreshLightEncrypt(st);
      } catch (e) {
        pddLog("\u70B9\u4EAE\uFF1A\u5237\u65B0\u5165\u53E3\u53C2\u6570\u5931\u8D25\uFF1A" + pddError(e));
      }
      if (fresh && fresh !== enc) {
        enc = fresh;
        encSource = "\u81EA\u52A8\u5237\u65B0";
        try {
          idx = yield pddLightIndex(st, enc);
        } catch (e) {
          pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5931\u8D25", "\u67E5\u8BE2\u72B6\u6001\u5931\u8D25\uFF1A" + pddError(e));
          return;
        }
      }
    }
    for (let attempt = 1; attempt <= 2; attempt++) {
      if (idx.ok && idx.status === 99 && enc) {
        pddLog("\u70B9\u4EAE\uFF1A\u8BBE\u5907\u9650\u5236\uFF0899\uFF09\uFF0C4 \u79D2\u540E\u91CD\u8BD5\uFF08" + attempt + "/2\uFF09");
        yield pddSleep(4e3);
        try {
          idx = yield pddLightIndex(st, enc);
        } catch (e) {
          pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5931\u8D25", "\u67E5\u8BE2\u72B6\u6001\u5931\u8D25\uFF1A" + pddError(e));
          return;
        }
      } else {
        break;
      }
    }
    pddLog("\u70B9\u4EAE\u72B6\u6001=" + idx.status + "\uFF08" + (PDD_LIGHT_STATUS_TEXT[idx.status] || "\u672A\u77E5") + "\uFF09\uFF0C\u8FDB\u5EA6=" + idx.cur + "/" + idx.target + "\uFF0Cencrypt=" + (enc ? "\u6709" : "\u65E0") + "\uFF0C\u6765\u6E90=" + encSource);
    if (idx.auth) {
      pddAuthFailed = true;
      return;
    }
    if (!idx.ok) {
      const code = pddRespCode(idx.json);
      const msg = pddRespMsg(idx.json) || "HTTP " + (idx.res && idx.res.status);
      pddNotify("\u6D88\u8D39\u5238\u67E5\u8BE2\u5931\u8D25", (code !== null ? "\u9519\u8BEF\u7801\uFF1A" + code + "\n" : "") + msg);
      return;
    }
    if (idx.status === 22) {
      pddLog("\u70B9\u4EAE\uFF1A\u4ECA\u65E5\u5DF2\u70B9\u4EAE");
      return;
    }
    if (idx.status < 0) {
      pddLog("\u70B9\u4EAE\uFF1A\u672A\u8FD4\u56DE\u70B9\u4EAE\u6A21\u5757\uFF0Cbody=" + String(idx.res && idx.res.body || "").slice(0, 240));
      pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u4E0D\u53EF\u7528", enc ? "\u63A5\u53E3\u672A\u8FD4\u56DE\u70B9\u4EAE\u6A21\u5757\uFF0C\u8D26\u53F7\u53EF\u80FD\u672A\u53C2\u4E0E\u8BE5\u6D3B\u52A8" : "\u672A\u83B7\u53D6\u5230\u70B9\u4EAE\u6D3B\u52A8\uFF0C\u8BF7\u6253\u5F00\u62FC\u591A\u591A \u2192 \u767E\u4EBF\u8865\u8D34 \u2192 \u6D88\u8D39\u5238\u9875\u4E00\u6B21\u518D\u8FD0\u884C");
      return;
    }
    if (idx.status === 99) {
      if (!enc) {
        pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u7F3A\u5C11\u5165\u53E3\u53C2\u6570", "\u8BF7\u6253\u5F00\u62FC\u591A\u591A \u2192 \u767E\u4EBF\u8865\u8D34 \u2192 \u6D88\u8D39\u5238\u9875\u4E00\u6B21\uFF0C\u518D\u8FD0\u884C\u4EFB\u52A1");
      } else {
        pddLog("\u70B9\u4EAE\uFF1A\u8BBE\u5907\u9650\u5236\uFF0899\uFF09\uFF0C\u8DF3\u8FC7");
        pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u672A\u5B8C\u6210", "\u8BBE\u5907\u9650\u5236\uFF0899\uFF09\uFF1A\u540C\u4E00\u8BBE\u5907\u4EC5\u9650\u4E00\u4E2A\u8D26\u53F7\uFF0C\u6216\u63A5\u53E3\u4E34\u65F6\u9650\u6D41\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5");
      }
      return;
    }
    if ((idx.status === 28 || idx.status === 29) && !enc) {
      pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u7F3A\u5C11\u5165\u53E3\u53C2\u6570", "\u8BF7\u6253\u5F00\u62FC\u591A\u591A \u2192 \u767E\u4EBF\u8865\u8D34 \u2192 \u6D88\u8D39\u5238\u9875\u4E00\u6B21\uFF0C\u518D\u8FD0\u884C\u4EFB\u52A1");
      return;
    }
    if (idx.status !== 20 && idx.status !== 23) {
      if ([24, 26, 27, 40, 41].indexOf(idx.status) >= 0 && idx.target > 0 && idx.cur >= idx.target) {
        pddLog("\u70B9\u4EAE\uFF1A\u5DF2\u96C6\u6EE1 " + idx.cur + "/" + idx.target + "\uFF08" + (PDD_LIGHT_STATUS_TEXT[idx.status] || "\u672A\u77E5") + "\uFF09");
      } else {
        pddLog("\u70B9\u4EAE\uFF1A\u5F53\u524D\u4E0D\u53EF\u70B9\u4EAE\uFF08" + idx.status + " " + (PDD_LIGHT_STATUS_TEXT[idx.status] || "\u672A\u77E5") + "\uFF09\uFF0C\u8DF3\u8FC7");
      }
      return;
    }
    if (idx.target > 0 && idx.cur >= idx.target) {
      pddLog("\u70B9\u4EAE\uFF1A\u5DF2\u96C6\u6EE1 " + idx.cur + "/" + idx.target);
      return;
    }
    let start;
    try {
      start = yield pddLightStart(st);
    } catch (e) {
      pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5931\u8D25", "\u5F00\u59CB\u4EFB\u52A1\u5931\u8D25\uFF1A" + pddError(e));
      return;
    }
    pddLog("start_task status=" + start.status + " code=" + start.code + " taskId=" + (start.taskId || "") + " duration=" + start.duration + " toast=" + start.toast + " msg=" + start.msg);
    if (start.auth) {
      pddAuthFailed = true;
      return;
    }
    if (start.status !== 0 || !start.taskId) {
      const reason = start.toast || start.msg || "status=" + start.status;
      pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5931\u8D25", "\u5F00\u59CB\u4EFB\u52A1\u672A\u6210\u529F" + (start.code !== null && start.code !== void 0 ? "\uFF08" + start.code + "\uFF09" : "") + "\n" + reason);
      return;
    }
    const taskId = String(start.taskId);
    let secs = isFinite(start.duration) && start.duration > 0 ? Math.ceil(start.duration) : 0;
    if (secs > PDD_LIGHT_MAX_WAIT) {
      pddLog("\u70B9\u4EAE\uFF1A\u4EFB\u52A1\u65F6\u957F " + secs + " \u79D2\u8D85\u8FC7\u4E0A\u9650 " + PDD_LIGHT_MAX_WAIT + " \u79D2\uFF0C\u6309\u4E0A\u9650\u7B49\u5F85");
      secs = PDD_LIGHT_MAX_WAIT;
    }
    if (secs > 0) {
      pddLog("\u70B9\u4EAE\uFF1A\u6D4F\u89C8\u4EFB\u52A1\u5F00\u59CB\uFF0C\u7B49\u5F85 " + secs + " \u79D2\u540E\u5B8C\u6210");
      yield pddSleep((secs + 1) * 1e3);
    } else {
      yield pddSleep(300);
    }
    let end = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        end = yield pddLightEnd(st, taskId);
      } catch (e) {
        pddLog("end_task \u7B2C " + attempt + " \u6B21\u8BF7\u6C42\u5F02\u5E38\uFF1A" + pddError(e));
        if (attempt < 3) {
          yield pddSleep(2e3);
          continue;
        }
        pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5931\u8D25", "\u5B8C\u6210\u4EFB\u52A1\u5931\u8D25\uFF1A" + pddError(e));
        return;
      }
      pddLog("end_task \u7B2C " + attempt + " \u6B21\uFF1Astatus=" + end.status + " code=" + end.code + " allSuccess=" + end.allSuccess + " toast=" + end.toast + " msg=" + end.msg);
      if (end.auth) {
        pddAuthFailed = true;
        return;
      }
      if (end.status === 0) break;
      if (attempt < 3) yield pddSleep(2e3);
    }
    yield pddSleep(800);
    let after = null;
    try {
      after = yield pddLightIndex(st);
    } catch (e) {
      pddLog("\u70B9\u4EAE\u590D\u67E5\u5931\u8D25\uFF1A" + pddError(e));
    }
    if (end && end.status === 0) {
      const lines = [];
      if (end.toast) lines.push(end.toast);
      lines.push("\u672C\u6B21\u6D4F\u89C8\uFF1A" + secs + " \u79D2");
      const prog = pddLightProgress(after);
      if (prog) lines.push(prog);
      if (end.allSuccess || after && after.target > 0 && after.cur >= after.target) lines.push("\u5DF2\u96C6\u6EE1\uFF0C\u53EF\u5230\u6D88\u8D39\u5238\u9875\u5151\u6362");
      pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u6210\u529F", lines.join("\n"));
    } else {
      const lines = [];
      const failCode = end ? end.code : null;
      const failMsg = end && (end.toast || end.msg) || "";
      if (failCode !== null && failCode !== void 0) lines.push("\u9519\u8BEF\u7801\uFF1A" + failCode);
      if (failMsg) lines.push(failMsg);
      const prog = pddLightProgress(after);
      if (prog) lines.push(prog);
      pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5931\u8D25", lines.join("\n") || "\u5B8C\u6210\u4EFB\u52A1\u672A\u6210\u529F");
    }
  });
}
function pddCron() {
  return __async(this, null, function* () {
    pddAuthFailed = false;
    yield pddSignCron();
    if (pddAuthFailed) return;
    try {
      yield pddLightUpCron();
    } catch (e) {
      pddLog("\u6D88\u8D39\u5238\u70B9\u4EAE\u5F02\u5E38\uFF1A" + pddError(e));
      pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5F02\u5E38", pddError(e));
    }
  });
}
function pddToday() {
  const d = /* @__PURE__ */ new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function pddKeepAlive() {
  return __async(this, null, function* () {
    const st = pddLoad();
    if (!st.token || !st.uid) return;
    try {
      const res = yield pddPost(st, "/brand-burberry/bybt_point/index", { access_from: "home", isPostRisk: true });
      if (pddIsAuthFail(res.json)) {
        pddLog("\u4FDD\u6D3B\u53D1\u73B0 CK \u5DF2\u5931\u6548\uFF0C\u9519\u8BEF\u7801=" + pddRespCode(res.json));
        if (!st.authFailNotifiedAt || Date.now() - st.authFailNotifiedAt > 864e5) {
          st.authFailNotifiedAt = Date.now();
          pddSave(st);
          pddNotify("\u62FC\u591A\u591A CK \u5DF2\u5931\u6548", "\u8BF7\u6253\u5F00\u62FC\u591A\u591A App \u4E00\u6B21\uFF0C\u81EA\u52A8\u6355\u83B7\u65B0\u7684 CK\uFF08\u83B7\u53D6CK \u5F00\u5173\u4FDD\u6301\u5F00\u542F\uFF09");
        }
        return;
      }
      st.lastKeepAliveAt = Date.now();
      pddSave(st);
      pddLog("\u4FDD\u6D3B\u6210\u529F\uFF0Ctoken \u5E74\u9F84=" + (st.tokenAt ? Math.round((Date.now() - st.tokenAt) / 36e5) + " \u5C0F\u65F6" : "\u672A\u77E5"));
    } catch (e) {
      pddLog("\u4FDD\u6D3B\u8BF7\u6C42\u5931\u8D25\uFF1A" + pddError(e));
    }
  });
}
const __pddMain = (function(ctx) {
  return __async(this, null, function* () {
    const safeCtx = ctx || {};
    PDD_CTX = safeCtx;
    const env = safeCtx.env || {};
    if (safeCtx.request && safeCtx.request.url) {
      if (String(env.PDD_CAPTURE) === "false") return {};
      try {
        pddCaptureRequest(safeCtx.request);
      } catch (e) {
        pddLog("hook \u5F02\u5E38\uFF1A" + pddError(e));
      }
      return {};
    }
    if (String(env.PDD_KEEPALIVE) === "true") {
      yield pddKeepAlive();
      return {};
    }
    if (String(env.PDD_SIGN) === "false" && String(env.PDD_LIGHT) === "false") return {};
    try {
      pddAuthFailed = false;
      if (String(env.PDD_SIGN) !== "false") yield pddSignCron();
      if (!pddAuthFailed && String(env.PDD_LIGHT) !== "false") {
        try {
          yield pddLightUpCron();
        } catch (e) {
          pddLog("\u6D88\u8D39\u5238\u70B9\u4EAE\u5F02\u5E38\uFF1A" + pddError(e));
          pddNotify("\u6D88\u8D39\u5238\u70B9\u4EAE\u5F02\u5E38", pddError(e));
        }
      }
    } catch (e) {
      pddLog("cron \u5F02\u5E38\uFF1A" + pddError(e));
      pddNotify("\u6253\u5361\u5F02\u5E38", pddError(e));
    }
    return {};
  });
})(function() {
  function parseArg() {
    var env = {};
    try {
      var a = typeof $argument !== "undefined" && $argument ? String($argument) : "";
      a.split("&").forEach(function(kv) {
        var i = kv.indexOf("=");
        if (i > 0) env[kv.slice(0, i).trim()] = decodeURIComponent(kv.slice(i + 1).trim());
      });
    } catch (e) {
    }
    return env;
  }
  function httpReq(method, url, opt) {
    opt = opt || {};
    return new Promise(function(resolve, reject) {
      var req = { url, headers: opt.headers || {}, timeout: Math.ceil((opt.timeout || 2e4) / 1e3) };
      if (opt.body !== void 0) req.body = opt.body;
      var fn = method === "POST" ? $httpClient.post : $httpClient.get;
      fn(req, function(err, resp, data) {
        if (err) {
          reject(new Error(String(err)));
          return;
        }
        var headers = resp && resp.headers || {};
        var lower = {};
        Object.keys(headers).forEach(function(k) {
          lower[k.toLowerCase()] = headers[k];
        });
        resolve({
          status: resp && resp.status,
          headers: lower,
          text: function() {
            return Promise.resolve(data || "");
          },
          json: function() {
            return Promise.resolve(JSON.parse(data || "null"));
          }
        });
      });
    });
  }
  var ctx = {
    env: parseArg(),
    storage: {
      get: function(k) {
        return $persistentStore.read(k);
      },
      set: function(k, v) {
        $persistentStore.write(v, k);
      }
    },
    notify: function(o) {
      $notification.post(o.title || "\u62FC\u591A\u591A\u6253\u5361", "", o.body || "");
    },
    http: {
      get: function(url, opt) {
        return httpReq("GET", url, opt);
      },
      post: function(url, opt) {
        return httpReq("POST", url, opt);
      }
    }
  };
  var isCapture = typeof $request !== "undefined" && $request && $request.url;
  if (isCapture) ctx.request = { url: $request.url, headers: $request.headers || {} };
  __pddMain(ctx).then(function() {
    $done({});
  }, function(e) {
    console.log("[\u62FC\u591A\u591A\u6253\u5361] Surge \u9002\u914D\u5C42\u5F02\u5E38\uFF1A" + (e && e.message || e));
    $done({});
  });
})();
