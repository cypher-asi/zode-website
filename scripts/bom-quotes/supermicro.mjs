import { coreDlc } from '../../src/features/cluster/model/coreDlc.ts';
import { line } from './shared.mjs';

// The user confirmed inclusion against CORE's requirements, not vendor part numbers.
const included = (slot, description, quantity, mfr = null) =>
  line(null, description, quantity, null, { [slot]: 1 }, {
    mfr, notes: 'Included in server per user. CORE design requirement; confirm exact configuration with Supermicro.',
  });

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
      included('node_cpu', 'Intel Xeon 6 processor', 2, 'Intel'),
      included('node_memory', '96 GB DDR5 RDIMM', 32),
      included('node_boot_drive', '960 GB NVMe boot drive, mirrored pair', 2),
      included('node_nvme', '3.84 TB PCIe 5.0 local NVMe drive', 8),
      included('node_frontend_nic', 'BlueField-3 B3220 front-end DPU, dual 200GbE, crypto disabled', 2, 'NVIDIA'),
      included('node_power_cord', 'C19 to C20 16A power cord, pending electrical review', 10),
      included('node_integration', 'Server assembly and liquid-cooling integration', 1),
    ],
  }],
};
