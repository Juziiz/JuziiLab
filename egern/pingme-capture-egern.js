// PingMe 抓取凭据（Egern 原生 ctx 写法，沿用之前 mickeu 版的触发方式；存 zhiaon 多账号格式 pingme_accounts_v1，供定时签到脚本读取）
const storeKey = 'pingme_accounts_v1';

function parseRawQuery(url) {
    const query = (url.split('?')[1] || '').split('#')[0];
    const rawMap = {};
    query.split('&').forEach(pair => {
        if (!pair) return;
        const idx = pair.indexOf('=');
        if (idx < 0) return;
        rawMap[pair.slice(0, idx)] = pair.slice(idx + 1);
    });
    return rawMap;
}

function normalizeHeaderNameMap(headers) {
    const out = {};
    Object.keys(headers || {}).forEach(k => { out[k] = headers[k]; });
    return out;
}

function loadStore(storage) {
    const raw = storage.get(storeKey);
    if (!raw) return { version: 1, accounts: {}, order: [] };
    try {
        const obj = JSON.parse(raw);
        if (!obj.accounts) obj.accounts = {};
        if (!Array.isArray(obj.order)) obj.order = Object.keys(obj.accounts);
        return obj;
    } catch (e) {
        return { version: 1, accounts: {}, order: [] };
    }
}

function saveStore(storage, store) {
    storage.set(storeKey, JSON.stringify(store));
}

function isDebounced(storage, identifier, intervalMs) {
    const now = Date.now();
    const lastKey = 'pingme_cookie_notify_' + identifier;
    let lastTime = 0;
    try {
        const val = storage.get(lastKey);
        if (val) lastTime = parseInt(val, 10);
    } catch (e) {}
    if (now - lastTime < intervalMs) return true;
    storage.set(lastKey, String(now));
    return false;
}

export default async function(ctx) {
    const cap = ctx.env && ctx.env.PINGME_CAPTURE;
    if (cap === 'false') {
        console.log('[PingMe抓取] 已关闭，跳过');
        return;
    }

    const url = (ctx.request && ctx.request.url) || '';
    const headers = (ctx.request && ctx.request.headers) || {};
    if (!url) return;
    if (url.indexOf('/app/queryBalanceAndBonus') === -1 && url.indexOf('/app/checkIn') === -1) return;

    const paramsRaw = parseRawQuery(url);
    const headersMap = normalizeHeaderNameMap(headers);

    let baseUA = '';
    Object.keys(headersMap).forEach(k => {
        if (k.toLowerCase() === 'user-agent') baseUA = headersMap[k];
    });

    let rawEmail = paramsRaw['email'] || '';
    let email = '';
    try {
        email = rawEmail ? decodeURIComponent(rawEmail).trim().toLowerCase() : '';
    } catch (e) {
        email = rawEmail.toLowerCase();
    }

    if (!email || email.indexOf('@') === -1) {
        console.log('[PingMe抓取] 请求里没有邮箱参数，跳过');
        return;
    }

    const storage = ctx.storage;
    const store = loadStore(storage);
    const now = Date.now();
    const existed = !!store.accounts[email];

    if (existed) {
        const oldAcc = store.accounts[email];
        store.accounts[email] = {
            id: email,
            alias: email,
            uaSeed: oldAcc.uaSeed !== undefined ? oldAcc.uaSeed : store.order.indexOf(email),
            baseUA: baseUA || oldAcc.baseUA,
            capture: { url: url, paramsRaw: paramsRaw, headers: headersMap },
            createdAt: oldAcc.createdAt || now,
            updatedAt: now
        };
        if (store.order.indexOf(email) === -1) store.order.push(email);
        saveStore(storage, store);

        const accIndex = store.order.indexOf(email) + 1;
        const total = store.order.length;
        console.log('[PingMe抓取] 账号已存在: ' + email + ' (序号: ' + accIndex + '/' + total + ')');
        if (!isDebounced(storage, email, 5000)) {
            ctx.notify({ title: 'PingMe Cookie获取 账号已存在', body: '邮箱: ' + email + '，Token 凭证已更新' });
        }
    } else {
        store.order.push(email);
        store.accounts[email] = {
            id: email,
            alias: email,
            uaSeed: store.order.length - 1,
            baseUA: baseUA,
            capture: { url: url, paramsRaw: paramsRaw, headers: headersMap },
            createdAt: now,
            updatedAt: now
        };
        saveStore(storage, store);

        const total = store.order.length;
        console.log('[PingMe抓取] 新增账号: ' + email + ' (共 ' + total + ' 个)');
        ctx.notify({ title: 'PingMe Cookie获取 发现新账号', body: '账号已录入，库中共有 ' + total + ' 个有效账号' });
    }
}
