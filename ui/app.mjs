import { DEFAULT_RULE, normalizeOptions, validateOptions } from "./config.js";
import { icons } from "./icons.mjs";

const disclosure = `<span class="disclosure-icon" aria-hidden="true">${icons.chevron}</span>`;

const layout = `
  <header class="page-header full-only">
    <div class="eyebrow">Magpie <span aria-hidden="true">/</span> 网关设置</div>
    <div class="heading-row"><div><h1>自动压缩</h1><p class="subtitle">整理长对话，继续眼前的工作。</p></div><span class="gateway-badge">远端网关可用</span></div>
  </header>
  <fieldset id="settings-controls" disabled>
    <legend class="sr-only">自动压缩设置</legend>
    <section class="card master-card full-only" aria-label="总开关">
      <div class="master-label"><span class="brand-mark">${icons.compact}</span><div><h2>启用自动压缩</h2><p id="master-state">按供应商规则整理上下文</p></div></div>
      <label class="switch"><input id="enabled" type="checkbox" role="switch"><span class="switch-track" aria-hidden="true"></span><span class="sr-only">启用自动压缩</span></label>
    </section>
    <p class="section-footnote full-only">在实际转发上游请求的网关配置一次，即可用于经过它的客户端。</p>
    <div class="section-heading full-only"><div><h2>供应商 <span id="rule-count" class="count">0</span></h2><p>为每个供应商选择适合的整理方式。</p></div><button id="show-add" class="secondary" type="button" aria-expanded="false" aria-controls="add-panel"><span class="button-icon" aria-hidden="true">${icons.plus}</span> 添加供应商</button></div>
    <section id="add-panel" class="card add-panel" hidden aria-label="添加供应商规则">
      <div class="add-heading"><h3>添加供应商或路由</h3><p>选择已有供应商，或填写路由 ID 来提前保护整个路由。</p></div>
      <div class="two-columns"><div class="field"><label for="provider-picker">已有供应商</label><select id="provider-picker"><option value="">选择供应商…</option></select></div>
      <div class="field"><label for="manual-provider">供应商或路由 ID（可选）</label><input id="manual-provider" placeholder="my-relay 或 group/my-route" spellcheck="false" autocomplete="off" aria-describedby="manual-hint"><span id="manual-hint" class="helper">路由填写 group/路由ID，使用原生压缩。填写后优先使用此 ID。</span></div></div>
      <p id="provider-read-status" class="helper"></p><p id="add-error" class="field-error" role="alert"></p>
      <div class="add-actions"><button id="cancel-add" type="button" class="secondary">取消</button><button id="add-rule" type="button">添加规则</button></div>
    </section>
    <div id="rules" class="rules"></div>
    <div id="empty" class="card empty" hidden><span class="empty-mark">${icons.archive}</span><h3>为长对话留出空间</h3><p>添加一个供应商，设定触发轮数。<br>100 轮限制可先从 90 轮开始。</p><button id="empty-add" type="button">添加第一条规则</button></div>
    <aside class="notice"><span class="info-icon" aria-hidden="true">${icons.info}</span><p>你的工作区仍由原客户端管理。整理上下文不保证重置供应商在服务端累计的会话次数。</p></aside>
    <div class="section-heading help-heading full-only"><h2>使用说明</h2><span class="helper">需要时再展开</span></div>
    <div class="help-group full-only">
    <details class="help-item"><summary><span>连接 Codex 与 Claude Code</span><span class="summary-hint">原生压缩</span>${disclosure}</summary><div class="details-content prose"><p>在实际网关安装插件即可，客户端可以在另一台机器上。选择原生压缩、填写触发轮数，并保持客户端自动压缩开启；无需额外摘要接口。</p><p><strong>Codex：</strong>使用标准 Responses 网关。原生账号登录的直通路径不经过本插件的供应商中间件。</p><p><strong>Claude Code：</strong>使用 Anthropic Messages 网关。自定义模型需要客户端正确识别其上下文窗口，且能够完成自己的摘要请求。</p><p>压缩触发所需的兼容设置由插件内部处理。摘要默认沿用客户端模型，也可使用 Magpie 已有的压缩路由。客户端用量显示可能因触发信号而被放大，不代表实际消耗。</p></div></details>
    <details class="help-item"><summary><span>了解轮数与上下文保留</span><span class="summary-hint">工作方式</span>${disclosure}</summary><div class="details-content prose"><p><strong>轮数：</strong>按请求携带的模型回复历史计算。原生模式对 Responses 的每条模型消息和工具调用保守计数，并行调用分别计入；历史合并仍按连续输出选择安全切点。失败请求本身不多算，供应商的私有计数不可见。</p><p><strong>自动路由：</strong>仅配置受限供应商时，要等它成功回答才能触发压缩。添加 group/路由ID 的原生规则，可在主供应商成功回复时提前触发，覆盖这个路由的所有候选供应商；其他路由不受影响。建议在 Magpie 路由中把压缩请求交给能承接完整历史的模型。</p><p><strong>历史合并：</strong>把旧文本和工具记录合成一份历史，近期消息保持原格式。不额外调用模型，但旧消息的角色和结构会改变，也不保证减少 token。90 轮保留 6 轮时，每新增约 84 轮再整理。</p><p><strong>原生压缩：</strong>在本次成功回复达到指定轮数时，触发 Codex 或 Claude Code 自己的摘要流程。摘要会损失细节，压缩后按缩短的历史重新计数；请求已经被拒绝时无法靠成功回复信号恢复。</p><p><strong>会话标识：</strong>合并模式可轮换请求体中的已知会话字段，无法修改客户端 HTTP 会话头或通用地新建厂商私有会话。</p><p><strong>安全跳过：</strong>客户端的摘要请求不会再次触发。合并跳过无法切分的工具链、引用或加密历史。原生模式不改历史，未识别客户端会透传。</p><p>合并支持 Chat Completions、Anthropic Messages、Responses 和 Gemini；原生压缩支持 Codex / Responses、Claude Code / Anthropic Messages，包含保留原始调用方信息的多级 Magpie 转发。</p></div></details>
    </div>
  </fieldset>
  <div id="error-summary" class="error-summary" role="alert" tabindex="-1" hidden></div>
  <footer class="save-bar" data-state="loading"><div class="save-message"><span class="status-dot" aria-hidden="true"></span><div><p id="status" role="status" aria-live="polite">正在读取配置…</p><p id="save-hint" class="helper">保存后从下一次请求起生效。</p></div></div><div class="save-actions"><button id="undo-remove" type="button" class="secondary" hidden>撤销移除</button><button id="save" type="button" disabled>保存设置</button></div></footer>`;

