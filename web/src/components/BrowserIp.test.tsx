import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { it, expect, vi, afterEach } from 'vitest';
import { BrowserIp } from './BrowserIp';
import { api } from '../api';
afterEach(()=>vi.restoreAllMocks());
it('applies the detected address only after a click', async()=>{
 const lookup=vi.spyOn(api,'browserIp').mockResolvedValue('203.0.113.42');
 const apply=vi.fn(); render(<BrowserIp onDetected={apply}/>);
 expect(lookup).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Use browser IP'));
 await waitFor(()=>expect(apply).toHaveBeenCalledWith('203.0.113.42'));
});
it('preserves the current address on failure',async()=>{
 vi.spyOn(api,'browserIp').mockRejectedValue(new Error('offline'));
 const apply=vi.fn(); render(<BrowserIp onDetected={apply}/>);
 fireEvent.click(screen.getByText('Use browser IP'));
 await screen.findByText(/IP detection failed/);
 expect(apply).not.toHaveBeenCalled();
});
