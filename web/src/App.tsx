import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Menu, Zap, Star, Trash2, Send } from 'lucide-react';
import { api, InsufficientScopeError } from './api';
import type { AuthState, HistoryEntry, KnockOptions, KnockResult, Meta, Preset } from './types';
import { Sidebar } from './components/Sidebar';
import { SimpleKnock } from './components/SimpleKnock';
import { KnockForm } from './components/KnockForm';
import { Console } from './components/Console';
import { SpecModal } from './components/SpecModal';
import { Login } from './components/Login';
import { DocView } from './components/DocView';
import { firstSlug, getDoc } from './docs';

const DEFAULT_OPTIONS: KnockOptions = {
  ipMode: 'allow',
  useHmac: true,
  serverProto: '',
  verbose: 0,
};

type Toast = { id: number; kind: 'ok' | 'fail' | 'info'; msg: string };
type View = 'knock' | 'docs';

// Parse `#/docs/<slug>` from the URL hash → the doc slug it points at (or null).
function docSlugFromHash(): string | null {
  const h = window.location.hash;
  if (!h.startsWith('#/docs/')) return null;
  return h.slice('#/docs/'.length) || firstSlug;
}

export function App() {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [options, setOptions] = useState<KnockOptions>(DEFAULT_OPTIONS);
  const [command, setCommand] = useState('fwknop');
  const [result, setResult] = useState<KnockResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [mode, setMode] = useState<'simple' | 'advanced'>('simple');
  const [runStartedAt, setRunStartedAt] = useState<number | null>(null);
  const [fired, setFired] = useState(0); // bump to replay packet animation
  const [saveOpen, setSaveOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false); // SPA spec modal
  const [navOpen, setNavOpen] = useState(false); // mobile sidebar drawer
  const [presetName, setPresetName] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  // Knock ⇆ Docs. Docs are deep-linkable via `#/docs/<slug>` so links are shareable
  // and the browser back button works.
  const initialDoc = docSlugFromHash();
  const [view, setView] = useState<View>(initialDoc ? 'docs' : 'knock');
  const [docSlug, setDocSlug] = useState<string>(initialDoc && getDoc(initialDoc) ? initialDoc : firstSlug);

  const openDoc = useCallback((slug: string) => {
    setDocSlug(slug);
    setView('docs');
    setNavOpen(false);
    if (window.location.hash !== `#/docs/${slug}`) window.location.hash = `#/docs/${slug}`;
  }, []);

  const showKnock = useCallback(() => {
    setView('knock');
    if (window.location.hash.startsWith('#/docs/')) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  // Keep view/slug in sync with the URL hash (back/forward, shared links).
  useEffect(() => {
    const onHash = () => {
      const slug = docSlugFromHash();
      if (slug) {
        setView('docs');
        if (getDoc(slug)) setDocSlug(slug);
      } else {
        setView('knock');
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const toast = useCallback((kind: Toast['kind'], msg: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, kind, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const set = useCallback(<K extends keyof KnockOptions>(key: K, value: KnockOptions[K]) => {
    setOptions((o) => ({ ...o, [key]: value }));
  }, []);

  // auth probe — decides whether to show the app, the login gate, or nothing yet
  useEffect(() => {
    api.me().then(setAuth).catch(() => setAuth({ authenticated: false }));
  }, []);

  const authed = !!auth && (auth.disabled || auth.authenticated === true);

  // initial load — only once we know the user may access the API
  useEffect(() => {
    if (!authed) return;
    api.meta().then(setMeta).catch(() => toast('fail', 'backend unreachable'));
    api.presets().then(setPresets).catch(() => {});
    api.history().then(setHistory).catch(() => {});
  }, [authed, toast]);

  // live command preview (debounced)
  useEffect(() => {
    if (!authed) return;
    const id = setTimeout(() => {
      api.preview(options).then((r) => setCommand(r.command)).catch(() => {});
    }, 120);
    return () => clearTimeout(id);
  }, [options, authed]);

  const onLogout = useCallback(async () => {
    const r = await api.logout();
    window.location.assign(r.logoutUrl || '/');
  }, []);

  const windowSeconds = useMemo(() => {
    const n = Number(options.fwTimeout);
    return Number.isFinite(n) && n > 0 ? n : 30;
  }, [options.fwTimeout]);

  const runKnock = useCallback(
    async (opts: KnockOptions, name?: string | null) => {
      setBusy(true);
      setResult(null);
      setFired((f) => f + 1);
      try {
        const { result: res } = await api.knock(opts, name);
        setResult(res);
        setRunStartedAt(Date.now());
        toast(res.ok ? 'ok' : 'fail', res.ok ? (opts.test ? 'packet built' : 'knock sent') : `failed (exit ${res.exitCode})`);
        api.history().then(setHistory).catch(() => {});
      } catch (e) {
        toast('fail', e instanceof InsufficientScopeError ? e.message : 'request failed');
      } finally {
        setBusy(false);
      }
    },
    [toast],
  );

  const onKnock = () => runKnock(options, options.namedConfig ? `${options.namedConfig} · ${options.access || ''}`.trim() : null);

  // presets
  const openSave = () => {
    setPresetName(options.namedConfig ? `${options.namedConfig} · ${options.access || ''}`.trim() : options.destination || 'New preset');
    setSaveOpen(true);
  };
  const confirmSave = async () => {
    if (!presetName.trim()) return;
    const p = await api.savePreset({ name: presetName.trim(), options });
    setPresets((list) => [p, ...list.filter((x) => x.id !== p.id)]);
    setSaveOpen(false);
    toast('ok', 'preset saved');
  };
  const deletePreset = async (id: string) => {
    await api.deletePreset(id);
    setPresets((list) => list.filter((p) => p.id !== id));
    toast('info', 'preset removed');
  };

  // history
  const clearHistory = async () => {
    await api.clearHistory();
    setHistory([]);
    toast('info', 'history cleared');
  };

  const dest = options.destination || (meta?.stanzas.find((s) => s.name === options.namedConfig)?.hints.SPA_SERVER) || '—';

  // Auth gate: nothing until the probe resolves; login screen when signed out.
  if (auth === null) return <div className="app-boot" />;
  if (!auth.disabled && auth.authenticated !== true) return <Login />;

  return (
    <div className={`app ${view === 'knock' ? 'neon-app' : ''}`}>
      <Sidebar
        auth={auth}
        onLogout={onLogout}
        meta={meta}
        presets={presets}
        history={history}
        open={navOpen}
        onClose={() => setNavOpen(false)}
        view={view}
        docSlug={docSlug}
        onSelectDoc={openDoc}
        onLoadPreset={(p) => {
          setOptions({ ...DEFAULT_OPTIONS, ...p.options });
          setNavOpen(false);
          toast('info', `loaded “${p.name}”`);
        }}
        onRunPreset={(p) => {
          const opts = { ...DEFAULT_OPTIONS, ...p.options };
          setOptions(opts);
          setNavOpen(false);
          runKnock(opts, p.name);
        }}
        onDeletePreset={deletePreset}
        onLoadHistory={(h) => {
          setOptions({ ...DEFAULT_OPTIONS, ...h.optionsFull });
          setNavOpen(false);
          toast('info', 'settings loaded from history');
        }}
        onRerunHistory={(h) => {
          const opts = { ...DEFAULT_OPTIONS, ...h.optionsFull };
          setOptions(opts);
          setNavOpen(false);
          runKnock(opts, h.name);
        }}
        onClearHistory={clearHistory}
      />
      <AnimatePresence>
        {navOpen && (
          <motion.div
            className="nav-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setNavOpen(false)}
          />
        )}
      </AnimatePresence>

      <main className="main">
        <div className="topbar">
          <button className="menu-btn" onClick={() => setNavOpen(true)} aria-label="Open menu">
            <Menu size={18} />
          </button>

          <div className="view-tabs" role="tablist">
            <button role="tab" aria-selected={view === 'knock'} className={view === 'knock' ? 'active' : ''} onClick={showKnock}>
              {view === 'knock' && <motion.span layoutId="view-pill" className="view-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <Zap size={13} />
              <span>Knock</span>
            </button>
            <button role="tab" aria-selected={view === 'docs'} className={view === 'docs' ? 'active' : ''} onClick={() => openDoc(docSlug)}>
              {view === 'docs' && <motion.span layoutId="view-pill" className="view-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <BookOpen size={13} />
              <span>Docs</span>
            </button>
          </div>

          {view === 'knock' && (
            <div className="topbar-target">
              <div className="topbar-label">Target server</div>
              <div className="topbar-dest">
                <span className="muted">spa://</span>
                <span className="accent">{dest}</span>
                <span className="muted">:{options.serverPort || '62201'}</span>
                <span className="muted"> · {options.access || 'tcp/?'}</span>
              </div>
            </div>
          )}
          {view === 'docs' && <div className="topbar-target" />}
          {/* packet-fire pulse */}
          <div style={{ position: 'relative', width: 14, height: 14 }}>
            <AnimatePresence>
              {fired > 0 && (
                <motion.span
                  key={fired}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    border: '1.5px solid var(--accent)',
                  }}
                  initial={{ scale: 0.6, opacity: 0.9 }}
                  animate={{ scale: 4.5, opacity: 0 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                />
              )}
            </AnimatePresence>
            <span
              style={{
                position: 'absolute',
                inset: 4,
                borderRadius: '50%',
                background: busy ? 'var(--accent)' : 'var(--ink-faint)',
                boxShadow: busy ? '0 0 10px var(--accent)' : 'none',
                transition: 'background .2s',
              }}
            />
          </div>
        </div>

        {view === 'docs' ? (
          <div className="doc-content">
            <DocView slug={docSlug} onNavigate={openDoc} />
          </div>
        ) : (
          <div className="content neon-content">
            <section className="favorites-panel card">
              <h2><Star size={16} /> Favorites</h2>
              <p className="field-help">Load a favorite, check the IP, then send.</p>
              <div className="favorites-grid">
                {presets.length === 0 && <p>No favorites yet. Configure a request and select Save favorite.</p>}
                {presets.map(p => <div className="favorite-tile" key={p.id}>
                  <button className="favorite-load" disabled={busy} onClick={()=>{setOptions({...DEFAULT_OPTIONS,...p.options});setResult(null);}}>
                    <Star size={14} /><strong>{p.name}</strong><span>{p.options.access || 'Profile service'} · {p.options.allowIp || 'Profile IP'}</span>
                  </button>
                  <button className="icon-btn danger" aria-label={`Delete ${p.name}`} onClick={()=>deletePreset(p.id).catch(e=>toast('fail',e instanceof InsufficientScopeError?e.message:'Could not delete favorite'))}><Trash2 size={14}/></button>
                </div>)}
              </div>
            </section>
            <div className="mode-switch" aria-label="Form mode">
              <button className={`btn ${mode==='simple'?'selected':''}`} aria-pressed={mode==='simple'} onClick={()=>setMode('simple')}>Simple</button>
              <button className={`btn ${mode==='advanced'?'selected':''}`} aria-pressed={mode==='advanced'} onClick={()=>setMode('advanced')}>Advanced</button>
            </div>
            <fieldset disabled={busy || detecting} className="composer-fields">
            {mode === 'simple' ? <>
              <SimpleKnock onDetecting={setDetecting} options={options} set={set} meta={meta} onAdvanced={()=>setMode('advanced')} />
              <div className="actionbar">
                <button className="btn" onClick={openSave}><Star size={15}/> Save favorite</button>
                <button className="btn" onClick={()=>setInfoOpen(true)}>Review details</button>
                <button className="btn" onClick={()=>{setOptions(DEFAULT_OPTIONS);setResult(null);}}>Reset</button>
                <button className="btn-knock" disabled={busy} onClick={onKnock}><Send size={20}/>{busy?'Sending…':options.test?'Build packet':'Send SPA packet'}</button>
              </div>
            </> : <KnockForm
              options={options}
              set={set}
              meta={meta}
              busy={busy || detecting}
              onDetecting={setDetecting}
              onKnock={onKnock}
              onSavePreset={openSave}
              onInfo={() => setInfoOpen(true)}
              onReset={() => {
                setOptions(DEFAULT_OPTIONS);
                setResult(null);
                toast('info', 'form reset');
              }}
            />}
            </fieldset>
            <div className="out-col">
              <Console command={command} result={result} busy={busy} windowSeconds={windowSeconds} runStartedAt={runStartedAt} />
            </div>
            <section className="history-panel card">
              <h2>History</h2>
              <button className="btn" disabled={!history.length} onClick={()=>clearHistory().catch(e=>toast('fail',e instanceof InsufficientScopeError?e.message:'Could not clear history'))}>Clear history</button>
              {history.length === 0 && <p className="field-help">No requests yet.</p>}
              {history.map(h=><button className="history-row" key={h.id} disabled={busy} onClick={()=>{setOptions({...DEFAULT_OPTIONS,...h.optionsFull});setResult({...h,spawnError:null});setRunStartedAt(null);}}>
                <span className={h.ok?'accent':''}>{h.ok?'Completed':'Failed'}</span><strong>{h.name || h.options.destination || 'Access request'}</strong><span>{h.options.access} · {new Date(h.at).toLocaleString()}</span>
              </button>)}
            </section>
          </div>
        )}
      </main>

      {/* SPA spec modal */}
      <AnimatePresence>{infoOpen && <SpecModal options={options} meta={meta} onClose={() => setInfoOpen(false)} />}</AnimatePresence>

      {/* save preset modal */}
      <AnimatePresence>
        {saveOpen && (
          <motion.div className="modal-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSaveOpen(false)}>
            <motion.div
              className="modal"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.96, y: 8, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            >
              <div className="modal-head">Save favorite</div>
              <div className="modal-body">
                <label className="field">
                  <span className="field-label">Preset name</span>
                  <input
                    autoFocus
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && confirmSave().catch(()=>toast('fail','Could not save favorite'))}
                    placeholder="prod · ssh"
                  />
                  <span className="field-help">Stores the full current configuration for one-click relaunch.</span>
                </label>
              </div>
              <div className="modal-foot">
                <button className="btn" onClick={() => setSaveOpen(false)}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={()=>confirmSave().catch(e=>toast('fail',e instanceof InsufficientScopeError?e.message:'Could not save favorite'))}>
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* toasts */}
      <div className="toast-wrap">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              className={`toast ${t.kind === 'ok' ? 'ok' : t.kind === 'fail' ? 'fail' : ''}`}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
            >
              {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
