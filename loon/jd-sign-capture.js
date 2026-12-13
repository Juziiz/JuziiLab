// 京东签到 - Cookie 获取（Loon）
// 打开京东 App 任意页面触发 api.m.jd.com 请求时，自动保存 pt_key / pt_pin
const KEY = "jd_sign_accounts_v1";

function done() { $done({}); }

try {
  const headers = $request.headers || {};
  const cookie = headers.Cookie || headers.cookie || "";
  const ptKey = (cookie.match(/pt_key=([^;]+)/) || [])[1];
  const ptPinRaw = (cookie.match(/pt_pin=([^;]+)/) || [])[1];
  if (!ptKey || !ptPinRaw) { done(); }
  else {
    let pin = ptPinRaw;
    try { pin = decodeURIComponent(ptPinRaw); } catch (e) {}
    let accounts = [];
    try { accounts = JSON.parse($persistentStore.read(KEY) || "[]"); } catch (e) { accounts = []; }
    if (!Array.isArray(accounts)) accounts = [];
    const item = { pin: pin, cookie: "pt_key=" + ptKey + ";pt_pin=" + ptPinRaw + ";", updatedAt: Date.now() };
    const idx = accounts.findIndex(a => a && a.pin === pin);
    const isNew = idx < 0;
    if (isNew) accounts.push(item); else accounts[idx] = item;
    $persistentStore.write(JSON.stringify(accounts), KEY);
    if (isNew) {
      $notification.post("京东签到", "Cookie 获取成功", "账号 " + pin + " 已保存，共 " + accounts.length + " 个账号");
    }
    done();
  }
} catch (e) {
  console.log("jd-sign-capture error: " + e);
  done();
}
