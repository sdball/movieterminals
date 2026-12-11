/*
  Sneakers: Bay Area air traffic control.

  The film's radar scope: the shores, the fixes and airways, three
  aircraft creeping along, and the flight strips down the side. In the
  story that's all it is. In the sandboxes, you have the sector:

  - Click an aircraft, or type its callsign, and turn it or send it up or
    down: DAL27 H 270, DAL27 A 110, DAL27 SUNOL. With one picked, the
    callsign can be left off, and there are buttons under the strips.
  - Click a T/O strip to release the departure (or the arrival, at ALTAM).
    Sent to an airport and low enough, an aircraft lands.
  - Two within five miles and a thousand feet set off the conflict alert.
    Much closer, and the tower takes them back and drops the line. Nothing
    ever crashes.

  DAL27 and N9249N start out at the same altitude, on courses that set off
  the alert and then pass clear, if nobody does anything.

  One of the far ends that answer a call. The interface they share is
  described in sneakers.js, under "The far ends".
*/

(window.FarEnds ??= {}).atc = function (desk) {
  "use strict";

  const { svg, label, hot, onAct, projection, pathOf, reduceMotion } = desk;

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

  const STRIP_X = 580; // where the scope ends and the strips begin
  const project = projection({ x: 0, y: 0, width: 600, height: 600, west: -122.8, north: 38.15, south: 37.15 });
  const FIX = Object.fromEntries(Object.entries(BAY.fixes).map(([name, place]) => [name, project(place)]));
  const AIRPORTS = new Set(["SFO", "OAK", "SJC"]);

  // ---------- The traffic ----------
  // Ten units of the scope are a mile. Altitudes are in hundreds of feet
  // and speeds in tens of knots, as the data blocks have them. Time runs
  // fast, so there's something to do.

  const SWEEP = desk.watching ? 4000 : 2000; // ms between updates
  const PACE = desk.watching ? 1.5 : 3;
  const TURN = 18;  // degrees in a sweep
  const CLIMB = 4;  // hundreds of feet in a sweep
  const ALERT = 50; // five miles
  const TAKEN = 22; // where the tower steps in
  const LEVEL = 10; // a thousand feet

  const CALLSIGNS = [["UAL53", "727"], ["AAL16", "DC10"], ["SWA208", "737"], ["N417K", "C172"], ["USA71", "DC9"], ["NWA9", "747"], ["N88TW", "BE90"], ["ACA30", "767"]];

  // through traffic, once the film's three have gone, each strip's at an
  // altitude of its own, clear of the departures'
  const THROUGH = [
    ["GOBBS", "SUTRO", "OAK", "SUNOL"], ["SEEMS", "OSI", "SJC"], ["COLLI", "BERKS", "OAK", "DECOT", "MABRY"],
    ["FAITH", "MISON", "BRIJJ", "SFO", "SUTRO", "GOBBS"], ["ALTAM", "SALAD", "COLLI"],
  ];

  let slots;         // the strips, top to bottom
  let picked = null; // the aircraft you're working
  let taken = false; // the tower has them
  let next = 0;      // the next callsign
  let noticed = false; // the tower has ever had to
  desk.world.towerNoticed = () => noticed;

  const flying = () => slots.map((slot) => slot.plane).filter(Boolean);
  const aircraft = (tag, type, at) => ({ tag, type, color: "green", route: [], land: false, ...at, toAlt: at.toAlt ?? at.alt, toHdg: at.hdg });

  // the film's strips and its three aircraft
  function reset() {
    const waiting = (time, alt, from, route, then, first = "T/O ") => ({ time, alt, from, route, then, first });
    const through = (level, plane) => ({ level, plane, wait: 0 });
    slots = [
      waiting(336, 110, "SFO", ["MABRY"], "Ctr"),
      through(140, aircraft("DAL27", "L24", { x: 500, y: 430, alt: 100, speed: 21, hdg: 304 })),
      waiting(426, 70, "OAK", ["SUNOL"], "Ctr"),
      through(150, aircraft("N9249N", "737", { x: 300, y: 515, alt: 100, speed: 18, hdg: 20, color: "white" })),
      waiting(432, 120, "ALTAM", ["SUNOL", "SJC"], "SJC Twr", ""),
      through(160, aircraft("N92IN", "V1730", { x: 470, y: 250, alt: 120, speed: 25, hdg: 108 })),
      waiting(498, 90, "SJC", ["SUNOL", "ALTAM"], "ALTAM Ctr"),
    ];
    picked = null;
    taken = false;
  }

  const degrees = (dx, dy) => ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
  const turnTo = (from, to) => ((to - from + 540) % 360) - 180; // the short way around
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const heading = (n) => String(Math.round(n) % 360 || 360).padStart(3, "0");
  const feet = (alt) => (alt * 100).toLocaleString("en-US");

  function callsign() {
    const used = new Set(flying().map((plane) => plane.tag));
    let entry;
    do entry = CALLSIGNS[next++ % CALLSIGNS.length];
    while (used.has(entry[0]));
    return entry;
  }

  function fly(plane) {
    if (plane.route.length) {
      const [fx, fy] = FIX[plane.route[0]];
      const last = plane.route.length === 1;
      if (Math.hypot(fx - plane.x, fy - plane.y) < 14) {
        const fix = plane.route.shift();
        if (last && plane.land) {
          if (plane.alt <= 40) return `${plane.tag} IS DOWN AT ${fix}.`;
          plane.land = false;
          say(`${plane.tag}: TOO HIGH FOR ${fix}.`);
        }
      }
      if (plane.route.length) plane.toHdg = degrees(FIX[plane.route[0]][0] - plane.x, FIX[plane.route[0]][1] - plane.y);
    }
    const turn = turnTo(plane.hdg, plane.toHdg);
    plane.hdg = (plane.hdg + Math.max(-TURN, Math.min(TURN, turn)) + 360) % 360;
    plane.alt += Math.max(-CLIMB, Math.min(CLIMB, plane.toAlt - plane.alt));
    const run = ((plane.speed * 100) / 60) * (SWEEP / 60000) * PACE;
    plane.x += Math.sin((plane.hdg * Math.PI) / 180) * run;
    plane.y -= Math.cos((plane.hdg * Math.PI) / 180) * run;
    if (plane.x < -5 || plane.x > STRIP_X || plane.y < -5 || plane.y > 605) return `${plane.tag} LEFT THE SCOPE. CENTER HAS IT.`;
    return null;
  }

  // the pairs too close, nearest first
  function conflicts() {
    const planes = flying().filter((plane) => plane.alt >= LEVEL);
    return planes.flatMap((a, i) => planes.slice(i + 1).map((b) => [a, b]))
      .filter(([a, b]) => Math.abs(a.alt - b.alt) < LEVEL && apart(a, b) < ALERT)
      .sort(([a, b], [c, d]) => apart(a, b) - apart(c, d));
  }

  function sweep(call) {
    for (const slot of slots) {
      if (slot.plane) {
        const gone = fly(slot.plane);
        if (!gone) continue;
        if (picked === slot.plane) picked = null;
        slot.plane = null;
        slot.wait = 8;
        if (slot.time) slot.time += 95;
        if (!desk.watching) say(gone);
      } else if (slot.level && !desk.watching && slot.wait-- <= 0) {
        const [first, ...route] = THROUGH[desk.rand(THROUGH.length)];
        const [x, y] = FIX[first];
        const [tag, type] = callsign();
        const hdg = degrees(FIX[route[0]][0] - x, FIX[route[0]][1] - y);
        slot.plane = aircraft(tag, type, { x, y, hdg, alt: slot.level, speed: 24, route });
      }
    }
    const [worst] = desk.watching ? [] : conflicts();
    if (worst && !taken && apart(...worst) < TAKEN) takeBack(call, worst);
    render();
  }

  // the tower sees it coming, and wants its scope back
  function takeBack(call, [a, b]) {
    taken = noticed = true;
    picked = null;
    const [high, low] = a.alt >= b.alt ? [a, b] : [b, a];
    high.alt = high.toAlt = high.alt + 20;
    low.toHdg = (low.hdg + 90) % 360;
    low.route = [];
    say(`TOWER: ${high.tag} CLIMB, ${low.tag} TURN. WHO IS ON THIS LINE?`);
    setTimeout(() => {
      if (call.up()) desk.hangUp();
    }, 4500);
  }

  // ---------- The screen ----------

  let view = null; // what's drawn on this call; null between calls

  function say(text) {
    if (view) view.words.textContent = text;
  }

  // a strip, as the film has them: big type nearly filling it, the split
  // further over on the ACTIVE ones (for the callsigns)
  const LEFT = STRIP_X + 5;
  const RIGHT = 791;

  const written = ({ plane, time, alt, from, route, then, first }) => {
    if (plane) return [[plane.tag, plane.type], ["ACTIVE"]];
    if (!time) return null;
    return [[`${Math.floor(time / 60) % 12 || 12}:${String(time % 60).padStart(2, "0")}`, String(alt)], [`${first}${from} ${route[0]}`, then]];
  };

  function drawStrip(node, i, text) {
    const y = 8 + i * 74;
    node.replaceChildren(svg("rect", { class: "strip", x: LEFT, y, width: RIGHT - LEFT, height: 70 }));
    if (!text) return;
    const [[top, bottom], route] = text;
    const split = LEFT + (route.length === 1 ? 90 : 60);
    node.append(
      svg("line", { class: "split", x1: split, y1: y, x2: split, y2: y + 70 }),
      label((LEFT + split) / 2, y + 31, top, "", { "text-anchor": "middle" }),
      label((LEFT + split) / 2, y + 60, bottom, "", { "text-anchor": "middle" }),
    );
    if (route.length === 1) node.append(label((split + RIGHT) / 2, y + 45, route[0], "", { "text-anchor": "middle" }));
    else node.append(label(split + 5, y + 31, route[0], ""), label(split + 5, y + 60, route[1], ""));
  }

  function drawPlane(plane) {
    const g = desk.watching ? svg("g") : hot({}, `pick ${plane.tag}`, svg("rect", { class: "hit", x: -14, y: -40, width: 90, height: 56 }));
    const parts = {
      vector: svg("line", { class: "vector", x1: 0, y1: 0, x2: 0, y2: 0 }),
      leader: svg("line", { class: "leader", x1: 6, y1: -4, x2: 18, y2: -14 }),
      tag: label(20, -20, plane.tag, ""),
      block: label(20, 2, "", ""),
    };
    g.append(svg("path", { class: "blip", d: "M-5 0 H5 M0 -5 V5" }), ...Object.values(parts));
    return Object.assign(g, { parts });
  }

  function drawAtc() {
    const art = svg("svg", { viewBox: "0 0 800 600", class: "atc", role: desk.watching ? "img" : "group", "aria-label": "Air traffic control radar: the San Francisco Bay, its fixes and airways, three aircraft, and the flight strips" });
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
    for (const [name, [x, y]] of Object.entries(FIX)) {
      inside.append(svg("path", { class: "fix", d: `M${x} ${y - 4} L${x + 4} ${y + 3} L${x - 4} ${y + 3} Z` }), label(x + 7, y - 6, name, "fix-name"));
    }
    const traffic = svg("g");
    inside.append(traffic);
    scope.append(inside);

    // the strips down the right, the column empty below the last
    const strips = svg("g", { class: "strips" });
    strips.append(svg("rect", { class: "column", x: STRIP_X, y: 4, width: 796 - STRIP_X, height: 592 }));
    const rows = slots.map((slot, i) => (desk.watching ? svg("g") : hot({}, `strip ${i}`)));
    strips.append(...rows);

    const words = label(10, 590, "", "words", { role: "status" });
    const alert = label(STRIP_X / 2, 34, "", "alert", { role: "alert" });
    const keys = workPanel();
    art.append(scope, strips, words, alert, keys);
    view = { art, traffic, rows, words, alert, keys, planes: new Map(), texts: [] };
    if (!desk.watching) onAct(art, act);
    render();
    return art;
  }

  // under the strips: the aircraft you're working, and buttons to work it
  function workPanel() {
    const panel = svg("g", { class: "work" });
    panel.title = label(LEFT + 4, 548, "", "");
    const key = (n, text, name, does) => hot({ "aria-label": name }, does,
      svg("rect", { class: "key", x: LEFT + 2 + n * 51, y: 558, width: 47, height: 32, rx: 2 }), label(LEFT + 25.5 + n * 51, 581, text, "key-label"));
    panel.append(panel.title, key(0, "LEFT", "Turn left", "turn -20"), key(1, "RIGHT", "Turn right", "turn 20"), key(2, "DOWN", "Descend", "climb -10"), key(3, "UP", "Climb", "climb 10"));
    return panel;
  }

  // draw the traffic as it stands
  function render() {
    if (!view) return;
    const planes = flying();
    const close = desk.watching ? [] : conflicts();
    const alerted = new Set(close.flat());
    for (const [plane, node] of view.planes) {
      if (planes.includes(plane)) continue;
      node.remove();
      view.planes.delete(plane);
    }
    for (const plane of planes) {
      if (!view.planes.has(plane)) {
        const node = drawPlane(plane);
        view.planes.set(plane, node);
        view.traffic.append(node);
      }
      const node = view.planes.get(plane);
      const { tag, block, leader, vector } = node.parts;
      node.setAttribute("transform", `translate(${plane.x.toFixed(1)} ${plane.y.toFixed(1)})`);
      node.setAttribute("class", `plane ${plane.color}${desk.watching ? "" : " hot"}${plane === picked ? " picked" : ""}${alerted.has(plane) ? " alerted" : ""}`);
      block.textContent = `${String(Math.round(plane.alt)).padStart(3, "0")} ${plane.speed}`;
      // the data block to the left when the strips would cut it off
      const flip = plane.x > 510;
      for (const text of [tag, block]) {
        text.setAttribute("x", flip ? -20 : 20);
        text.setAttribute("text-anchor", flip ? "end" : "start");
      }
      for (const [name, x] of [["x1", 6], ["x2", 18]]) leader.setAttribute(name, flip ? -x : x);
      if (desk.watching) continue;
      node.querySelector(".hit").setAttribute("x", flip ? -76 : -14);
      node.setAttribute("aria-label", `${plane.tag}, ${feet(Math.round(plane.alt))} feet, heading ${heading(plane.hdg)}`);
      vector.setAttribute("x2", Math.sin((plane.hdg * Math.PI) / 180) * 34);
      vector.setAttribute("y2", -Math.cos((plane.hdg * Math.PI) / 180) * 34);
    }
    slots.forEach((slot, i) => {
      const text = written(slot);
      const key = JSON.stringify(text);
      if (key !== view.texts[i]) drawStrip(view.rows[i], i, text);
      view.texts[i] = key;
      if (desk.watching) return;
      view.rows[i].classList.toggle("picked", Boolean(slot.plane) && slot.plane === picked);
      view.rows[i].setAttribute("aria-label", slot.plane ? `${slot.plane.tag}, active` : slot.time ? `Release ${slot.first}${slot.from} ${slot.route[0]}` : "Empty strip");
    });
    view.alert.textContent = close.length ? `CONFLICT ALERT  ${close[0][0].tag}  ${close[0][1].tag}` : "";
    view.keys.style.display = picked ? "" : "none";
    if (picked) view.keys.title.textContent = `${picked.tag} H${heading(picked.toHdg)} A${String(picked.toAlt).padStart(3, "0")}`;
  }

  // ---------- Working it ----------

  function pick(plane) {
    picked = plane;
    render();
  }

  // the pilots read back what they're told
  function turn(plane, to) {
    const way = turnTo(plane.hdg, to) < 0 ? "LEFT" : "RIGHT";
    Object.assign(plane, { toHdg: to % 360, route: [], land: false });
    say(`${plane.tag}: ${way} TO ${heading(to)}.`);
    render();
  }

  function climb(plane, to) {
    if (to < 10 || to > 230) return say(`${plane.tag}: UNABLE. 1,000 TO 23,000 FEET.`);
    say(`${plane.tag}: ${to < plane.alt ? "DOWN" : "UP"} TO ${feet(to)}.`);
    plane.toAlt = to;
    render();
  }

  function direct(plane, fix) {
    const [x, y] = FIX[fix];
    Object.assign(plane, { route: [fix], land: AIRPORTS.has(fix), toHdg: degrees(x - plane.x, y - plane.y) });
    say(`${plane.tag}: DIRECT ${fix}.`);
    render();
  }

  function release(slot) {
    const [x, y] = FIX[slot.from];
    const [fx, fy] = FIX[slot.route[0]];
    const [tag, type] = callsign();
    const arriving = AIRPORTS.has(slot.route.at(-1));
    slot.plane = aircraft(tag, type, {
      x, y, hdg: degrees(fx - x, fy - y), speed: 25, route: [...slot.route], land: arriving,
      alt: arriving ? slot.alt : 2, toAlt: arriving ? 20 : slot.alt,
    });
    say(arriving ? `${tag}: OVER ${slot.from}, INBOUND ${slot.route.at(-1)}.` : `${tag}: ROLLING AT ${slot.from}.`);
    pick(slot.plane);
  }

  function act(what) {
    if (taken) return desk.beep();
    const [does, n] = what.split(" ");
    if (does === "pick") pick(flying().find((plane) => plane.tag === n) ?? null);
    else if (does === "strip") {
      const slot = slots[n];
      if (slot.plane) pick(slot.plane);
      else if (slot.time) release(slot);
      else desk.beep();
    } else if (!picked) desk.beep();
    else if (does === "turn") turn(picked, (Math.round(picked.toHdg) + +n + 360) % 360);
    else if (does === "climb") climb(picked, Math.round(picked.toAlt / 10) * 10 + +n);
  }

  // [callsign] H 270, A 110 (or 11000), LEFT, RIGHT, UP, DOWN, or a fix;
  // T/O SFO releases a strip
  function line(call, text) {
    if (desk.watching) return false;
    if (taken) return desk.beep(), true;
    const off = /^(?:t\/o|release|takeoff) (\w+)$/.exec(text);
    if (off) {
      const slot = slots.find((each) => each.from === off[1].toUpperCase());
      if (!slot) say(`NO STRIP FOR ${off[1].toUpperCase()}.`);
      else if (slot.plane) say(`${slot.plane.tag} IS STILL ON THAT STRIP.`);
      else release(slot);
      return true;
    }
    const [first, ...others] = text.split(" ");
    const named = first.length > 1 ? flying().filter((plane) => plane.tag.toLowerCase().startsWith(first)) : [];
    if (named.length > 1) return say("SAY THE WHOLE CALLSIGN."), true;
    const rest = named.length ? others.join(" ") : text;
    if (named.length) pick(named[0]);
    if (!rest) return true;

    const turned = /^(?:h|hdg|heading) ?(\d{1,3})$/.exec(rest);
    const sent = /^(?:a|alt|altitude) ?(\d{2,5})$/.exec(rest);
    const step = { left: "turn -20", right: "turn 20", down: "climb -10", up: "climb 10" }[rest];
    const fix = rest.toUpperCase().replace(/^(?:D|DIRECT|TO) /, "");
    if (!turned && !sent && !step && !Object.hasOwn(FIX, fix)) {
      if (!named.length) return false;
      say(`${named[0].tag}: SAY AGAIN?`);
    } else if (!picked) say("WHICH AIRCRAFT?");
    else if (step) act(step);
    else if (turned) +turned[1] > 360 ? say(`${picked.tag}: SAY AGAIN?`) : turn(picked, +turned[1]);
    else if (sent) climb(picked, Math.round(sent[1] >= 1000 ? sent[1] / 100 : +sent[1]));
    else direct(picked, fix);
    return true;
  }

  reset();

  return {
    cipher: desk.stream,
    async decode(call) {
      await desk.picture(call, drawAtc());
      // with reduced motion, the story's scope holds still; yours can't
      if (call.up() && !(desk.watching && reduceMotion.matches)) call.sweep = setInterval(() => sweep(call), SWEEP);
    },
    line,
    back() {
      if (!picked) return false;
      pick(null);
      return true;
    },
    close(call) {
      clearInterval(call.sweep);
      view = null;
      if (taken) reset(); // the tower's sorted them out
    },
  };
};
