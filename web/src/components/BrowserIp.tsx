import { useEffect, useRef, useState } from 'react';
import { api } from '../api';

export function BrowserIp({ onDetected, onBusy }: { onDetected: (ip: string) => void; onBusy?: (busy: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => { request.current?.abort(); onBusy?.(false); }, [onBusy]);
  const detect = async () => {
    const controller = new AbortController();
    request.current?.abort();
    request.current = controller;
    setBusy(true);
    onBusy?.(true);
    setMessage('');
    try {
      const ip = await api.browserIp(controller.signal);
      if (!controller.signal.aborted) {
        onDetected(ip);
        setMessage(`Browser public IPv4: ${ip}. Check that your connection uses this address.`);
      }
    } catch {
      if (!controller.signal.aborted) setMessage('IP detection failed. Enter your public IPv4 manually or retry.');
    } finally {
      if (!controller.signal.aborted) { setBusy(false); onBusy?.(false); }
    }
  };
  return <div className="browser-ip">
    <button className="btn" type="button" disabled={busy} onClick={detect}>{busy ? 'Detecting…' : 'Use browser IP'}</button>
    <span className="field-help">Checks your public IPv4 through ip.joor.net. VPN or proxy routing can differ from SSH.</span>
    {message && <p role="status">{message}</p>}
  </div>;
}
