/*
  Sneakers: the New England power grid, at the Department of Energy.

  The film's drawn screen: a panel of nodes to check, the map and its
  feeders, and buttons along the bottom.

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
    const box = { x: 228, y: 146, width: 550, height: 374 };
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

    // the lines: a maze of them, on land only
    const random = seeded(1992);
    let maze = "";
    for (let i = 0; i < 620; i++) {
      let x = box.x + random() * box.width;
      let y = box.y + random() * box.height;
      maze += `M${x.toFixed(0)} ${y.toFixed(0)}`;
      let across = random() < 0.5;
      for (let leg = 0; leg < 2 + Math.floor(random() * 3); leg++) {
        const run = (6 + random() * 22) * (random() < 0.5 ? -1 : 1);
        if (across) x += run;
        else y += run;
        maze += `${across ? "H" : "V"}${(across ? x : y).toFixed(0)}`;
        across = !across;
      }
    }
    inside.append(svg("path", { class: "maze", d: maze, "clip-path": "url(#grid-land)" }));
    for (const d of shapes) inside.append(svg("path", { class: "coast", d }));
    for (const river of NEW_ENGLAND.rivers) inside.append(svg("path", { class: "coast", d: pathOf(river, project) }));
    for (const border of NEW_ENGLAND.borders) inside.append(svg("path", { class: "border", d: pathOf(border, project) }));

    // the feeders, square-cornered, between the nodes
    const at = GRID_NODES.map(([, place]) => place && project(place));
    for (const [a, b] of FEEDERS) inside.append(svg("path", { class: "feeder", d: `M${at[a][0]} ${at[a][1]} H${at[b][0]} V${at[b][1]}` }));
    const dots = at.map((point) => point && svg("rect", { class: "node", x: point[0] - 4, y: point[1] - 4, width: 8, height: 8 }));
    inside.append(...dots.filter(Boolean));
    map.append(inside, svg("rect", { class: "frame", ...box }));

    // the panel of nodes, each a checkbox
    const panel = svg("g", { class: "panel" });
    panel.append(svg("rect", { class: "frame", x: 22, y: 146, width: 192, height: 374, rx: 3 }), svg("rect", { class: "frame thin", x: 28, y: 152, width: 180, height: 362, rx: 2 }));
    GRID_NODES.forEach(([name], i) => {
      const y = 182 + i * 34;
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

    art.append(map, panel, buttons);
    onAct(art, (act, node) => gridAct(act, node));
    return art;
  }

  function gridAct(act, node) {
    if (act.startsWith("node ")) {
      const on = node.getAttribute("aria-checked") !== "true";
      node.setAttribute("aria-checked", String(on));
      node.dot?.classList.toggle("picked", on);
      if (on) desk.objected(act, () => node.setAttribute("aria-checked", "false"));
      return;
    }
    if (act === "EXIT") return desk.hangUp();
    if (!desk.objected(act)) desk.beep();
  }

  return {
    cipher: desk.stream,
    decode: (call) => desk.picture(call, drawGrid()),
  };
};
