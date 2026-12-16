import { line } from './shared.mjs';

// Confidential Ready-to-Ship sheet: one system configuration, not a volume offer.
export const SUPERMICRO = {
  seed_key: 'core:supermicro-822gs-nb3rt',
  vendor: 'Supermicro',
  reference: 'SYS-822GS-NB3RT · Finished Goods System – Ready-to-Ship',
  quoted_on: null,
  quoted_total_usd: 64 * 652500,
  notes: 'Undated specification only. Quantities scaled to 64 systems, not confirmed inventory. User-supplied pricing: $652,500 per system, not a vendor rate. Existing rack and cooling design requires revision for 8U air cooling.',
  sections: [{
    title: '8U X14 HGX · 64-system requirement', manufacturer: 'Supermicro',
    per: { quoted: 64, phase: n => n },
    lines: [
      line('SYS-822GS-NB3RT', '8U X14 HGX B300 air-cooled server', 1, 652500, { gpu_node: 1 }, {
        notes: '8 OSFP 800GbE, 2 RJ45 10GbE, 1 dedicated 1GbE BMC. 32 DIMM slots, 16 populated. User-supplied price.',
      }),
      line('GPU-NVHGX-B300-NVL8', 'NVIDIA Blackwell HGX B300 NVL8, 8 GPUs', 1, null, { gpu_baseboard: 1 }),
      line('P4X-GNR6767P-SRV5F-XCC', 'Intel Xeon 6767P 64-core 350W', 2, null, { node_cpu: 1 }),
      line('MEM-DR512L-CL01-ER64', '128GB DDR5-6400 ECC RDIMM', 16, null, { node_memory: 1 }),
      line('HDS-IEN0-SB5PHU7X038T', 'Solidigm D7-PS1010 3.84TB PCIe 5 E1.S NVMe', 8, null, { node_nvme: 1 }),
      line('HDS-SMN0-MZ1L21T9HCLSA7', 'Samsung PM9A3 1.92TB PCIe 4 M.2 NVMe', 2, null, { node_boot_drive: 1 }),
      line('AOM-TPM-9672V-P', 'TPM 2.0 10-pin SPI', 1, null),
      line('GPU-NVDPU-BA3240-C-C', 'NVIDIA BlueField-3 B3240 P-Series single-slot', 1, null, { node_frontend_nic: 1 }),
      line('CBL-PWEX-1174-35', 'MicroHi to PCIe internal power cable, 35cm', 1, null),
      line('MCP-310-80703-0B', 'GP807 BF3 Mylar air block set', 1, null),
    ],
  }],
};
