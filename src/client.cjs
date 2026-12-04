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

    const css = [
      '.dsh-pc{--pc-page:#f2f6f8;--pc-surface:#fff;--pc-ink:#152b36;--pc-muted:#536b78;--pc-line:#d6e2e9;--pc-active:#e4f2f9;--pc-accent:#0b6389;--pc-on:#fff;--pc-good:#007563;--pc-warn:#805212;--pc-error:#a23237}',
      'body[data-ds-dark-theme] .dsh-pc{--pc-page:#18232c;--pc-surface:#202f3a;--pc-ink:#e5eff5;--pc-muted:#a9bdc9;--pc-line:#384b58;--pc-active:#284659;--pc-accent:#81c9ed;--pc-on:#132631;--pc-good:#7cdbc5;--pc-warn:#ffd180;--pc-error:#ffa0a5}',
      '.dsh-pc,.dsh-pc *{box-sizing:border-box}',
      '.dsh-pc{height:100%;width:100%;min-width:0;display:grid;grid-template:60px minmax(0,1fr)/minmax(180px,23%) minmax(0,1fr);background:var(--pc-page);color:var(--pc-ink);font:inherit;font-size:13px}',
      '.dsh-pc .pc-header{grid-column:1/-1;display:flex;align-items:center;padding:0 32px;background:var(--pc-surface);border-bottom:1px solid var(--pc-line);font-size:18px;font-weight:700}',
      '.dsh-pc nav{min-height:0;overflow:auto;background:var(--pc-surface);border-right:1px solid var(--pc-line);padding:23px 15px}',
      '.dsh-pc .pc-nav-tabs{display:grid;gap:5px}',
      '.dsh-pc .pc-nav-title{margin:12px 11px 8px;padding-top:17px;border-top:1px solid var(--pc-line);font-weight:650}',
      '.dsh-pc button,.dsh-pc input{font:inherit;color:inherit}',
      '.dsh-pc button{border:1px solid var(--pc-line);border-radius:6px;background:var(--pc-surface);cursor:pointer}',
      '.dsh-pc button:disabled{cursor:default;opacity:.55}',
      '.dsh-pc :is(button,input,summary):focus-visible{outline:2px solid var(--pc-accent);outline-offset:2px}',
      '.dsh-pc .pc-nav-item{display:flex;align-items:baseline;gap:10px;text-align:left;padding:10px;border-color:transparent;width:100%;min-width:0}',
      '.dsh-pc .pc-nav-item:is(:hover,[aria-current=true]){background:var(--pc-active)}',
      '.dsh-pc .pc-nav-item[aria-current=true]{box-shadow:inset 3px 0 var(--pc-accent)}',
      '.dsh-pc .pc-nav-name{display:block;font-weight:650;overflow-wrap:anywhere}',
      '.dsh-pc .pc-nav-details{display:block;margin-top:3px;color:var(--pc-muted);font-size:11px;overflow-wrap:anywhere}',
      '.dsh-pc main{min-width:0;overflow:auto;padding:28px clamp(20px,3.1vw,44px) 34px}',
      '.dsh-pc h1{margin:0 0 17px;font-size:clamp(21px,2.4vw,28px);line-height:1.2;font-weight:700;overflow-wrap:anywhere}',
      '.dsh-pc h2{margin:0 0 14px;font-size:14px;font-weight:700}',
      '.dsh-pc .pc-stats{padding:16px 17px;margin:0 0 10px;border:1px solid var(--pc-line);border-radius:8px;background:var(--pc-surface)}',
      '.dsh-pc .pc-stats dl{margin:0;display:grid;gap:14px;grid-template-columns:repeat(4,minmax(0,1fr))}',
      '.dsh-pc .pc-stats dt,.dsh-pc .pc-advanced label,.dsh-pc .pc-unit{color:var(--pc-muted);font-size:12px}',
      '.dsh-pc .pc-stats dd{margin:5px 0 0;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}',
      '.dsh-pc .pc-stats dd.pc-cool{font-size:16px;white-space:nowrap}',
      '.dsh-pc .pc-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--pc-good);vertical-align:.12em;flex:none}',
      '.dsh-pc .pc-dot[data-state=off]{background:var(--pc-muted)}',
      '.dsh-pc .pc-dot[data-state=cooling]{background:var(--pc-warn)}',
      '.dsh-pc .pc-cool .pc-dot{margin-right:7px}',
      '.dsh-pc .pc-line{padding:16px 0;display:flex;align-items:center;gap:16px;min-width:0;border-bottom:1px solid var(--pc-line);font-weight:650}',
      '.dsh-pc .pc-limit{justify-content:space-between}',
      '.dsh-pc .pc-segments{display:flex;padding:3px;border:1px solid var(--pc-line);border-radius:7px;background:var(--pc-surface)}',
      '.dsh-pc .pc-segments button{border:0;padding:5px 12px;white-space:nowrap;background:transparent}',
      '.dsh-pc .pc-segments button[aria-pressed=true]{color:var(--pc-accent);background:var(--pc-active);font-weight:700}',
      '.dsh-pc .pc-number{position:relative;display:inline-block;width:118px;max-width:100%;color:var(--pc-ink)}',
      '.dsh-pc .pc-number input{width:100%;padding:7px 27px 7px 9px;border:1px solid var(--pc-line);border-radius:5px;background:var(--pc-surface);font-weight:650;font-variant-numeric:tabular-nums}',
      '.dsh-pc .pc-number input:read-only{background:transparent;color:var(--pc-muted)}',
      '.dsh-pc .pc-unit{position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none}',
      '.dsh-pc details{border-bottom:1px solid var(--pc-line)}',
      '.dsh-pc summary{display:flex;justify-content:space-between;padding:16px 0;font-weight:650;cursor:pointer;list-style:none}',
      '.dsh-pc summary::-webkit-details-marker{display:none}',
      '.dsh-pc summary::after{content:"";width:7px;height:7px;border:solid var(--pc-muted);border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);margin:3px 8px}',
      '.dsh-pc details[open] summary::after{transform:rotate(45deg)}',
      '.dsh-pc .pc-advanced{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;padding:4px 0 17px}',
      '.dsh-pc .pc-advanced label{display:flex;flex-direction:column;gap:5px;justify-content:space-between}',
      '.dsh-pc footer{display:flex;justify-content:flex-end;gap:12px;padding:18px 0}',
      '.dsh-pc footer button{padding:7px 14px;min-height:35px}',
      '.dsh-pc .pc-save{background:var(--pc-accent);color:var(--pc-on);border-color:var(--pc-accent);font-weight:700}',
      '.dsh-pc .pc-error{margin:12px 0 0;color:var(--pc-error)}',
      '@media(max-width:860px){.dsh-pc .pc-advanced{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-pc{grid-template-columns:160px minmax(0,1fr)}}',
      '@media(max-width:660px){.dsh-pc .pc-stats dl{grid-template-columns:repeat(2,minmax(0,1fr))}.dsh-pc .pc-mode{align-items:flex-start;flex-direction:column;gap:8px}}',
      '@media(max-width:520px){.dsh-pc{grid-template:48px auto minmax(0,1fr)/minmax(0,1fr)}.dsh-pc nav{border-right:0;border-bottom:1px solid var(--pc-line);display:flex;gap:7px;padding:7px 12px}.dsh-pc .pc-nav-title{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}.dsh-pc .pc-nav-tabs{display:flex;gap:5px}.dsh-pc .pc-nav-item{width:auto;min-width:95px}.dsh-pc .pc-header{padding:0 15px}.dsh-pc main{padding:18px 15px}}',
    ].join('\n');

    async function request(options) {
      const response = await fetch('/api/provider-concurrency/settings', options);
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.error || '无法读取并发设置');
      return data;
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
        ['冷却状态', h(Fragment, null, h('span', { className: 'pc-dot', 'data-state': state }), cooling)],
      ];
      return h('section', { className: 'pc-stats', 'aria-label': '请求状态' }, h('h2', null, '请求状态'),
        h('dl', null, values.map(([label, value], index) => h('div', { key: label }, h('dt', null, label),
          h('dd', { className: index === 3 ? 'pc-cool' : undefined }, value)))));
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
        h('header', { className: 'pc-header' }, title),
        h('nav', { 'aria-label': 'Provider 并发配置' },
          h('button', { className: 'pc-nav-item pc-nav-name', type: 'button', onClick: () => choose(null),
            'aria-current': isDefault, disabled: busy }, '全局默认'),
          h('div', { className: 'pc-nav-title' }, 'Provider'),
          h('div', { className: 'pc-nav-tabs' }, data?.providers.map(item => h('button', {
            className: 'pc-nav-item', key: item.id, type: 'button', onClick: () => choose(item.id),
            'aria-current': provider?.id === item.id, disabled: busy,
          }, h('span', { className: 'pc-dot', 'data-state': item.mode === 'off' ? 'off' : 'normal' }),
          h('span', null, h('span', { className: 'pc-nav-name' }, item.name),
            h('span', { className: 'pc-nav-details' }, item.id + ' · ' + modes[item.mode])))))),
        h('main', null,
          h('h1', null, provider?.name ?? '全局默认'),
          loadingError && h('p', { className: 'pc-error', role: 'alert' }, loadingError),
          provider && h(RuntimeStatus, { provider }),
          data && h('form', { key: provider?.id ?? 'defaults', onSubmit: save },
            provider && h('div', { className: 'pc-line pc-mode' }, h('span', null, '并发控制'),
              h('div', { className: 'pc-segments', role: 'group', 'aria-label': '并发控制' },
                Object.entries(modes).map(([key, label]) => h('button', {
                  key, type: 'button', 'aria-pressed': mode === key, disabled: busy, onClick: () => changeMode(key),
                }, label)))),
            mode !== 'off' && h('label', { className: 'pc-line pc-limit' }, fields.limit[0],
              h(NumberField, { field: 'limit', value: policy.limit, editable, change: changeField })),
            mode !== 'off' && h('details', { open: true }, h('summary', null, '高级参数'),
              h('div', { className: 'pc-advanced' }, advancedFields.map(field =>
                h('label', { key: field }, fields[field][0],
                  h(NumberField, { field, value: policy[field], editable, change: changeField }))))),
            saveError && h('p', { className: 'pc-error', role: 'alert' }, saveError),
            h('footer', null,
              h('button', { type: 'button', disabled: !dirty || busy, onClick: () => choose(selected) }, '取消修改'),
              h('button', { className: 'pc-save', type: 'submit', disabled: !dirty || busy }, '保存设置')))));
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
