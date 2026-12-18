// 波点音乐去广告：精简主页、商城 Tab、评论区推广（QX script-response-body）
let body = $response.body;
try {
  const url = $request.url;
  let obj = JSON.parse(body);
  if (url.includes("/api/service/global/config/scene")) {
    if (obj.data) { obj.data.showShopEntry = false; obj.data.idolTabShow = true; }
  } else if (url.includes("/api/service/home/index")) {
    if (obj.data && Array.isArray(obj.data.moduleList)) {
      obj.data.moduleList = obj.data.moduleList.filter(m => ![8,5,1,9,6,4].includes(m && m.type));
    }
  } else if (url.includes("/api/service/resource/recommend")) {
    if (obj.data && Array.isArray(obj.data.resourceList)) obj.data.resourceList.forEach(i => { if (i) delete i.resource; });
  } else if (url.includes("/api/comments/v3/topInfo")) {
    if (obj.data) delete obj.data.putao;
  } else if (url.includes("/api/voice/room/v2/sidebar")) {
    obj.data = {};
  }
  body = JSON.stringify(obj);
} catch (e) {}
$done({ body });
