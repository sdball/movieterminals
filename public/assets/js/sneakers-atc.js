/*
  Sneakers: Bay Area air traffic control.

  The film's radar scope: the shores, the fixes and airways, three
  aircraft creeping along, and the flight strips down the side.

  One of the far ends that answer a call. The interface they share is
  described in sneakers.js, under "The far ends".
*/

(window.FarEnds ??= {}).atc = function (desk) {
  "use strict";

  const { svg, label, projection, pathOf, reduceMotion } = desk;

  // the Bay Area for air traffic control: the shores, and the fixes and
  // airways on the film's scope
  const BAY = {
    shores: [
      [[-122.85, 37.95], [-122.69, 37.9], [-122.58, 37.86], [-122.53, 37.815], [-122.48, 37.83], [-122.48, 37.86], [-122.5, 37.88], [-122.45, 37.87], [-122.47, 37.91], [-122.48, 37.94], [-122.48, 37.97], [-122.5, 38.02], [-122.45, 38.08], [-122.35, 38.1], [-122.25, 38.06], [-122.22, 38.06], [-122.1, 38.05], [-121.95, 38.05], [-121.8, 38.06]],
      [[-122.22, 38.04], [-122.3, 38.01], [-122.35, 37.97], [-122.39, 37.91], [-122.33, 37.9], [-122.31, 37.87], [-122.3, 37.83], [-122.3, 37.8], [-122.28, 37.77], [-122.24, 37.75], [-122.22, 37.71], [-122.19, 37.69], [-122.15, 37.63], [-122.12, 37.58], [-122.06, 37.52], [-122.0, 37.47], [-121.97, 37.43], [-122.02, 37.42], [-122.05, 37.43], [-122.11, 37.46], [-122.15, 37.48], [-122.2, 37.52], [-122.25, 37.56], [-122.3, 37.58], [-122.35, 37.6], [-122.37, 37.62], [-122.38, 37.66], [-122.39, 37.69], [-122.36, 37.72], [-122.38, 37.76], [-122.39, 37.79], [-122.41, 37.81], [-122.45, 37.81], [-122.48, 37.81], [-122.51, 37.78], [-122.51, 37.73], [-122.5, 37.68], [-122.5, 37.6], [-122.52, 37.55], [-122.47, 37.49], [-122.45, 37.45], [-122.41, 37.37], [-122.41, 37.27], [-122.33, 37.15]],
    ],
    fixes: {
      SFO: [-122.375, 37.619], OAK: [-122.221, 37.721], SJC: [-121.929, 37.363], SUNOL: [-121.89, 37.59], ALTAM: [-121.71, 37.76],
      OSI: [-122.27, 37.39], SUTRO: [-122.45, 37.755], BERKS: [-122.27, 37.88], COLLI: [-122.3, 38.12], SALAD: [-121.98, 37.97],
      DECOT: [-122.05, 37.66], IMPLY: [-121.82, 37.68], MABRY: [-121.75, 37.5], MISON: [-121.84, 37.45], FAITH: [-121.76, 37.3],
      BRIJJ: [-122.17, 37.5], SEEMS: [-122.68, 37.33], GOBBS: [-122.74, 37.72], COMMO: [-122.52, 37.98],
    },
    airways: [
      ["V87", "COMMO", "BERKS", "OAK", "DECOT", "MABRY"], ["V107", "GOBBS", "SUTRO", "SFO", "BRIJJ", "MISON", "FAITH"], ["V109", "SALAD", "ALTAM"],
      ["V195", "OAK", "SUNOL"], ["V334", "SUNOL", "IMPLY", "ALTAM"], ["V27", "SEEMS", "OSI", "SJC"], ["V6", "COLLI", "SALAD"],
    ],
  };

  // the flight strips down the side, as the film has them
  const STRIPS = [
    [["5:36", "110"], ["T/O SFO MABRY", "Ctr"]],
    [["DAL27", "L24"], ["ACTIVE"]],
    [["7:06", "70"], ["T/O OAK SUNOL", "Ctr"]],
    [["N9249N", "737"], ["ACTIVE"]],
    [["7:12", "120"], ["ALTAM SUNOL", "SJC Twr"]],
    [["N92IN", "V1730"], ["ACTIVE"]],
    [["8:18", "90"], ["T/O SJC SUNOL", "ALTAM Ctr"]],
  ];

  const STRIP_X = 580; // where the scope ends and the strips begin

  // targets, their data blocks, and where they're headed each sweep
  const PLANES = [
    { tag: "DAL27", alt: "100 21", x: 500, y: 430, dx: -3, dy: -2, color: "green" },
    { tag: "N9249N", alt: "100 18", x: 300, y: 515, dx: 2, dy: -3, color: "white" },
    { tag: "N92IN", alt: "120 25", x: 470, y: 250, dx: 3, dy: 1, color: "green" },
  ];

  function drawAtc(call) {
    const art = svg("svg", { viewBox: "0 0 800 600", class: "atc", role: "img", "aria-label": "Air traffic control radar: the San Francisco Bay, its fixes and airways, three aircraft, and the flight strips" });
    const project = projection({ x: 0, y: 0, width: 600, height: 600, west: -122.8, north: 38.15, south: 37.15 });
    const scope = svg("g");
    const clip = svg("clipPath", { id: "atc-scope" });
    clip.append(svg("rect", { x: 0, y: 0, width: STRIP_X, height: 600 }));
    scope.append(clip);
    const inside = svg("g", { "clip-path": "url(#atc-scope)" });
    const [cx, cy] = project(BAY.fixes.SFO);
    for (let r = 90; r <= 450; r += 90) inside.append(svg("circle", { class: "ring", cx, cy, r }));
    inside.append(
      svg("path", { class: "boundary", d: "M60 70 L240 0" }),
      svg("path", { class: "boundary", d: "M110 170 Q150 400 215 600" }),
      svg("path", { class: "boundary", d: "M490 8 Q548 300 572 560 L505 600" }),
    );
    for (const [name, ...fixes] of BAY.airways) {
      const points = fixes.map((fix) => project(BAY.fixes[fix]));
      inside.append(svg("path", { class: "airway", d: points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") }));
      // the airway's name a third of the way along its first leg
      const [[ax, ay], [bx, by]] = points;
      inside.append(label(ax + (bx - ax) * 0.35 + 6, ay + (by - ay) * 0.35 - 6, name, "victor"));
    }
    for (const shore of BAY.shores) inside.append(svg("path", { class: "coast", d: pathOf(shore, project) }));
    for (const [name, place] of Object.entries(BAY.fixes)) {
      const [x, y] = project(place);
      inside.append(svg("path", { class: "fix", d: `M${x} ${y - 4} L${x + 4} ${y + 3} L${x - 4} ${y + 3} Z` }), label(x + 7, y - 6, name, "fix-name"));
    }
    call.planes = PLANES.map((plane) => {
      const g = svg("g", { class: `plane ${plane.color}` });
      g.append(
        svg("path", { class: "blip", d: "M-5 0 H5 M0 -5 V5" }),
        svg("line", { class: "leader", x1: 6, y1: -4, x2: 18, y2: -14 }),
        label(20, -20, plane.tag, ""), label(20, 2, plane.alt, ""),
      );
      inside.append(g);
      return { ...plane, g };
    });
    scope.append(inside);

    // the strips down the right, as the film has them: big type nearly
    // filling each one, the split further over on the ACTIVE ones (for the
    // callsigns), and the column empty below the last
    const strips = svg("g", { class: "strips" });
    strips.append(svg("rect", { class: "column", x: STRIP_X, y: 4, width: 796 - STRIP_X, height: 592 }));
    const left = STRIP_X + 5;
    const right = 791;
    STRIPS.forEach(([[top, bottom], route], i) => {
      const y = 8 + i * 74;
      const split = left + (route.length === 1 ? 90 : 60);
      strips.append(
        svg("rect", { class: "strip", x: left, y, width: right - left, height: 70 }),
        svg("line", { class: "split", x1: split, y1: y, x2: split, y2: y + 70 }),
        label((left + split) / 2, y + 31, top, "", { "text-anchor": "middle" }),
        label((left + split) / 2, y + 60, bottom, "", { "text-anchor": "middle" }),
      );
      if (route.length === 1) strips.append(label((split + right) / 2, y + 45, route[0], "", { "text-anchor": "middle" }));
      else strips.append(label(split + 5, y + 31, route[0], ""), label(split + 5, y + 60, route[1], ""));
    });
    art.append(scope, strips);
    placePlanes(call);
    return art;
  }

  function placePlanes(call) {
    for (const plane of call.planes) plane.g.setAttribute("transform", `translate(${plane.x} ${plane.y})`);
  }

  // the scope updates each sweep
  function sweep(call) {
    if (reduceMotion.matches) return;
    call.sweep = setInterval(() => {
      for (const plane of call.planes) Object.assign(plane, { x: plane.x + plane.dx, y: plane.y + plane.dy });
      placePlanes(call);
    }, 4000);
  }

  return {
    cipher: desk.stream,
    async decode(call) {
      await desk.picture(call, drawAtc(call));
      if (call.up()) sweep(call);
    },
    close: (call) => clearInterval(call.sweep),
  };
};
