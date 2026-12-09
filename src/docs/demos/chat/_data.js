// Sample conversations for the Chat demos. Times are relative to now, so the day dividers always read
// "Yesterday" / "Today".
const m = 6e4;
const h = 36e5;

export const ME = 'Admin Demo';

export const now = () => Date.now();

/** A buyer talking with a supplier about a quotation. */
export function vendorThread(t = Date.now()) {
  return [
    { key: 'v1', author: 'Rina Wati', content: 'Good morning, could you send the updated quotation for the office chairs?', time: t - 26 * h },
    { key: 'v2', author: ME, content: 'Sure, give me a moment.', time: t - 26 * h + 3 * m, status: 'read' },
    {
      key: 'v3',
      author: ME,
      content: 'Here it is. The price stays the same, delivery is 7 working days.',
      time: t - 26 * h + 9 * m,
      status: 'read',
      attachments: [{ name: 'quotation-office-chairs.pdf', size: '184 KB' }],
    },
    { key: 'v4', author: 'Rina Wati', content: 'Thanks! Could the delivery be split into two batches?', time: t - 25 * h, replyTo: 'v3' },
    { key: 'v5', type: 'system', content: 'Rina Wati added Budi Santoso', time: t - 3 * h },
    { key: 'v6', author: 'Budi Santoso', content: 'Hi, I handle the warehouse side. First batch on Monday works for us.', time: t - 3 * h + 2 * m },
    {
      key: 'v7',
      author: 'Budi Santoso',
      content: 'Photo of the unloading bay, for the truck size:',
      time: t - 3 * h + 3 * m,
      attachments: [{ name: 'unloading-bay.svg', thumb: BAY }],
    },
    { key: 'v8', author: ME, content: 'Noted, we will send a small truck. Schedule details: https://example.com/delivery/PO-2026-0153', time: t - 2 * h, status: 'delivered' },
  ];
}

/** A plain drawing used as a "photo" so the demo needs no image files. */
const BAY = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="#cbd5e1"/><rect x="20" y="40" width="180" height="120" fill="#94a3b8"/><rect x="40" y="60" width="60" height="100" fill="#64748b"/><rect x="120" y="60" width="60" height="100" fill="#64748b"/><rect x="220" y="100" width="80" height="60" rx="6" fill="#f59e0b"/><circle cx="240" cy="162" r="10" fill="#334155"/><circle cx="285" cy="162" r="10" fill="#334155"/></svg>'
)}`;

/** Canned answers the demos "receive" after you send something. */
export const ANSWERS = ['Noted, thank you.', 'Okay, I will check with the team and get back to you.', 'Great, see you on Monday.', 'Could you send the PO number as well?'];
