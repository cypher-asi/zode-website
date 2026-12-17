// The reference is a capacity benchmark, NOT a purchasable 100 A part.
const pdu = (slot_id, location, quantity) => ({
  slot_id, quantity, quote_item_id: null, part_number: null, manufacturer: null,
  description: `${location} · custom 100 A 208 V three-phase PDU · budget estimate`,
  unit_usd: 6150,
  url: 'https://www.server-rack-online.com/stv-4526d/',
  notes: 'Budget only: $3,688 reference × 100/60, rounded to $6,150. Not a vendor SKU or quote. Include matched feed connection; confirm form factor, outlet schedule and branch protection.',
});

export const power32 = ['rack_pdu_a', 'rack_pdu_b'].flatMap(feed => [
  pdu(feed, 'Compute horizontal 2U', 4 * 3),
  pdu(feed, 'Compute rear 0U', 4 * 2),
  pdu(feed, 'Network vertical 0U', 2 * 3),
]);

export const switchCords = {
  slot_id: 'storage_switch_power_cord', quantity: 4 * 4, unit_usd: 10.30,
  quote_item_id: null, part_number: null, manufacturer: null,
  description: 'Front-end switch power cord · four per SN5610',
  notes: 'Separate allowance requested for all 16 cords. Check for overlap with the switch bundle before purchase.',
  url: null,
};
