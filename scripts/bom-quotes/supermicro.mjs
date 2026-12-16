import { coreDlc } from '../../src/features/cluster/model/coreDlc.ts';
import { line } from './shared.mjs';

// A planning allocation, not a supplier quote or a populated build sheet.
export const SUPERMICRO = {
  seed_key: 'core:supermicro-422gs-nb3rt-lcc',
  vendor: 'Supermicro',
  reference: `${coreDlc.sku} · planning budget`,
  quoted_on: null,
  quoted_total_usd: null,
  notes: `User budget only, not a vendor quote. Complete rack and onsite service required. Confirm configuration, availability and pricing. ${coreDlc.url}`,
  sections: [{
    title: '4U liquid-cooled HGX B300 · 64-system requirement',
    manufacturer: 'Supermicro',
    url: coreDlc.url,
    per: { quoted: 64, phase: n => n },
    lines: [
      line(coreDlc.sku, coreDlc.label, 1, 652500, { gpu_node: 1 }, {
        notes: 'User budget, not a quote. Dual Intel Xeon 6700-series sockets; confirm CPU SKUs and population of 32 DIMM slots, eight E1.S bays and two M.2 slots. Cold plates on CPUs, GPUs and NVSwitches.',
      }),
      line(null, 'NVIDIA HGX B300 8-GPU baseboard', 1, null, { gpu_baseboard: 1 }, { mfr: 'NVIDIA' }),
    ],
  }],
};
