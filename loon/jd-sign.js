// 京东签到领京豆（Loon 定时任务）
// 接口 signBeanAct，无需 h5st 签名；Cookie 由 jd-sign-capture.js 获取
const KEY = "jd_sign_accounts_v1";
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1";

function uuid16() {
  const chars = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < 16; i++) s += chars[Math.floor(Math.random() * 16)];
  return s;
}

function post(url, headers, body) {
  return new Promise((resolve) => {
    $httpClient.post({ url: url, headers: headers, body: body, timeout: 15000 }, (err, resp, data) => {
      if (err) return resolve({ error: String(err) });
      try { resolve(JSON.parse(data)); }
      catch (e) { resolve({ error: "响应解析失败", raw: String(data).slice(0, 200) }); }
    });
  });
}

async function api(cookie, functionId, bodyObj) {
  const ts = Date.now();
  const qs = [
    "functionId=" + functionId,
    "appid=ld",
    "client=android",
    "clientVersion=11.0.0",
    "networkType=wifi",
    "osVersion=31",
    "uuid=" + uuid16(),
    "timestamp=" + ts
  ].join("&");
  const url = "https://api.m.jd.com/client.action?" + qs;
  const headers = {
    "User-Agent": UA,
    "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
    "Accept": "*/*",
    "Cookie": cookie,
    "Referer": "https://h5.m.jd.com/",
    "Origin": "https://h5.m.jd.com"
  };
  const body = "body=" + encodeURIComponent(JSON.stringify(bodyObj)) + "&build=167728";
  return post(url, headers, body);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function signOne(account) {
  const pin = account.pin || "未知账号";
  const body = { flag: "cp_sign", version: 2, channel: "签到领京豆" };
  const idx = await api(account.cookie, "signBeanIndex", body);
  console.log("【" + pin + "】signBeanIndex: " + JSON.stringify(idx).slice(0, 300));
  await sleep(800 + Math.random() * 1200);
  let act = await api(account.cookie, "signBeanAct", body);
  for (let i = 0; i < 3; i++) {
    const msg = act.errorMessage || act.message || "";
    const throttled = ["S109", "VH304", "TI120"].includes(String(act.errorCode || "")) || /人数较多|火爆|稍晚再来/.test(msg);
    if (!throttled) break;
    const wait = 20000 + Math.random() * 20000;
    console.log("【" + pin + "】被限流（" + (act.errorCode || msg) + "），" + Math.round(wait / 1000) + " 秒后重试");
    await sleep(wait);
    act = await api(account.cookie, "signBeanAct", body);
  }
  if (act.error) return "【" + pin + "】签到失败：" + act.error;
  const errMsg = act.errorMessage || act.message || "";
  if (act.success || act.code === "0" || act.code === 0) {
    if (act.errorCode && errMsg) return "【" + pin + "】" + errMsg + "（" + act.errorCode + "）";
    const d = act.data || {};
    const num = d.beanNum != null ? ("+" + d.beanNum + " 京豆") : (d.message || "已签到");
    return "【" + pin + "】签到成功：" + num;
  }
  if (/已签到|已经签到/.test(errMsg)) return "【" + pin + "】今天已签到";
  if (/未登录|登录|cookie/i.test(errMsg) || act.code === "3" || act.code === 3) {
    return "【" + pin + "】Cookie 可能已失效，请打开京东 App 重新获取";
  }
  return "【" + pin + "】签到失败：" + (errMsg || JSON.stringify(act).slice(0, 150));
}

(async () => {
  let accounts = [];
  try { accounts = JSON.parse($persistentStore.read(KEY) || "[]"); } catch (e) { accounts = []; }
  if (!Array.isArray(accounts) || accounts.length === 0) {
    $notification.post("京东签到", "还没有账号", "请先打开京东 App 任意页面获取 Cookie");
    return $done();
  }
  const results = [];
  for (const account of accounts) {
    try { results.push(await signOne(account)); }
    catch (e) { results.push("【" + (account.pin || "?") + "】异常：" + e); }
    await sleep(1500 + Math.random() * 1500);
  }
  $notification.post("京东签到", "", results.join("\n"));
  console.log(results.join("\n"));
  $done();
})();
