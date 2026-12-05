window.__ModuleLoader__.load({
  id: 'dsh-provider-concurrency',
  factory(require) {
    const { createElement: h, Fragment, useEffect, useRef, useState } = require('react');
    const panel = 'provider-concurrency';
    const title = '模型请求并发';
    const modes = { inherit: '跟随默认', custom: '自定义', off: '关闭' };
    const fields = {
      limit: ['并发上限', '路'],
      initial: ['初始并发', '路'],
      successEvery: ['每次提额所需连续成功数', '次'],
      cooldownSeconds: ['默认冷却时间', '秒'],
      transportWindowSeconds: ['传输异常观察窗口', '秒'],
    };
    const advancedFields = Object.keys(fields).slice(1);

    const css = `
      .dsh-pc {
        --pc-page: #f1f2f6;
        --pc-panel: #fbfcfe;
        --pc-sidebar: #e8ebf2;
        --pc-card: #fff;
        --pc-field: #f5f6f9;
        --pc-track: #ebedf3;
        --pc-segment: #fff;
        --pc-line: #d8dee8;
        --pc-divider: #e3e7ee;
        --pc-ink: #1d2430;
        --pc-muted: #5b6678;
        --pc-icon: #526278;
        --pc-icon-bg: #dce2ed;
        --pc-selection: #dae7fc;
        --pc-selection-ink: #143a77;
        --pc-accent: #0b58cc;
        --pc-action: #0b58cc;
        --pc-action-ink: #fff;
        --pc-good: #137344;
        --pc-good-bg: #e8f5ec;
        --pc-neutral: #606d80;
        --pc-neutral-bg: #e9edf3;
        --pc-warn: #805212;
        --pc-warn-bg: #fff1d8;
        --pc-error: #a23237;
        width: 100%;
        height: 100%;
        min-width: 0;
        container-type: inline-size;
        overflow: auto;
        background: var(--pc-page);
        color: var(--pc-ink);
        font: 13px/1.45 system-ui, "Noto Sans CJK SC", "Microsoft YaHei UI", sans-serif;
      }
      body[data-ds-dark-theme] .dsh-pc {
        color-scheme: dark;
        --pc-page: #171a21;
        --pc-panel: #20242d;
        --pc-sidebar: #292e39;
        --pc-card: #282d37;
        --pc-field: #20252e;
        --pc-track: #1e222b;
        --pc-segment: #3c4658;
        --pc-line: #414a5a;
        --pc-divider: #3a414f;
        --pc-ink: #edf0f7;
        --pc-muted: #bac3d3;
        --pc-icon: #bac7dc;
        --pc-icon-bg: #3a4354;
        --pc-selection: #344969;
        --pc-selection-ink: #e3eeff;
        --pc-accent: #8ab8ff;
        --pc-action: #4285ea;
        --pc-action-ink: #121b2a;
        --pc-good: #8deab1;
        --pc-good-bg: #263f35;
        --pc-neutral: #a4adbf;
        --pc-neutral-bg: #343c4a;
        --pc-warn: #ffd180;
        --pc-warn-bg: #463823;
        --pc-error: #ffa0a5;
      }
      .dsh-pc, .dsh-pc * { box-sizing: border-box; }
      .dsh-pc .pc-layout {
        display: grid;
        grid-template-columns: clamp(170px, 24%, 224px) minmax(0, 1fr);
        gap: 12px;
        height: 100%;
        min-height: 0;
        padding: 12px;
      }
      .dsh-pc .pc-sidebar, .dsh-pc .pc-main {
        min-width: 0;
        min-height: 0;
        overflow: auto;
        border: 1px solid var(--pc-line);
        border-radius: 19px;
      }
      .dsh-pc .pc-sidebar { padding: 19px 9px; background: var(--pc-sidebar); }
      .dsh-pc .pc-header, .dsh-pc .pc-nav-default {
        display: flex;
        align-items: center;
        gap: 9px;
      }
      .dsh-pc .pc-header { margin: 0 5px 24px; font-size: 16px; font-weight: 700; }
      .dsh-pc .pc-header-icon {
        display: grid;
        width: 27px;
        height: 27px;
        flex: none;
        place-items: center;
        border-radius: 8px;
        background: var(--pc-icon-bg);
        color: var(--pc-icon);
      }
      .dsh-pc .pc-sliders { display: grid; gap: 3px; width: 13px; color: var(--pc-icon); }
      .dsh-pc .pc-sliders > span { position: relative; height: 1.5px; background: currentColor; border-radius: 2px; }
      .dsh-pc .pc-sliders > span::after {
        content: "";
        position: absolute;
        top: -1.5px;
        left: 3px;
        width: 1.5px;
        height: 4.5px;
        border-radius: 2px;
        background: currentColor;
      }
      .dsh-pc .pc-sliders > span:nth-child(2)::after { left: 8px; }
      .dsh-pc .pc-nav-title {
        margin: 13px 8px 5px;
        padding-top: 12px;
        border-top: 1px solid var(--pc-line);
        color: var(--pc-muted);
        font-size: 11px;
        font-weight: 600;
      }
      .dsh-pc .pc-nav-tabs { display: grid; gap: 8px; }
      .dsh-pc button, .dsh-pc input { font: inherit; color: inherit; }
      .dsh-pc button { cursor: pointer; }
      .dsh-pc button:disabled { cursor: default; opacity: .55; }
      .dsh-pc :is(button, input, summary):focus-visible {
        outline: 2px solid var(--pc-accent);
        outline-offset: 2px;
      }
      .dsh-pc .pc-nav-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        width: 100%;
        min-width: 0;
        padding: 9px 12px;
        border: 1px solid transparent;
        border-radius: 11px;
        background: transparent;
        text-align: left;
      }
      .dsh-pc .pc-nav-item.pc-nav-default { align-items: center; }
      .dsh-pc .pc-nav-item:hover:not(:disabled) { background: var(--pc-icon-bg); }
      .dsh-pc .pc-nav-item[aria-current="true"] {
        background: var(--pc-selection);
        color: var(--pc-selection-ink);
      }
      .dsh-pc .pc-nav-item[aria-current="true"]::after {
        content: "";
        flex: none;
        align-self: center;
        width: 5px;
        height: 5px;
        margin-left: auto;
        border: solid currentColor;
        border-width: 1.5px 1.5px 0 0;
        transform: rotate(45deg);
      }
      .dsh-pc .pc-nav-name { display: block; font-weight: 650; overflow-wrap: anywhere; }
      .dsh-pc .pc-nav-details {
        display: block;
        margin-top: 2px;
        color: var(--pc-muted);
        font-size: 11px;
        overflow-wrap: anywhere;
      }
      .dsh-pc .pc-nav-mode { white-space: nowrap; }
      .dsh-pc [aria-current="true"] .pc-nav-details { color: inherit; }
      .dsh-pc .pc-nav-item > .pc-dot { margin-top: 6px; }
      .dsh-pc .pc-main {
        display: flex;
        flex-direction: column;
        padding: 20px clamp(16px, 2.65cqi, 32px) 16px;
        background: var(--pc-panel);
      }
      .dsh-pc h1 {
        margin: 0;
        font-size: clamp(22px, 2.4cqi, 28px);
        line-height: 1.25;
        font-weight: 700;
        overflow-wrap: anywhere;
      }
      .dsh-pc .pc-provider-id { margin: 4px 0 0; color: var(--pc-muted); font-size: 12px; overflow-wrap: anywhere; }
      .dsh-pc h2, .dsh-pc summary { margin: 0 0 6px; font-size: 14px; font-weight: 650; }
      .dsh-pc .pc-request-state, .dsh-pc .pc-form, .dsh-pc .pc-advanced { margin-top: 19px; }
      .dsh-pc .pc-stats, .dsh-pc .pc-card {
        border: 1px solid var(--pc-line);
        border-radius: 12px;
        background: var(--pc-card);
      }
      .dsh-pc .pc-stats {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        margin: 0;
        padding: 12px 0;
      }
      .dsh-pc .pc-stat { min-width: 0; padding: 0 clamp(10px, 1.35cqi, 16px); }
      .dsh-pc .pc-stat + .pc-stat { border-inline-start: 1px solid var(--pc-divider); }
      .dsh-pc .pc-stats dt, .dsh-pc .pc-unit { color: var(--pc-muted); font-size: 11px; }
      .dsh-pc .pc-stats dd {
        display: flex;
        align-items: center;
        min-height: 26px;
        margin: 2px 0 0;
        font-size: clamp(16px, 1.8cqi, 21px);
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        overflow-wrap: anywhere;
      }
      .dsh-pc .pc-dot {
        width: 6px;
        height: 6px;
        flex: none;
        border-radius: 50%;
        background: var(--pc-state, var(--pc-good));
      }
      .dsh-pc [data-state="off"] { --pc-state: var(--pc-neutral); --pc-state-bg: var(--pc-neutral-bg); }
      .dsh-pc [data-state="cooling"] { --pc-state: var(--pc-warn); --pc-state-bg: var(--pc-warn-bg); }
      .dsh-pc .pc-status {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: 20px;
        background: var(--pc-state-bg, var(--pc-good-bg));
        color: var(--pc-state, var(--pc-good));
        font-size: 11px;
        font-weight: 650;
        line-height: 16px;
      }
      .dsh-pc .pc-form { display: flex; flex: 1; flex-direction: column; }
      .dsh-pc .pc-card { padding: 0 15px; }
      .dsh-pc .pc-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-width: 0;
        min-height: 41px;
        padding: 5px 0;
        font-weight: 500;
      }
      .dsh-pc .pc-row + .pc-row { border-top: 1px solid var(--pc-divider); }
      .dsh-pc .pc-segments {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        width: 282px;
        max-width: 100%;
        padding: 3px;
        border-radius: 8px;
        background: var(--pc-track);
      }
      .dsh-pc .pc-segments button {
        border: 1px solid transparent;
        border-radius: 6px;
        padding: 3px 6px;
        background: transparent;
        color: var(--pc-muted);
        font-size: 12px;
        white-space: nowrap;
      }
      .dsh-pc .pc-segments button:hover:not(:disabled) { color: var(--pc-ink); }
      .dsh-pc .pc-segments button[aria-pressed="true"] {
        border-color: var(--pc-line);
        background: var(--pc-segment);
        color: var(--pc-accent);
        font-weight: 650;
      }
      .dsh-pc .pc-number { position: relative; display: inline-block; width: 101px; flex: none; }
      .dsh-pc .pc-number input {
        width: 100%;
        height: 29px;
        padding: 3px 26px 3px 9px;
        border: 1px solid var(--pc-line);
        border-radius: 7px;
        background: var(--pc-field);
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        appearance: textfield;
      }
      .dsh-pc .pc-number input::-webkit-inner-spin-button,
      .dsh-pc .pc-number input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
      .dsh-pc .pc-number input:read-only { background: transparent; color: var(--pc-muted); }
      .dsh-pc .pc-unit {
        position: absolute;
        top: 50%;
        right: 10px;
        transform: translateY(-50%);
        pointer-events: none;
      }
      .dsh-pc summary {
        display: flex;
        align-items: center;
        gap: 12px;
        width: fit-content;
        cursor: pointer;
        list-style: none;
      }
      .dsh-pc summary::-webkit-details-marker { display: none; }
      .dsh-pc summary::after {
        content: "";
        width: 5px;
        height: 5px;
        border: solid var(--pc-muted);
        border-width: 1.5px 1.5px 0 0;
        transform: rotate(45deg);
      }
      .dsh-pc details[open] summary::after { transform: translateY(-1px) rotate(135deg); }
      .dsh-pc .pc-footer { margin-top: auto; padding-top: 24px; }
      .dsh-pc .pc-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 9px;
        padding-top: 13px;
        border-top: 1px solid var(--pc-divider);
      }
      .dsh-pc .pc-actions button {
        min-width: 99px;
        min-height: 32px;
        padding: 4px 10px;
        border: 1px solid var(--pc-line);
        border-radius: 8px;
        background: var(--pc-card);
        font-size: 12px;
        font-weight: 600;
      }
      .dsh-pc .pc-actions button:hover:not(:disabled) { border-color: var(--pc-accent); }
      .dsh-pc .pc-actions .pc-save {
        border-color: var(--pc-action);
        background: var(--pc-action);
        color: var(--pc-action-ink);
      }
      .dsh-pc .pc-actions .pc-save:hover:not(:disabled) { filter: brightness(1.09); }
      .dsh-pc .pc-error { margin: 10px 0 0; color: var(--pc-error); overflow-wrap: anywhere; }
      @container (max-width: 660px) {
        .dsh-pc .pc-layout { grid-template-columns: minmax(0, 1fr); height: auto; min-height: 100%; }
        .dsh-pc .pc-sidebar { padding: 11px 9px 8px; }
        .dsh-pc .pc-header { margin-bottom: 8px; }
        .dsh-pc .pc-nav { display: flex; align-items: stretch; gap: 5px; overflow-x: auto; padding: 2px 2px 5px; }
        .dsh-pc .pc-nav-title { display: none; }
        .dsh-pc .pc-nav-tabs { display: flex; gap: 5px; }
        .dsh-pc .pc-nav-item { min-width: 104px; width: max-content; max-width: 178px; }
        .dsh-pc .pc-nav-item.pc-nav-default { flex: none; }
        .dsh-pc .pc-main { overflow: visible; }
      }
      @container (max-width: 420px) {
        .dsh-pc .pc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 10px; }
        .dsh-pc .pc-stat:nth-child(3) { border-inline-start: 0; }
        .dsh-pc .pc-mode { align-items: flex-start; flex-direction: column; gap: 5px; padding-block: 8px; }
        .dsh-pc .pc-segments { width: 100%; }
      }
      @container (max-width: 300px) {
        .dsh-pc .pc-layout { gap: 8px; padding: 6px; }
        .dsh-pc .pc-main { padding-inline: 8px; }
        .dsh-pc .pc-card { padding-inline: 8px; }
        .dsh-pc .pc-row { align-items: flex-start; flex-direction: column; gap: 5px; }
        .dsh-pc .pc-number { max-width: 100%; }
      }
      @container (max-width: 200px) {
        .dsh-pc .pc-stats, .dsh-pc .pc-segments { grid-template-columns: minmax(0, 1fr); }
        .dsh-pc .pc-stat + .pc-stat { border-inline-start: 0; }
        .dsh-pc .pc-actions button { width: 100%; min-width: 0; }
      }
    `;

    async function request(options) {
      const response = await fetch('/api/provider-concurrency/settings', options);
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.error || '无法读取并发设置');
      return data;
    }

    function Sliders() {
      return h('span', { className: 'pc-sliders', 'aria-hidden': true },
        h('span'), h('span'), h('span'));
    }

    function ProviderNavigation({ providers, selected, busy, choose }) {
      return h('aside', { className: 'pc-sidebar' },
        h('header', { className: 'pc-header' },
          h('span', { className: 'pc-header-icon' }, h(Sliders)), title),
        h('nav', { className: 'pc-nav', 'aria-label': '服务商并发配置' },
          h('button', { className: 'pc-nav-item pc-nav-default', type: 'button', onClick: () => choose(null),
            'aria-current': selected === null, disabled: busy },
          h(Sliders), h('span', { className: 'pc-nav-name' }, '全局默认')),
          providers.length > 0 && h(Fragment, null,
            h('div', { className: 'pc-nav-title' }, '服务商'),
            h('div', { className: 'pc-nav-tabs' }, providers.map(item => h('button', {
              className: 'pc-nav-item', key: item.id, type: 'button', onClick: () => choose(item.id),
              'aria-current': selected === item.id, disabled: busy,
            },
            h('span', { className: 'pc-dot', 'data-state': item.mode === 'off' ? 'off' : 'normal', 'aria-hidden': true }),
            h('span', null, h('span', { className: 'pc-nav-name' }, item.name),
              h('span', { className: 'pc-nav-details' }, item.id + ' ',
                h('span', { className: 'pc-nav-mode' }, '· ' + modes[item.mode])))))))));
    }

    function RuntimeStatus({ provider }) {
      const { current, active, waiting, coolingMs } = provider.runtime;
      const off = provider.mode === 'off';
      const state = off ? 'off' : coolingMs ? 'cooling' : 'normal';
      const cooling = off ? '关闭' : coolingMs ? Math.ceil(coolingMs / 1000) + ' 秒' : '正常';
      const values = [
        ['当前并发额度', off ? '—' : current + ' / ' + provider.policy.limit],
        ['运行中', active],
        ['等待中', waiting],
        ['冷却状态', h('span', { className: 'pc-status', 'data-state': state },
          h('span', { className: 'pc-dot', 'aria-hidden': true }), cooling)],
      ];
      return h('section', { className: 'pc-request-state', 'aria-label': '请求状态' },
        h('h2', null, '请求状态'),
        h('dl', { className: 'pc-stats' }, values.map(([label, value]) =>
          h('div', { className: 'pc-stat', key: label }, h('dt', null, label), h('dd', null, value)))));
    }

    function NumberField({ field, value, editable, change }) {
      const [, unit] = fields[field];
      return h('span', { className: 'pc-number' },
        h('input', { type: 'number', min: 1, step: 1, required: true, value, readOnly: !editable,
          onChange: event => change(field, event.target.value) }),
        h('span', { className: 'pc-unit', 'aria-hidden': true }, unit));
    }

    function Page() {
      const [data, setData] = useState(null);
      const [selected, setSelected] = useState(null);
      const [draft, setDraft] = useState(null);
      const [loadingError, setLoadingError] = useState('');
      const [saveError, setSaveError] = useState('');
      const [busy, setBusy] = useState(false);
      const pendingSave = useRef(null);
      const epoch = useRef(0);

      useEffect(() => {
        const lifetime = new AbortController();
        let pending = false;
        async function update() {
          if (pending || pendingSave.current) return;
          pending = true;
          const started = epoch.current;
          try {
            const latest = await request({ signal: lifetime.signal });
            if (!lifetime.signal.aborted && started === epoch.current) {
              setData(latest);
              setLoadingError('');
            }
          } catch (error) {
            if (!lifetime.signal.aborted && started === epoch.current) setLoadingError(error.message);
          } finally { pending = false; }
        }
        void update();
        const timer = setInterval(update, 1200);
        return () => {
          clearInterval(timer);
          lifetime.abort();
          pendingSave.current?.abort();
        };
      }, []);

      const provider = data?.providers.find(item => item.id === selected);
      const isDefault = !provider;
      const savedMode = provider?.mode ?? 'custom';
      const savedPolicy = provider?.policy ?? data?.defaults;
      const isDraft = draft !== null && draft.id === selected && (provider || selected === null);
      const mode = isDraft ? draft.mode : savedMode;
      const policy = mode === 'inherit' ? data?.defaults : isDraft ? draft.policy : savedPolicy;
      const editable = mode === 'custom' && !busy;
      const dirty = Boolean(isDraft && (mode !== savedMode ||
        (mode === 'custom' && Object.keys(fields).some(key => Number(policy[key]) !== savedPolicy[key]))));

      function choose(id) {
        setSelected(id);
        setDraft(null);
        setSaveError('');
      }

      function changeMode(value) {
        setSaveError('');
        setDraft({ id: selected, mode: value, policy: isDraft ? draft.policy : savedPolicy });
      }

      function changeField(key, value) {
        setSaveError('');
        setDraft({ id: isDefault ? null : selected, mode, policy: { ...policy, [key]: value } });
      }

      async function save(event) {
        event.preventDefault();
        if (!dirty || pendingSave.current) return;
        const controller = new AbortController();
        pendingSave.current = controller;
        epoch.current++;
        setBusy(true);
        setSaveError('');
        try {
          const payload = { id: isDefault ? null : selected, mode };
          if (mode === 'custom') payload.policy = Object.fromEntries(Object.entries(policy).map(([key, value]) => [key, Number(value)]));
          setData(await request({ method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload), signal: controller.signal }));
          setDraft(null);
        } catch (error) {
          if (!controller.signal.aborted) setSaveError(error.message);
        } finally {
          pendingSave.current = null;
          if (!controller.signal.aborted) setBusy(false);
        }
      }

      return h('div', { className: 'dsh-pc' },
        h('div', { className: 'pc-layout' },
          h(ProviderNavigation, { providers: data?.providers ?? [], selected: provider?.id ?? null, busy, choose }),
          h('main', { className: 'pc-main' },
            h('div', null,
              h('h1', null, provider?.name ?? '全局默认'),
              provider && h('p', { className: 'pc-provider-id' }, provider.id)),
            loadingError && h('p', { className: 'pc-error', role: 'alert' }, loadingError),
            provider && h(RuntimeStatus, { provider }),
            data && h('form', { className: 'pc-form', key: provider?.id ?? 'defaults', onSubmit: save },
              h('section', { 'aria-label': '并发控制' },
                h('h2', null, '并发控制'),
                h('div', { className: 'pc-card' },
                  provider && h('div', { className: 'pc-row pc-mode' },
                    h('span', null, '设置方式'),
                    h('div', { className: 'pc-segments', role: 'group', 'aria-label': '设置方式' },
                      Object.entries(modes).map(([key, label]) => h('button', {
                        key, type: 'button', 'aria-pressed': mode === key, disabled: busy, onClick: () => changeMode(key),
                      }, label)))),
                  mode !== 'off' && h('label', { className: 'pc-row' }, fields.limit[0],
                    h(NumberField, { field: 'limit', value: policy.limit, editable, change: changeField })))),
              mode !== 'off' && h('details', { className: 'pc-advanced', open: true },
                h('summary', null, '高级参数'),
                h('div', { className: 'pc-card' }, advancedFields.map(field =>
                  h('label', { key: field, className: 'pc-row' }, fields[field][0],
                    h(NumberField, { field, value: policy[field], editable, change: changeField }))))),
              saveError && h('p', { className: 'pc-error', role: 'alert' }, saveError),
              h('footer', { className: 'pc-footer' }, h('div', { className: 'pc-actions' },
                h('button', { type: 'button', disabled: !dirty || busy, onClick: () => choose(selected) }, '取消修改'),
                h('button', { className: 'pc-save', type: 'submit', disabled: !dirty || busy }, '保存设置')))))));
    }

    return {
      name: panel,
      inject: ['slots'],
      apply(ctx) {
        ctx.effect(() => {
          const tag = document.createElement('style');
          tag.textContent = css;
          document.head.appendChild(tag);
          return () => tag.remove();
        });
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: panel }, Page));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: panel,
          order: 16, label: () => title }, ({ size }) =>
          h('span', { 'aria-hidden': true, style: { fontSize: size, lineHeight: 1 } }, '☷')));
      },
    };
  },
});
