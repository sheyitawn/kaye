// Figures worth redrawing as something to work with, and the widget that does it.
const plan = {
  plot: 'AM F1.15 F2.6 F2.8 F2.9 F2.11 F2.12 F2.14 F5.3 F5.5 F5.9 F6.5 F6.9 F6.11 F7.6 F7.8 F7.9 F8.6 F9.12 F9.13 F9.14 F9.15 F9.17 F10.3 F10.5 F10.11 F10.12 F10.13 F11.2 F11.7 F11.10 F11.13; GE F1.23 F1.24 F3.5 F3.6 F3.7 F4.3 F4.4 F4.5 F4.6 F4.8 F4.14 F4.15 F4.16 F4.17 F4.22 F8.7 F9.8 F11.1 F11.9; WI F10.2 F10.3 F10.5 F10.7',
  'block-diagram': 'AM F1.1 F1.3 F1.4 F1.11 F1.13 F2.1 F2.5 F2.7 F2.10 F7.5 F8.1 F8.5 F8.7 F8.11 F9.1 F9.6 F9.7 F9.8 F10.1 F11.1 F11.3 F11.11; TH F2.1; FD F3.4; IN F3.1',
  'gaussian-update': 'TH F3.2; BF F2.6 F4.10 F4.11; FD F1.4',
  belief: 'TH F1.1 F2.2 F4.1 F4.2 F4.3 F5.3 F5.4 F7.4 F8.11 F8.16; FD F5.7',
  'vessel-frame': 'AM F3.17 F8.13; TH F5.1 F5.7; BF F6.2; FD F2.1',
  boxes: 'GE F12.24 F12.25',
  'conv-grid': 'GE F12.3 F12.4 F12.5 F12.7 F12.8 F12.9',
  flow: 'AM F1.16; GE F2.2 F5.1 F9.7; FD F1.6',
}
export const essential = {}
for (const w in plan) for (const part of plan[w].split(';')) { const [k, ...f] = part.trim().split(/\s+/); for (const id of f) essential[`${k} ${id}`] = w }
