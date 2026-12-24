import type { KnockOptions, Meta } from '../types';
import { BrowserIp } from './BrowserIp';
import { Field, Select, Text } from './ui';

export function SimpleKnock({ options: o, set, meta, onAdvanced, onDetecting }: {
  options: KnockOptions;
  set: <K extends keyof KnockOptions>(key: K, value: KnockOptions[K]) => void;
  meta: Meta | null;
  onAdvanced: () => void;
  onDetecting: (busy: boolean) => void;
}) {
  const visible = new Set(['namedConfig', 'destination', 'access', 'ipMode', 'allowIp']);
  const advanced = Object.entries(o).filter(([k, v]) => !visible.has(k) && v !== undefined && v !== '' && (v !== false || k === 'useHmac') && v !== 0 && !(k === 'useHmac' && v === true));
  return <section className="simple-knock card">
    <div className="card-body">
      <h2>Send an access request</h2>
      <p className="field-help">Choose a profile, check the service and select the IP that receives access.</p>
      <div className="grid cols-2">
        <Field label="Server profile" className="span-2" help="Keys stay in the backend rc file. Favorites can also supply saved settings.">
          <Select value={o.namedConfig} onChange={v => set('namedConfig', v)} options={[{ value: '', label: 'Manual / favorite settings' }, ...(meta?.stanzas || []).map(s => ({value:s.name,label:s.name}))]} />
        </Field>
        <Field label="Destination" help="Leave blank to use the profile destination."><Text value={o.destination} onChange={v=>set('destination',v)} placeholder={meta?.stanzas.find(s=>s.name===o.namedConfig)?.hints.SPA_SERVER || 'spa.example.com'} /></Field>
        <Field label="Service" help="Protocol and port, such as tcp/22."><Text value={o.access} onChange={v=>set('access',v)} placeholder="tcp/22" /></Field>
      </div>
      <div className="service-chips">{['tcp/22','tcp/443','tcp/3389','udp/51820'].map(v=><button type="button" className={`btn ${o.access===v?'selected':''}`} key={v} onClick={()=>set('access',v)}>{v}</button>)}</div>
      <div className="grid cols-2"><Field label="IP that receives access" className="span-2" help="The public IPv4 of the device that connects to the destination."><Text value={o.allowIp} onChange={v=>{set('ipMode','allow');set('allowIp',v);}} placeholder="203.0.113.10" /></Field></div>
      <BrowserIp onBusy={onDetecting} key={`${o.namedConfig}:${o.destination}:${o.allowIp}:${o.ipMode}`} onDetected={ip=>{set('ipMode','allow');set('allowIp',ip);}} />
      {o.ipMode && o.ipMode !== 'allow' && <p role="status" className="advanced-notice">Backend IP mode active: {o.ipMode === 'resolve' ? 'resolve (-R)' : 'packet source (-s)'}. This does not detect the browser IP. Enter an IP or use browser detection to replace it.</p>}
      {advanced.length>0 && <p className="advanced-notice">Additional settings active: {advanced.map(([k])=>k).join(', ')}. <button className="btn" onClick={onAdvanced}>Review in Advanced</button></p>}
    </div>
  </section>;
}
