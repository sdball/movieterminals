/*
  Sneakers: the New England power grid, at the Department of Energy.

  The film's drawn screen: a panel of nodes to check, the map and its
  feeders, and buttons along the bottom. In the sandboxes, it all works:

  - STAT SHUT-DOWN takes down the checked nodes. A node's load moves over
    the feeders to its neighbors, and one that ends up over its limit trips,
    and hands its own load on in turn. AREA SUBSTATION drops the load along
    with the node, so nothing moves. REGIONAL NETWORK opens the ties between
    the nodes. SYSTEM SHUTDOWN is all of it.
  - CONTROL FUNCTIONS brings nodes back. An area that went dark draws twice
    its load when it restarts, from its live neighbors; Amherst has hydro,
    and starts alone.
  - POWER CALIBRATE sets how much of its load an area is given. At full
    power nothing restarts after a blackout: turn the areas down, bring them
    back, and turn them up again.
  - REPORTS has the numbers.

  The grid stays as you left it from one call to the next.

  One of the far ends that answer a call. The interface they share is
  described in sneakers.js, under "The far ends".
*/

(window.FarEnds ??= {}).grid = function (desk) {
  "use strict";

  const { svg, label, hot, onAct, seeded, projection, pathOf } = desk;

  // New England, roughly, for the power grid: the coast from New York
  // around to Maine, Long Island and the islands, two rivers, the states
  const NEW_ENGLAND = {
    coast: [[-74.9, 40.4], [-74.0, 40.4], [-74.02, 40.7], [-73.8, 40.82], [-73.68, 40.96], [-73.54, 41.03], [-73.41, 41.08], [-73.18, 41.15], [-72.92, 41.25], [-72.68, 41.27], [-72.36, 41.28], [-72.09, 41.32], [-71.95, 41.33], [-71.86, 41.31], [-71.49, 41.36], [-71.45, 41.45], [-71.43, 41.57], [-71.4, 41.7], [-71.4, 41.82], [-71.36, 41.78], [-71.27, 41.67], [-71.15, 41.7], [-71.2, 41.6], [-71.2, 41.46], [-71.08, 41.5], [-70.92, 41.6], [-70.8, 41.65], [-70.7, 41.75], [-70.62, 41.73], [-70.67, 41.53], [-70.6, 41.55], [-70.28, 41.63], [-70.07, 41.67], [-69.95, 41.67], [-69.93, 41.8], [-69.97, 41.93], [-70.03, 42.02], [-70.15, 42.07], [-70.24, 42.06], [-70.18, 42.03], [-70.08, 41.95], [-70.03, 41.9], [-70.05, 41.77], [-70.2, 41.74], [-70.32, 41.72], [-70.5, 41.77], [-70.62, 41.92], [-70.68, 42.03], [-70.72, 42.2], [-70.8, 42.25], [-70.9, 42.3], [-71.0, 42.27], [-71.05, 42.35], [-70.97, 42.38], [-70.92, 42.43], [-70.87, 42.47], [-70.83, 42.5], [-70.85, 42.55], [-70.66, 42.6], [-70.6, 42.66], [-70.77, 42.7], [-70.8, 42.82], [-70.8, 42.92], [-70.74, 43.0], [-70.73, 43.07], [-70.6, 43.15], [-70.58, 43.25], [-70.45, 43.36], [-70.35, 43.45], [-70.2, 43.56], [-70.24, 43.66], [-70.17, 43.8], [-69.95, 43.85], [-69.82, 43.85], [-69.63, 43.85], [-69.5, 43.84], [-69.35, 43.98], [-69.1, 44.1], [-69.06, 44.2], [-69.0, 44.42], [-68.8, 44.45], [-68.6, 44.4], [-68.3, 44.3], [-68.0, 44.4], [-67.6, 44.5], [-66.9, 44.8]],
    beyond: [[-66.9, 45.5], [-74.9, 45.5]],
    islands: [
      [[-74.0, 40.58], [-73.6, 40.58], [-73.2, 40.63], [-72.8, 40.75], [-72.4, 40.85], [-71.86, 41.07], [-72.1, 41.03], [-72.3, 41.15], [-72.6, 41.0], [-73.0, 40.95], [-73.5, 40.9], [-73.78, 40.8], [-73.95, 40.72]],
      [[-70.83, 41.35], [-70.6, 41.47], [-70.45, 41.4], [-70.6, 41.34]],
      [[-70.25, 41.3], [-70.0, 41.29], [-69.97, 41.25], [-70.15, 41.24]],
    ],
    rivers: [
      [[-74.02, 40.7], [-73.93, 41.0], [-73.95, 41.3], [-73.97, 41.7], [-73.9, 42.0], [-73.8, 42.4], [-73.75, 42.65], [-73.68, 43.0], [-73.6, 43.3], [-73.75, 43.6], [-73.9, 44.0]],
      [[-72.35, 41.28], [-72.6, 41.55], [-72.65, 41.77], [-72.6, 42.1], [-72.58, 42.5], [-72.5, 42.75], [-72.42, 43.15], [-72.3, 43.6], [-72.05, 44.1], [-71.7, 44.5]],
    ],
    borders: [
      [[-73.66, 41.0], [-73.52, 41.1], [-73.48, 41.65], [-73.5, 42.05], [-73.27, 42.75], [-73.25, 43.57], [-73.4, 43.7], [-73.35, 44.5]],
      [[-73.5, 42.05], [-71.8, 42.02], [-71.79, 41.33]],
      [[-71.8, 42.02], [-71.38, 42.02], [-71.38, 41.9], [-71.34, 41.73], [-71.12, 41.5]],
      [[-73.27, 42.75], [-72.46, 42.73], [-71.3, 42.7], [-71.05, 42.84], [-70.82, 42.87]],
      [[-70.7, 43.08], [-70.97, 43.35], [-70.99, 43.8], [-71.08, 44.5]],
    ],
  };

  // the panel's nodes, and where the first seven are
  const GRID_NODES = [
    ["PROVIDENCE NODE", [-71.41, 41.82]], ["MANSFIELD NODE", [-72.23, 41.79]], ["SPRINGFIELD NODE", [-72.59, 42.1]],
    ["AMHERST NODE", [-72.52, 42.37]], ["PORTLAND NODE", [-70.26, 43.66]], ["MANCHESTER NODE", [-71.46, 42.99]],
    ["ALBANY NODE", [-73.76, 42.65]], ["AREA SUBSTATION"], ["REGIONAL NETWORK"], ["SYSTEM SHUTDOWN"],
  ];
  const FEEDERS = [[6, 2], [2, 1], [1, 0], [2, 3], [3, 5], [5, 4], [0, 5]];
  const GRID_BUTTONS = ["REPORTS", "STAT SHUT-DOWN", "POWER CALIBRATE", "CONTROL FUNCTIONS", "EXIT"];

  // ---------- The load on it ----------
  // Megawatts each area uses, and the most each node can carry. They're
  // set so that Portland or Albany can go alone, Springfield takes three
  // others with it, and Manchester takes everything.
  const LOAD = [460, 260, 490, 320, 260, 540, 380];
  const LIMIT = [860, 380, 930, 560, 410, 1000, 510];
  const HYDRO = 3; // Amherst
  const COLD = 2; // how many times its load an area draws when it restarts
  const NODES = LOAD.map((_, i) => i);
  const NAMES = NODES.map((i) => GRID_NODES[i][0].replace(" NODE", ""));
  const NEIGHBORS = NODES.map((i) => FEEDERS.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));

  const grid = {
    up: NODES.map(() => true),
    cal: NODES.map(() => 100),     // percent of its load each area is given
    lost: NODES.map(() => false),  // the area's load is dropped, not moved
    ties: true,                    // the feeders between the nodes are closed
    starting: null,                // the node drawing its cold start
    alert: null,                   // the node about to trip
    busy: false,                   // a shutdown or a restart is under way
    log: [],
    failed: false,                 // a node has been down at some point
  };

  // Boston sits between Providence and Manchester, and loses its lights
  // when both are out
  const [PROVIDENCE, MANCHESTER] = [0, 5];
  desk.world.out = () => grid.up.filter((up) => !up).length;
  desk.world.restored = () => grid.failed && !desk.world.out();
  desk.world.bostonDark = () => !grid.up[PROVIDENCE] && !grid.up[MANCHESTER];

  const using = (i) => (LOAD[i] * grid.cal[i]) / 100;
  const live = (i) => (grid.ties ? NEIGHBORS[i].filter((n) => grid.up[n]) : []);

  // what each node is carrying: its own area, its share of the areas its
  // neighbors lost, and its share of a cold start
  function carrying() {
    const mw = NODES.map(() => 0);
    const share = (i, load) => { for (const n of live(i)) mw[n] += load / live(i).length; };
    for (const i of NODES) {
      if (grid.up[i]) mw[i] += using(i);
      else if (!grid.lost[i]) share(i, using(i));
    }
    if (grid.starting != null) share(grid.starting, COLD * using(grid.starting));
    return mw;
  }

  const percent = (i, mw = carrying()) => Math.round((100 * mw[i]) / LIMIT[i]);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // the line along the bottom of the map, and the log in the reports
  function note(text) {
    const now = new Date();
    grid.log.push(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}  ${text}`);
    if (grid.log.length > 4) grid.log.shift();
    say(text);
  }

  function say(text) {
    if (view) view.message = text;
    render();
  }

  // one thing at a time; it runs to the end even if the line drops
  async function operate(run) {
    if (grid.busy) return desk.beep();
    grid.busy = true;
    try {
      await run();
    } finally {
      grid.busy = false;
      render();
    }
  }

  // nodes over their limit trip, the worst first, until none are
  async function settle() {
    for (;;) {
      for (const i of NODES) if (!grid.up[i] && !live(i).length) grid.lost[i] = true;
      const mw = carrying();
      const over = NODES.filter((i) => grid.up[i] && mw[i] > LIMIT[i]).sort((a, b) => mw[b] / LIMIT[b] - mw[a] / LIMIT[a]);
      if (!over.length) return;
      const [worst] = over;
      grid.alert = worst;
      say(`${NAMES[worst]} NODE AT ${percent(worst, mw)}% OF ITS LIMIT`);
      await wait(1300);
      note(`${NAMES[worst]} NODE TRIPPED: OVERLOAD, ${percent(worst, mw)}%`);
      grid.alert = grid.starting = null;
      grid.up[worst] = false;
      render();
      await wait(900);
    }
  }

  function summary() {
    const up = grid.up.filter(Boolean).length;
    const mw = Math.round(carrying().reduce((sum, n) => sum + n, 0));
    if (!up) return "NO NODES ON LINE. ALL LOAD LOST.";
    if (up === NODES.length && grid.ties && grid.cal.every((cal) => cal === 100)) return "ALL NODES ON LINE AT FULL LOAD.";
    return `${up} OF ${NODES.length} NODES ON LINE, CARRYING ${mw} MW.`;
  }

  const AREA = 7; // the panel's last three: what else goes with the nodes
  const NETWORK = 8;
  const SYSTEM = 9;

  function shutDown(picked) {
    return operate(async () => {
      const all = picked.includes(SYSTEM);
      const drop = all || picked.includes(AREA);
      if (all || picked.includes(NETWORK)) {
        grid.ties = false;
        note("REGIONAL NETWORK: TIES OPEN");
        await wait(700);
      }
      for (const i of NODES) {
        if (!grid.up[i] || !(all || picked.includes(i))) continue;
        grid.up[i] = false;
        grid.failed = true;
        grid.lost[i] = drop;
        if (all) say(`${NAMES[i]} NODE DOWN`);
        else note(`${NAMES[i]} NODE DOWN: ${using(i)} MW ${drop || !live(i).length ? "DROPPED" : "MOVED"}`);
        await wait(all ? 260 : 900);
      }
      await settle();
      if (all) note("SYSTEM SHUTDOWN");
      say(summary());
    });
  }

  function restore(i) {
    if (grid.up[i]) return say(`${NAMES[i]} NODE IS ON LINE.`);
    return operate(async () => {
      if (grid.lost[i] && i !== HYDRO) {
        if (!grid.ties) return say("THE REGIONAL TIES ARE OPEN.");
        if (!live(i).length) return say(`NO POWER AT ${NAMES[i]}. A NEIGHBOR STARTS IT.`);
        grid.starting = i;
        say(`${NAMES[i]} STARTING COLD, DRAWING ${COLD * using(i)} MW`);
        await wait(1500);
        const mw = carrying();
        if (NODES.some((n) => grid.up[n] && mw[n] > LIMIT[n])) {
          await settle();
          return say(`${NAMES[i]} DID NOT START. ${summary()}`);
        }
        grid.starting = null;
      }
      grid.up[i] = true;
      grid.lost[i] = false;
      note(`${NAMES[i]} NODE ON LINE`);
      await wait(700);
      await settle();
      say(summary());
    });
  }

  function closeTies() {
    if (grid.ties) return say("THE REGIONAL TIES ARE CLOSED.");
    return operate(async () => {
      grid.ties = true;
      note("REGIONAL NETWORK: TIES CLOSED");
    });
  }

  function calibrate(i, by) {
    const cal = grid.cal[i] + by;
    if (cal < 40 || cal > 100) return desk.beep();
    return operate(async () => {
      grid.cal[i] = cal;
      say(`${NAMES[i]} CALIBRATED TO ${cal}%: ${using(i)} MW`);
      await settle();
    });
  }

  // ---------- The screen ----------
  // What's drawn on this call; null between calls. One pane at a time is
  // over the map (REPORTS, or the shutdown to confirm), and one of three
  // panels is beside it.

  let view = null;
  const MAP = { x: 228, y: 146, width: 550, height: 374 };
  const ROW = (i) => 182 + i * 34;

  const show = (node, on) => { node.style.display = on ? "" : "none"; };
  const visible = (node) => node.getClientRects().length > 0;

  function drawGrid() {
    const art = svg("svg", { viewBox: "0 0 800 600", class: "grid", role: "group", "aria-label": "U. S. Department of Energy, New England States Power Distribution Grid: emergency shutdown options" });
    art.append(
      svg("rect", { class: "frame", x: 5, y: 5, width: 790, height: 590, rx: 8 }),
      label(400, 50, "U. S. Department of Energy", "title"),
      label(400, 80, "New England States Power Distribution Grid", "subtitle"),
      label(400, 116, "EMERGENCY SHUTDOWN OPTIONS", "alarm"),
      svg("line", { class: "frame", x1: 5, y1: 132, x2: 795, y2: 132 }),
    );

    // the map
    const box = MAP;
    const project = projection({ ...box, west: -74.75, north: 44.3, south: 40.5 });
    const map = svg("g", { class: "map", "aria-hidden": "true" });
    const clip = svg("clipPath", { id: "grid-map" });
    clip.append(svg("rect", box));
    const land = svg("clipPath", { id: "grid-land" });
    const shapes = [pathOf([...NEW_ENGLAND.coast, ...NEW_ENGLAND.beyond], project, true), ...NEW_ENGLAND.islands.map((island) => pathOf(island, project, true))];
    for (const d of shapes) land.append(svg("path", { d }));
    map.append(clip, land);
    const inside = svg("g", { "clip-path": "url(#grid-map)" });
    for (let y = box.y + 8; y < box.y + box.height; y += 12) inside.append(svg("line", { class: "sea", x1: box.x, y1: y, x2: box.x + box.width, y2: y }));
    for (const d of shapes) inside.append(svg("path", { class: "land", d }));

    const at = GRID_NODES.map(([, place]) => place && project(place));

    // the lines: a maze of them, on land only, each the nearest node's
    const random = seeded(1992);
    const mazes = NODES.map(() => "");
    const nearest = (x, y) => NODES.reduce((best, i) => (Math.hypot(at[i][0] - x, at[i][1] - y) < Math.hypot(at[best][0] - x, at[best][1] - y) ? i : best), 0);
    for (let i = 0; i < 620; i++) {
      let x = box.x + random() * box.width;
      let y = box.y + random() * box.height;
      const area = nearest(x, y);
      mazes[area] += `M${x.toFixed(0)} ${y.toFixed(0)}`;
      let across = random() < 0.5;
      for (let leg = 0; leg < 2 + Math.floor(random() * 3); leg++) {
        const run = (6 + random() * 22) * (random() < 0.5 ? -1 : 1);
        if (across) x += run;
        else y += run;
        mazes[area] += `${across ? "H" : "V"}${(across ? x : y).toFixed(0)}`;
        across = !across;
      }
    }
    const areas = mazes.map((d) => svg("path", { class: "maze", d, "clip-path": "url(#grid-land)" }));
    inside.append(...areas);
    for (const d of shapes) inside.append(svg("path", { class: "coast", d }));
    for (const river of NEW_ENGLAND.rivers) inside.append(svg("path", { class: "coast", d: pathOf(river, project) }));
    for (const border of NEW_ENGLAND.borders) inside.append(svg("path", { class: "border", d: pathOf(border, project) }));

    // the feeders, square-cornered, between the nodes
    const feeders = FEEDERS.map(([a, b]) => svg("path", { class: "feeder", d: `M${at[a][0]} ${at[a][1]} H${at[b][0]} V${at[b][1]}` }));
    inside.append(...feeders);
    const dots = at.map((point) => point && svg("rect", { class: "node", x: point[0] - 4, y: point[1] - 4, width: 8, height: 8 }));
    inside.append(...dots.filter(Boolean));
    const meters = NODES.map((i) => label(at[i][0] + 8, at[i][1] + 17, "", "meter"));
    inside.append(...meters);
    map.append(inside, svg("rect", { class: "frame", ...box }));

    // the panel of nodes, each a checkbox
    const frame = svg("g");
    frame.append(svg("rect", { class: "frame", x: 22, y: 146, width: 192, height: 374, rx: 3 }), svg("rect", { class: "frame thin", x: 28, y: 152, width: 180, height: 362, rx: 2 }));
    const panel = svg("g", { class: "panel" });
    GRID_NODES.forEach(([name], i) => {
      const y = ROW(i);
      const row = hot({ role: "checkbox", "aria-checked": "false", "aria-label": name }, `node ${i}`,
        svg("rect", { class: "row", x: 32, y: y - 17, width: 172, height: 26 }),
        svg("rect", { class: "box", x: 38, y: y - 12, width: 14, height: 14 }),
        svg("path", { class: "tick", d: `M40 ${y - 5} l4 4 l7 -9` }),
        label(60, y, name, "label"));
      row.dot = dots[i];
      panel.append(row);
    });

    // the buttons along the bottom
    const buttons = svg("g", { class: "buttons" });
    const widths = [118, 156, 158, 186, 120];
    let x = 22;
    GRID_BUTTONS.forEach((name, i) => {
      buttons.append(hot({ "aria-label": name }, name, svg("rect", { x, y: 532, width: widths[i] - 8, height: 46, rx: 4 }), label(x + (widths[i] - 8) / 2, 561, name, "button-label")));
      x += widths[i];
    });

    // a line of the far end's own along the bottom of the map
    const message = svg("g", { class: "message", role: "status" });
    const words = label(box.x + 10, box.y + box.height - 9, "", "");
    message.append(svg("rect", { x: box.x + 1.5, y: box.y + box.height - 28, width: box.width - 3, height: 26.5 }), words);

    const panels = { nodes: panel, control: controlPanel(), calibrate: calibratePanel() };
    const pane = svg("g", { class: "pane" });
    art.append(map, frame, ...Object.values(panels), pane, message, buttons);
    view = { art, areas, feeders, dots, meters, panels, pane, message: "", words, strip: message, open: "nodes" };
    onAct(art, gridAct);
    art.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !back()) return;
      e.preventDefault();
      e.stopPropagation();
    });
    render();
    return art;
  }

  // a row of a panel to click, with room on the right for how it stands
  function row(i, name, act) {
    const y = ROW(i);
    const value = label(198, y, "", "value");
    const node = hot({ "aria-label": name }, act, svg("rect", { class: "row", x: 32, y: y - 17, width: 172, height: 26 }), label(38, y, name, "label"), value);
    return Object.assign(node, { value });
  }

  function controlPanel() {
    const panel = svg("g", { class: "panel" });
    panel.rows = NODES.map((i) => row(i, NAMES[i], `restore ${i}`));
    panel.ties = row(NODES.length, "REGIONAL TIES", "ties");
    panel.append(...panel.rows, panel.ties, row(SYSTEM, "RETURN", "return"));
    return panel;
  }

  function calibratePanel() {
    const panel = svg("g", { class: "panel" });
    const key = (i, x, sign, by) => hot({ "aria-label": `${NAMES[i]} ${by > 0 ? "up" : "down"}` }, `cal ${i} ${by}`,
      // a bigger target than it looks: the whole row, the percentage included
      svg("rect", { class: "hit", x: by > 0 ? 185 : 128, y: ROW(i) - 22, width: by > 0 ? 26 : 57, height: 34 }),
      svg("rect", { class: "key", x, y: ROW(i) - 16, width: 18, height: 22, rx: 2 }), label(x + 9, ROW(i), sign, "key-label"));
    panel.values = NODES.map((i) => label(161, ROW(i), "", "value"));
    for (const i of NODES) panel.append(label(38, ROW(i), NAMES[i], "label"), panel.values[i], key(i, 166, "-", -20), key(i, 186, "+", 20));
    panel.append(row(SYSTEM, "RETURN", "return"));
    return panel;
  }

  // draw the grid as it stands
  function render() {
    if (!view) return;
    const mw = carrying();
    const usual = grid.ties && !grid.busy && NODES.every((i) => grid.up[i] && grid.cal[i] === 100);
    for (const i of NODES) {
      const up = grid.up[i];
      view.areas[i].classList.toggle("out", !up);
      view.areas[i].style.opacity = up ? 0.3 + (0.7 * (grid.cal[i] - 30)) / 70 : "";
      view.dots[i].classList.toggle("out", !up);
      view.dots[i].classList.toggle("alert", grid.alert === i);
      view.meters[i].textContent = up && !(usual && view.open === "nodes") ? `${percent(i, mw)}%` : "";
      view.meters[i].classList.toggle("over", mw[i] > LIMIT[i]);
      const { control, calibrate: cal } = view.panels;
      const state = up ? "ON LINE" : grid.starting === i ? "STARTING" : "DOWN";
      control.rows[i].value.textContent = state;
      control.rows[i].classList.toggle("out", !up);
      control.rows[i].setAttribute("aria-label", `${NAMES[i]}: ${state}`);
      cal.values[i].textContent = `${grid.cal[i]}%`;
      cal.values[i].classList.toggle("out", !up);
    }
    const ties = grid.ties ? "CLOSED" : "OPEN";
    view.panels.control.ties.value.textContent = ties;
    view.panels.control.ties.classList.toggle("out", !grid.ties);
    view.panels.control.ties.setAttribute("aria-label", `REGIONAL TIES: ${ties}`);
    FEEDERS.forEach(([a, b], n) => view.feeders[n].classList.toggle("out", !grid.ties || !grid.up[a] || !grid.up[b]));
    for (const [name, panel] of Object.entries(view.panels)) show(panel, name === view.open);
    view.words.textContent = view.message;
    show(view.strip, view.message !== "");
    if (view.report) report();
  }

  // something over the map: lines of [x, y, text, class], and what to click
  function pane(className, lines, ...choices) {
    const { x, y, width, height } = MAP;
    view.pane.replaceChildren(
      svg("rect", { class: `sheet ${className}`, x, y, width, height }),
      ...lines.map(([dx, dy, text, kind = "line"]) => label(x + dx, y + dy, text, kind)),
      ...choices,
    );
  }

  function choice(x, name, act) {
    return hot({ "aria-label": name, class: "hot choice" }, act,
      svg("rect", { x: MAP.x + x, y: MAP.y + 296, width: 120, height: 36, rx: 4 }), label(MAP.x + x + 60, MAP.y + 320, name, "button-label"));
  }

  // the keyboard follows what opened, if it was on the screen and not the
  // command line
  function follow(within) {
    if (!view.art.contains(document.activeElement)) return;
    [...within.querySelectorAll("[data-act]")].find(visible)?.focus();
  }

  function closePane() {
    view.pane.replaceChildren();
    view.report = view.picked = null;
  }

  function open(panel) {
    closePane();
    view.open = panel;
    view.message = "";
    render();
    follow(view.panels[panel]);
  }

  const COLUMNS = [["LOAD", 170], ["LIMIT", 230], ["CARRYING", 312], ["CALIBRATED", 412], ["COLD START", 520]];

  function report() {
    const mw = carrying();
    const cells = (y, values, kind) => values.map((text, n) => [COLUMNS[n][1], y, text, `${kind} end`]);
    const lines = [[20, 30, "NODE", "heading"], ...cells(30, COLUMNS.map(([name]) => name), "heading")];
    for (const i of NODES) {
      const y = 54 + i * 20;
      lines.push([20, y, NAMES[i], grid.up[i] ? "line" : "line out"],
        ...cells(y, [LOAD[i], LIMIT[i], grid.up[i] ? `${Math.round(mw[i])}` : "DOWN", `${grid.cal[i]}%`, i === HYDRO ? "HYDRO" : COLD * using(i)], grid.up[i] ? "line" : "line out"));
    }
    lines.push(
      [20, 208, "MEGAWATTS. OVER ITS LIMIT, A NODE TRIPS.", "fine"],
      [20, 226, "COLD START: WHAT A DARK AREA DRAWS FROM ITS LIVE NEIGHBORS.", "fine"],
      [20, 244, "HYDRO STARTS ALONE.", "fine"],
      ...grid.log.map((text, n) => [20, 276 + n * 18, text, "line"]),
    );
    const focused = view.pane.contains(document.activeElement);
    pane("report", lines, hot({ "aria-label": "RETURN", class: "hot choice" }, "return",
      svg("rect", { x: MAP.x + 440, y: MAP.y + 208, width: 90, height: 34, rx: 4 }), label(MAP.x + 485, MAP.y + 231, "RETURN", "button-label")));
    if (focused) view.pane.querySelector("[data-act]").focus();
  }

  const picked = () => GRID_NODES.flatMap(([name], i) => (view.panels.nodes.children[i].getAttribute("aria-checked") === "true" ? [i] : []));

  function check(node, on) {
    node.setAttribute("aria-checked", String(on));
    node.dot?.classList.toggle("picked", on);
  }

  function confirmShutDown() {
    const rows = picked();
    const nodes = rows.filter((i) => i < AREA && grid.up[i]);
    if (view.open !== "nodes") open("nodes");
    else closePane();
    if (!rows.length) return say("CHECK WHAT TO SHUT DOWN FIRST.");
    const something = nodes.length || (rows.includes(NETWORK) && grid.ties) || (rows.includes(SYSTEM) && (grid.ties || grid.up.includes(true)));
    if (!something) return say(rows.every((i) => i === AREA) ? "CHECK THE NODES THE SUBSTATIONS ARE ON." : "THAT IS ALREADY DOWN.");
    view.message = "";
    view.picked = rows;
    pane("warning", [
      [275, 46, "EMERGENCY SHUTDOWN", "alarm"],
      ...rows.map((i, n) => [275, 82 + n * 20, GRID_NODES[i][0], "line middle"]),
    ], choice(145, "CONFIRM", "confirm"), choice(285, "CANCEL", "return"));
    render();
    follow(view.pane);
  }

  // close what's open over the map or beside it; false if nothing was
  function back() {
    if (!view) return false;
    const was = view.report ? 0 : view.picked ? 1 : { calibrate: 2, control: 3 }[view.open];
    if (was == null) return false;
    const inside = view.art.contains(document.activeElement);
    open(view.report || view.picked ? view.open : "nodes");
    if (inside) view.art.querySelector(`[data-act="${GRID_BUTTONS[was]}"]`).focus();
    return true;
  }

  function gridAct(act, node) {
    if (act.startsWith("node ")) {
      const on = node.getAttribute("aria-checked") !== "true";
      check(node, on);
      if (on) desk.objected(act, () => node.setAttribute("aria-checked", "false"));
      return;
    }
    if (act === "EXIT") return desk.hangUp();
    if (desk.objected(act)) return;
    const [what, i, by] = act.split(" ");
    if (act === "REPORTS") {
      if (view.report) return back();
      closePane();
      view.report = true;
      render();
      follow(view.pane);
    } else if (act === "STAT SHUT-DOWN") grid.busy ? desk.beep() : confirmShutDown();
    else if (act === "POWER CALIBRATE") open(view.open === "calibrate" && !view.report ? "nodes" : "calibrate");
    else if (act === "CONTROL FUNCTIONS") open(view.open === "control" && !view.report ? "nodes" : "control");
    else if (act === "return") back();
    else if (act === "confirm") {
      const rows = view.picked;
      back();
      for (const n of rows) check(view.panels.nodes.children[n], false);
      shutDown(rows);
    } else if (what === "restore") restore(+i);
    else if (what === "ties") closeTies();
    else if (what === "cal") calibrate(+i, +by);
  }

  // typed, the name of anything on the screen works it, if it's plain which
  function line(call, text) {
    if (["back", "return", "cancel"].includes(text)) return back();
    if (text.length < 3) return false;
    const name = (node) => node.getAttribute("aria-label").toLowerCase().replace(/[^a-z ]/g, "");
    const matches = [...view.art.querySelectorAll("[data-act]")].filter((node) => visible(node) && name(node).startsWith(text.replace(/[^a-z ]/g, "")));
    if (matches.length !== 1) return false;
    gridAct(matches[0].dataset.act, matches[0]);
    return true;
  }

  return {
    cipher: desk.stream,
    decode: (call) => desk.picture(call, drawGrid()),
    line,
    back,
    close: () => { view = null; },
  };
};