function node(document, tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export async function createSettingsPage(document, bridge) {
  const root = document.getElementById("app");
  root.innerHTML = layout;
  const $ = id => document.getElementById(id);
  const panel = document.body.dataset.variant === "panel";
  const fields = new Map();
  const touched = new Set();
  const globalTouched = new Set();
  let draft;
  let providers = [];
  let scopedId = "";
  let saving = false;
  let loaded = false;
  let serial = 0;
  let removed;
  let addTrigger;
  const canEdit = () => loaded && !panel && !saving;
  const status = (text, error = false, state = "ready") => {
    $("status").textContent = text;
    $("status").classList.toggle("error-text", error);
    document.querySelector(".save-bar").dataset.state = error ? "error" : state;
  };
  function renderGlobals() {
    $("enabled").checked = draft.enabled;
    const active = draft.rules.filter(rule => rule.enabled).length;
    $("master-state").textContent = draft.enabled ? `已启用 · ${active} 个供应商规则已开启` : "已关闭 · 所有规则暂停生效";
    for (const card of $("rules").children) {
      const rule = draft.rules.find(candidate => candidate.providerId === card.dataset.providerId);
      if (rule) updateRuleHint(card, rule);
    }
  }
  function dirty() {
    if (!canEdit()) return;
    status("有未保存的更改", false, "dirty");
    $("save").disabled = false;
  }
  function register(element, path, container = element.parentNode) {
    fields.set(path, element);
    const error = node(document, "span", "field-error");
    error.id = element.id + "-error";
    error.hidden = true;
    container.append(error);
    const description = element.getAttribute("aria-describedby");
    element.setAttribute("aria-describedby", [description, error.id].filter(Boolean).join(" "));
    return element;
  }
  function clearErrors() {
    $("error-summary").hidden = true;
    $("error-summary").replaceChildren();
    for (const element of fields.values()) {
      element.removeAttribute("aria-invalid");
      const error = $(element.id + "-error");
      if (error) error.hidden = true;
    }
  }
  function showErrors(errors) {
    clearErrors();
    const heading = node(document, "strong", "", "请先检查以下设置：");
    const list = node(document, "ul");
    for (const error of errors) {
      const item = node(document, "li");
      const field = fields.get(error.path);
      if (field) {
        const details = field.closest("details");
        if (details) details.open = true;
        field.setAttribute("aria-invalid", "true");
        const detail = $(field.id + "-error");
        detail.textContent = error.message;
        detail.hidden = false;
        const link = node(document, "a", "", error.message);
        link.href = "#" + field.id;
        link.addEventListener("click", event => { event.preventDefault(); field.focus(); });
        item.append(link);
      } else item.textContent = error.message;
      list.append(item);
    }
    $("error-summary").append(heading, list);
    $("error-summary").hidden = false;
    $("error-summary").focus();
    status("配置尚未保存，请检查标出的设置。", true);
  }
  function manageRuleSettings(rule) {
    // Existing valid compatibility settings survive edits. Only repair an
    // unused setting when selecting its mode, or clamp retention when the
    // user lowers the threshold below it; hidden fields cannot block saving.
    if (rule.mode === "native") {
      if (!Number.isInteger(rule.nativeSignalTokens) || rule.nativeSignalTokens < 1000 || rule.nativeSignalTokens > 1000000000) {
        rule.nativeSignalTokens = DEFAULT_RULE.nativeSignalTokens;
      }
    } else if (rule.mode === "archive") {
      if (typeof rule.resetSession !== "boolean") rule.resetSession = DEFAULT_RULE.resetSession;
      if (Number.isInteger(rule.threshold) && rule.threshold >= 2 && rule.threshold <= 10000) {
        rule.keepRecent = Math.min(Number.isInteger(rule.keepRecent) && rule.keepRecent >= 1 ? rule.keepRecent : DEFAULT_RULE.keepRecent,
          rule.threshold - 1);
      }
    }
  }
  function addField(card, rule, index, field, label, type) {
    const group = node(document, "div", "field");
    const id = `rule-${++serial}-${field}`;
    const caption = node(document, "label", "", label);
    caption.htmlFor = id;
    const input = node(document, "input");
    input.id = id;
    input.dataset.field = field;
    input.type = type;
    if (type === "number") {
      input.min = "2";
      input.max = "10000";
      input.step = "1";
    }
    if (type === "checkbox") input.checked = rule[field]; else input.value = rule[field];
    const control = node(document, "span", type === "checkbox" ? "switch" : "number-control");
    control.append(input);
    if (type === "checkbox") {
      input.setAttribute("role", "switch");
      const track = node(document, "span", "switch-track");
      track.setAttribute("aria-hidden", "true");
      control.append(track);
    } else {
      const unit = node(document, "span", "input-unit", "轮");
      unit.setAttribute("aria-hidden", "true");
      control.append(unit);
    }
    group.append(caption, control);
    register(input, `rules.${index}.${field}`, group);
    input.addEventListener(type === "number" ? "input" : "change", () => {
      if (!canEdit()) return;
      rule[field] = type === "checkbox" ? input.checked : type === "number" ? Number(input.value) : input.value;
      manageRuleSettings(rule);
      touched.add(rule.providerId);
      updateRuleHint(card, rule);
      renderGlobals();
      dirty();
    });
    return group;
  }
  function modePicker(card, rule, index) {
    const group = node(document, "fieldset", "strategy-picker");
    group.append(node(document, "legend", "field-caption", "整理方式"));
    const choices = node(document, "div", "strategy-grid");
    const name = `rule-${++serial}-mode`;
    for (const choice of [{ value: "archive", title: "历史合并", detail: "保留旧文本，无额外模型调用", icon: icons.archive },
      { value: "native", title: "原生压缩", detail: "交给 Codex / Claude Code 摘要", icon: icons.native }]) {
      const label = node(document, "label", "strategy-option");
      const input = node(document, "input");
      input.type = "radio";
      input.name = name;
      input.value = choice.value;
      input.dataset.field = "mode";
      input.id = `${name}-${choice.value}`;
      input.checked = rule.mode === choice.value;
      input.disabled = rule.providerId.startsWith("group/") && choice.value === "archive";
      const content = node(document, "span", "strategy-content");
      const mark = node(document, "span", "strategy-icon");
      mark.innerHTML = choice.icon;
      const description = node(document, "span", "strategy-copy");
      const detail = node(document, "span", "strategy-detail", choice.detail);
      detail.id = `${input.id}-hint`;
      const title = node(document, "span", "strategy-title", choice.title);
      title.id = `${input.id}-title`;
      input.setAttribute("aria-labelledby", title.id);
      input.setAttribute("aria-describedby", detail.id);
      description.append(title, detail);
      const check = node(document, "span", "strategy-check");
      check.innerHTML = icons.check;
      check.setAttribute("aria-hidden", "true");
      content.append(mark, description, check);
      label.append(input, content);
      choices.append(label);
      input.addEventListener("change", () => {
        if (!canEdit() || !input.checked) return;
        rule.mode = input.value;
        manageRuleSettings(rule);
        touched.add(rule.providerId);
        clearErrors();
        updateRuleHint(card, rule);
        dirty();
      });
    }
    group.append(choices);
    register(choices.querySelector("input"), `rules.${index}.mode`, group);
    return group;
  }
  function updateRuleHint(card, rule) {
    const retained = Math.max(0, rule.keepRecent);
    const native = rule.mode === "native";
    card.dataset.mode = rule.mode;
    card.dataset.paused = String(!draft.enabled || !rule.enabled);
    card.querySelector(".rule-state").textContent = !draft.enabled ? "总开关已关闭" : rule.enabled ? "已启用" : "已暂停";
    card.querySelector(".rule-hint").textContent = native
      ? rule.providerId.startsWith("group/")
        ? `整个路由的可见历史达到 ${rule.threshold} 轮时，在任一供应商成功回复后触发 Codex / Claude Code 压缩。`
        : `可见历史达到 ${rule.threshold} 轮时，在此供应商成功回复后触发 Codex / Claude Code 压缩。自动路由建议另加 group/路由ID 规则。`
      : `历史达到 ${rule.threshold} 轮时合并旧记录，最近 ${retained} 轮保持原格式。`;
  }
  function renderRules() {
    for (const path of fields.keys()) if (path.startsWith("rules.")) fields.delete(path);
    $("rules").replaceChildren();
    const visible = draft.rules.filter(rule => !panel || rule.providerId === scopedId);
    $("empty").hidden = visible.length > 0;
    $("rule-count").textContent = String(draft.rules.length);
    for (const rule of visible) {
      const index = draft.rules.indexOf(rule);
      const provider = providers.find(value => value.id === rule.providerId);
      const card = node(document, "article", "card rule-card");
      card.dataset.providerId = rule.providerId;
      const header = node(document, "div", "rule-header");
      const title = node(document, "div", "provider-title");
      const mark = node(document, "span", "provider-mark", (provider?.name || rule.providerId).slice(0, 1).toUpperCase());
      mark.setAttribute("aria-hidden", "true");
      const labels = node(document, "div");
      const providerName = provider?.name || rule.providerId;
      const heading = node(document, "h3", "", providerName);
      heading.title = providerName;
      heading.id = `supplier-${++serial}`;
      card.setAttribute("aria-labelledby", heading.id);
      const identity = node(document, "div", "provider-identity");
      const providerId = node(document, "code", "provider-id", rule.providerId);
      providerId.title = rule.providerId;
      identity.append(providerId, node(document, "span", "rule-state"));
      labels.append(heading, identity);
      title.append(mark, labels);
      const actions = node(document, "div", "rule-actions");
      const toggle = addField(card, rule, index, "enabled", "启用此规则", "checkbox");
      toggle.classList.add("inline-check", "toggle-only");
      toggle.querySelector("input").setAttribute("aria-label", `启用 ${providerName} 的压缩规则`);
      const remove = node(document, "button", "text-button", "移除");
      remove.type = "button";
      remove.dataset.action = "remove";
      remove.hidden = panel;
      remove.setAttribute("aria-label", `移除 ${provider?.name || rule.providerId} 的压缩规则`);
      remove.addEventListener("click", () => {
        if (!canEdit()) return;
        removed = { rule: structuredClone(rule), index: draft.rules.indexOf(rule), wasTouched: touched.has(rule.providerId) };
        touched.add(rule.providerId);
        draft.rules = draft.rules.filter(candidate => candidate !== rule);
        clearErrors(); renderRules(); renderGlobals(); dirty();
        $("undo-remove").hidden = false;
        status(`已移除 ${providerName} · 保存后生效`, false, "dirty");
        $("undo-remove").focus();
      });
      actions.append(toggle, remove);
      header.append(title, actions);
      const settings = node(document, "div", "rule-settings");
      const row = node(document, "div", "settings-rows");
      row.append(addField(card, rule, index, "threshold", "触发轮数", "number"));
      settings.append(modePicker(card, rule, index), row, node(document, "p", "rule-hint"));
      card.append(header, settings);
      if (panel) settings.append(node(document, "p", "helper", "在侧边栏「自动压缩」页面编辑此规则。"));
      updateRuleHint(card, rule);
      $("rules").append(card);
    }
  }
  function showAdd() {
    if (!canEdit()) return;
    addTrigger = document.activeElement;
    $("add-panel").hidden = false;
    $("show-add").setAttribute("aria-expanded", "true");
    $("provider-picker").focus();
  }
  $("show-add").addEventListener("click", showAdd);
  $("empty-add").addEventListener("click", showAdd);
  function cancelAdd() {
    if (!canEdit()) return;
    $("add-panel").hidden = true;
    $("show-add").setAttribute("aria-expanded", "false");
    (addTrigger?.id === "empty-add" && !$("empty").hidden ? addTrigger : $("show-add")).focus();
  }
  $("cancel-add").addEventListener("click", cancelAdd);
  $("add-panel").addEventListener("keydown", event => {
    if (event.key === "Escape") { event.preventDefault(); cancelAdd(); }
  });
  $("undo-remove").addEventListener("click", () => {
    if (!canEdit() || !removed) return;
    const existing = draft.rules.findIndex(rule => rule.providerId === removed.rule.providerId);
    // Re-adding that supplier establishes a new draft; do not replace it.
    if (existing >= 0) {
      status("此供应商已有新规则，保留当前草稿。", true);
      return;
    }
    draft.rules.splice(Math.min(removed.index, draft.rules.length), 0, removed.rule);
    const id = removed.rule.providerId;
    if (!removed.wasTouched) touched.delete(id);
    removed = undefined;
    $("undo-remove").hidden = true;
    clearErrors(); renderRules(); renderGlobals(); dirty();
    [...$("rules").children].find(card => card.dataset.providerId === id)?.querySelector("input")?.focus();
  });
  $("add-rule").addEventListener("click", () => {
    if (!canEdit()) return;
    const id = ($("manual-provider").value.trim() || $("provider-picker").value).trim();
    const candidate = { ...DEFAULT_RULE, providerId: id, mode: id.startsWith("group/") ? "native" : DEFAULT_RULE.mode };
    const errors = validateOptions({ ...draft, rules: [...draft.rules, candidate] });
    if (errors.length) { $("add-error").textContent = errors[0].message; return; }
    $("add-error").textContent = "";
    draft.rules.push(candidate);
    touched.add(id);
    if (removed?.rule.providerId === id) { removed = undefined; $("undo-remove").hidden = true; }
    $("add-panel").hidden = true;
    $("show-add").setAttribute("aria-expanded", "false");
    $("manual-provider").value = "";
    renderRules(); renderGlobals(); dirty();
    $("rules").lastElementChild?.querySelector("input")?.focus();
  });

  $("save").addEventListener("click", async () => {
    if (!canEdit()) return;
    clearErrors();
    const errors = validateOptions(draft);
    if (errors.length) { showErrors(errors); return; }
    saving = true;
    $("save").disabled = true;
    $("settings-controls").disabled = true;
    $("save").textContent = "正在保存…";
    $("undo-remove").disabled = true;
    status("正在保存配置…", false, "saving");
    try {
      const rawLatest = await bridge.options.get();
      const latestErrors = validateOptions(rawLatest);
      if (latestErrors.length) {
        showErrors(latestErrors);
        status("当前已存配置有误，草稿未写入。请先在「插件 → 选项」修正 JSON。", true);
        $("save").disabled = false;
        return;
      }
      const latest = normalizeOptions(rawLatest);
      let merged = { ...latest };
      for (const key of globalTouched) merged[key] = draft[key];
      merged.rules = latest.rules.filter(rule => !touched.has(rule.providerId));
      merged.rules.push(...draft.rules.filter(rule => touched.has(rule.providerId)));
      const order = new Map(draft.rules.map((rule, index) => [rule.providerId, index]));
      merged.rules.sort((a, b) => (order.get(a.providerId) ?? Infinity) - (order.get(b.providerId) ?? Infinity));
      const mergedErrors = validateOptions(merged);
      if (mergedErrors.length) { showErrors(mergedErrors); $("save").disabled = false; return; }
      const saved = await bridge.options.set(merged);
      const savedErrors = validateOptions(saved);
      if (savedErrors.length) throw new Error("主程序返回了无效配置，请重新打开页面检查。");
      draft = normalizeOptions(saved);
      touched.clear(); globalTouched.clear();
      removed = undefined;
      $("undo-remove").hidden = true;
      renderRules(); renderGlobals();
      status("已保存 · 从下一次请求起生效", false, "saved");
      $("save").disabled = true;
    } catch (error) {
      status(`保存失败，草稿已保留。${error.message || "请稍后重试。"}`, true);
      $("save").disabled = false;
    } finally {
      saving = false;
      $("settings-controls").disabled = false;
      $("save").textContent = "保存设置";
      $("undo-remove").disabled = false;
    }
  });

  try {
    await bridge.ready;
    scopedId = bridge.context?.provider?.id ?? "";
    if (panel && !scopedId) throw new Error("没有收到当前供应商信息，请重新打开供应商编辑页。");
    const raw = await bridge.options.get();
    const errors = validateOptions(raw);
    if (errors.length) {
      showErrors(errors);
      status("现有配置有误，未启用编辑。请先在「插件 → 选项」修正 JSON，再重新打开页面。", true);
      return;
    }
    draft = normalizeOptions(raw);
  } catch (error) {
    status(`读取配置失败。${error.message || "请重新打开页面。"}`, true);
    return;
  }
  try {
    const list = await bridge.read("providers:list");
    providers = Array.isArray(list) ? list.filter(value => typeof value?.id === "string") : [];
    $("provider-read-status").textContent = "按供应商 ID 精确匹配，显示名称修改后仍生效。";
  } catch {
    $("provider-read-status").textContent = "暂时无法读取供应商列表，可手动填写供应商 ID。";
  }
  if (panel && !providers.some(provider => provider.id === scopedId)) providers.push(bridge.context.provider);
  for (const provider of providers) {
    const option = node(document, "option", "", `${provider.name || provider.id} · ${provider.id}`);
    option.value = provider.id;
    $("provider-picker").append(option);
  }
  if (panel) {
    $("save").hidden = true;
    $("empty-add").hidden = true;
    $("empty").querySelector("h3").textContent = "此供应商尚未配置规则";
    $("empty").querySelector("p").textContent = "请在侧边栏「自动压缩」页面添加供应商规则。";
    $("save-hint").textContent = "只读概览。请在侧边栏「自动压缩」页面统一编辑；编辑后重新打开本面板查看。";
    if (!draft.enabled) $("save-hint").textContent += " 当前总开关已关闭。";
  }
  $("enabled").addEventListener("change", () => {
    if (!canEdit()) return;
    draft.enabled = $("enabled").checked; globalTouched.add("enabled"); renderGlobals(); dirty();
  });
  renderRules(); renderGlobals();
  loaded = true;
  $("settings-controls").disabled = panel;
  $("save").disabled = panel;
  status(panel ? "此供应商的配置概览" : draft.rules.length ? "配置已加载" : "尚未配置供应商规则");
}
