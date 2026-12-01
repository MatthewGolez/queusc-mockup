/* QueuSC icon set: original drawings on a 24 grid, 1.8 stroke, round caps.
   Each icon is a list of [element, attributes]. `duo: true` marks the soft tinted fill behind the line work. */

export const ICONS = {
  home: [
    ["path", { duo: true, d: "M5 9.6 12 4l7 5.6V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19z" }],
    ["path", { d: "M3 11 12 3.8 21 11" }],
    ["path", { d: "M5 9.6V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9.6" }],
    ["path", { d: "M9.5 20.5v-4.3a2.5 2.5 0 0 1 5 0v4.3" }]
  ],
  list: [
    ["rect", { duo: true, x: 5, y: 4.5, width: 14, height: 16.5, rx: 2 }],
    ["rect", { x: 5, y: 4.5, width: 14, height: 16.5, rx: 2 }],
    ["rect", { x: 9, y: 2.8, width: 6, height: 3.4, rx: 1.2 }],
    ["path", { d: "M8.3 11.2l1.5 1.5 2.6-2.6M14.2 11.6h2" }],
    ["path", { d: "M8.3 16.2l1.5 1.5 2.6-2.6M14.2 16.6h2" }]
  ],
  cal: [
    ["path", { duo: true, d: "M3.5 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v3h-17z" }],
    ["rect", { x: 3.5, y: 5, width: 17, height: 15.5, rx: 2 }],
    ["path", { d: "M3.5 10h17M8 3v4M16 3v4" }],
    ["rect", { x: 7, y: 13.3, width: 3.6, height: 3.6, rx: 0.9, fill: "currentColor", stroke: "none" }]
  ],
  wallet: [
    ["rect", { duo: true, x: 3, y: 6.5, width: 18, height: 14, rx: 2.5 }],
    ["rect", { x: 3, y: 6.5, width: 18, height: 14, rx: 2.5 }],
    ["path", { d: "M6 6.5 15.4 3.7a1.5 1.5 0 0 1 1.9 1.1l.4 1.7" }],
    ["path", { d: "M21 11h-4.5a2.5 2.5 0 0 0 0 5H21" }],
    ["circle", { cx: 16.6, cy: 13.5, r: 0.9, fill: "currentColor", stroke: "none" }]
  ],
  book: [
    ["path", { duo: true, d: "M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" }],
    ["path", { d: "M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" }],
    ["path", { d: "M12 6.5V20" }]
  ],
  cap: [
    ["path", { duo: true, d: "M2.5 9.5 12 5l9.5 4.5L12 14z" }],
    ["path", { d: "M2.5 9.5 12 5l9.5 4.5L12 14z" }],
    ["path", { d: "M6.5 11.6v4.2c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.2" }],
    ["path", { d: "M21.5 9.5v5" }]
  ],
  users: [
    ["path", { duo: true, d: "M3.5 20c0-3.2 2.5-5.6 5.5-5.6s5.5 2.4 5.5 5.6z" }],
    ["circle", { cx: 9, cy: 8.4, r: 3.2 }],
    ["path", { d: "M3.5 20c0-3.2 2.5-5.6 5.5-5.6s5.5 2.4 5.5 5.6" }],
    ["path", { d: "M15.2 5.4a3 3 0 0 1 0 5.9" }],
    ["path", { d: "M17 14.7c2.1.6 3.5 2.6 3.5 5.3" }]
  ],
  hall: [
    ["path", { duo: true, d: "M3 9.2 12 4l9 5.2z" }],
    ["path", { d: "M3 9.2 12 4l9 5.2z" }],
    ["path", { d: "M6 11.5v6.2M10 11.5v6.2M14 11.5v6.2M18 11.5v6.2" }],
    ["path", { d: "M4.5 17.7h15M3 20.5h18" }]
  ],
  receipt: [
    ["path", { duo: true, d: "M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" }],
    ["path", { d: "M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" }],
    ["path", { d: "M9 8h6M9 11.5h6M9 15h3.5" }]
  ],
  blocks: [
    ["rect", { duo: true, x: 13, y: 13, width: 7, height: 7, rx: 1.6 }],
    ["rect", { x: 4, y: 4, width: 7, height: 7, rx: 1.6 }],
    ["rect", { x: 13, y: 4, width: 7, height: 7, rx: 1.6 }],
    ["rect", { x: 4, y: 13, width: 7, height: 7, rx: 1.6 }],
    ["rect", { x: 13, y: 13, width: 7, height: 7, rx: 1.6 }]
  ],
  door: [
    ["path", { duo: true, d: "M6.5 20.5V5a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 17.5 5v15.5z" }],
    ["path", { d: "M6.5 20.5V5a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 17.5 5v15.5" }],
    ["path", { d: "M3.5 20.5h17" }],
    ["circle", { cx: 14.5, cy: 12.5, r: 1, fill: "currentColor", stroke: "none" }]
  ],
  hourglass: [
    ["path", { duo: true, d: "M8.4 19c.7-1.9 3.6-3.2 3.6-3.2s2.9 1.3 3.6 3.2z" }],
    ["path", { d: "M6.5 3.5h11M6.5 20.5h11" }],
    ["path", { d: "M8 3.5v2.3c0 2.3 4 4 4 6.2s-4 3.9-4 6.2v2.3M16 3.5v2.3c0 2.3-4 4-4 6.2s4 3.9 4 6.2v2.3" }]
  ],
  sliders: [
    ["circle", { duo: true, cx: 15, cy: 7, r: 2.2 }],
    ["circle", { duo: true, cx: 9, cy: 12, r: 2.2 }],
    ["circle", { duo: true, cx: 16, cy: 17, r: 2.2 }],
    ["path", { d: "M3.5 7h9.3M17.2 7h3.3M3.5 12h3.3M11.2 12h9.3M3.5 17h10.3M18.2 17h2.3" }],
    ["circle", { cx: 15, cy: 7, r: 2.2 }],
    ["circle", { cx: 9, cy: 12, r: 2.2 }],
    ["circle", { cx: 16, cy: 17, r: 2.2 }]
  ],
  info: [
    ["circle", { duo: true, cx: 12, cy: 12, r: 8.5 }],
    ["circle", { cx: 12, cy: 12, r: 8.5 }],
    ["path", { d: "M12 11v5.2" }],
    ["circle", { cx: 12, cy: 7.9, r: 1.05, fill: "currentColor", stroke: "none" }]
  ],
  clock: [
    ["circle", { duo: true, cx: 12, cy: 12.5, r: 8.5 }],
    ["circle", { cx: 12, cy: 12.5, r: 8.5 }],
    ["path", { d: "M12 8v4.5l3 1.8" }],
    ["path", { d: "M10 2.8h4" }]
  ],
  lock: [
    ["rect", { duo: true, x: 5, y: 10.5, width: 14, height: 10.5, rx: 2.5 }],
    ["rect", { x: 5, y: 10.5, width: 14, height: 10.5, rx: 2.5 }],
    ["path", { d: "M8 10.5V7.5a4 4 0 0 1 8 0v3" }],
    ["path", { d: "M12 14.6v2.6" }]
  ],
  check: [["path", { d: "M4.5 12.5 9.5 17.5 19.5 6.5", pathLength: 1 }]],
  arrow: [["path", { d: "M4.5 12h15M13.5 6l6 6-6 6" }]],
  download: [
    ["path", { d: "M4.5 15v3.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V15" }],
    ["path", { d: "M12 3.5v11M7.5 10l4.5 4.5 4.5-4.5" }]
  ],
  logout: [
    ["path", { d: "M10 20.5H6.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2H10" }],
    ["path", { d: "M10 12h10M16.5 8l3.5 4-3.5 4" }]
  ]
};

// The tinted fill: same colour as the line, at low opacity.
export const DUO = { fill: "currentColor", stroke: "none", opacity: 0.18 };
