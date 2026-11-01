// PinDuoDuo_remove_ads_new.js - Surge http-response script, self-contained.
// Covers homepage hub + search + personal hub + oak + order detail + order + order list.
// Ported from the Egern-proven jq filters (the version that works in Egern).
// No external script dependency: the old Surge module delegated the homepage
// to an external kelee script; that dependency is removed here on purpose.
// Surge API: $request.url, $response.body, $done({body: ...}).
(function () {
  var url = $request.url || "";
  var body = $response.body || "";
  var obj;
  try { obj = JSON.parse(body); } catch (e) { $done({}); return; }
  if (obj == null || typeof obj !== "object") { $done({}); return; }
  function delPath(o, path) {
    var cur = o;
    for (var i = 0; i < path.length - 1; i++) {
      if (cur == null) return;
      cur = cur[path[i]];
    }
    if (cur != null) delete cur[path[path.length - 1]];
  }
  function keepMainTabs(arr) {
    if (!Array.isArray(arr)) return arr;
    return arr.filter(function (t) {
      return t && (t.link === "index.html" || t.link === "chat_list.html" || t.link === "personal.html");
    });
  }
  if (/\/api\/alexa\/homepage\/hub\?/.test(url)) {
    // 首页：去会场/不规则横幅、图标组、搜索热词；底栏只留首页/消息/个人中心；
    // 顶部入口只去图，不动入口本身，避免首页布局塌掉。
    var r = obj.result;
    if (r) {
      delPath(r, ["dy_module", "irregular_banner_dy"]);
      delete r.icon_set;
      delete r.search_bar_hot_query;
      if (Array.isArray(r.bottom_tabs)) r.bottom_tabs = keepMainTabs(r.bottom_tabs);
      if (Array.isArray(r.buffer_bottom_tabs)) r.buffer_bottom_tabs = keepMainTabs(r.buffer_bottom_tabs);
      if (Array.isArray(r.all_top_opts)) {
        r.all_top_opts.forEach(function (o) {
          delete o.selected_image; delete o.image; delete o.height; delete o.width;
        });
      }
    }
  } else if (/\/search\?/.test(url)) {
    // 搜索：去搜索页扩展推广字段。
    delete obj.expansion;
  } else if (/\/api\/philo\/personal\/hub\?/.test(url)) {
    // 个人中心：去月卡入口、个人中心样式、图标组、个人横幅。
    delPath(obj, ["monthly_card_entrance"]);
    delPath(obj, ["personal_center_style_v2_vo"]);
    delPath(obj, ["icon_set", "icons"]);
    delPath(obj, ["icon_set", "top_personal_icons"]);
    delPath(obj, ["personal_banner"]);
  } else if (/\/api\/oak\/integration\/render\?/.test(url)) {
    // 会场/综合渲染页：去底部区、底部 UI、直播悬浮信息。
    delPath(obj, ["bottom_section_list"]);
    delPath(obj, ["ui", "bottom_section"]);
    delPath(obj, ["ui", "live_section", "float_info"]);
  } else if (/\/api\/caterham\/v3\/query\/order_detail_group\?/.test(url)) {
    // 订单详情：去详情页商品推荐列表。
    delPath(obj, ["data", "goods_list"]);
  } else if (/\/order\//.test(url)) {
    // 订单相关：去营销横幅、物流上方推荐横幅。
    delPath(obj, ["marketing_banner_vo"]);
    delPath(obj, ["shipping", "banner_above_recommend"]);
  } else if (/\/api\/aristotle\/order_list_v4\?/.test(url)) {
    // 订单列表：只删每条订单按钮上的成长提示，不动订单本身和按钮。
    if (Array.isArray(obj.orders)) {
      obj.orders.forEach(function (o) {
        if (Array.isArray(o.order_buttons)) {
          o.order_buttons.forEach(function (b) { delete b.order_growth_tip; });
        }
      });
    }
  } else { $done({}); return; }
  $done({ body: JSON.stringify(obj) });
})();
