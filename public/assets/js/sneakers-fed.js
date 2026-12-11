/*
  Sneakers: the Federal Reserve's transfer node, in Culpeper, Virginia.

  Pale green ciphertext, then the film's text screen, 80 columns across,
  whose last line becomes the command line: [ ] Select Option.

  In the sandboxes, the options open. Four of them want the code the menu
  prints beside them:

  [1] Wires money between the accounts in ACCOUNTS.
  [2] The news, which notices what you've done.
  [3] The fax log. Two of the faxes say how operators log on, and which one
      is cleared to change the parameters: its station, its letters mixed up.
  [4] The twelve banks, their operators and stations. Closing a bank's line
      stops its wires. Boston goes off line with its lights, when the grid
      does.
  [5] The parameters, for the cleared operator, logged on through
  [6] with the district and initials (09JL), and the station for a passcode.

  It all stays as you left it from one call to the next.

  One of the far ends that answer a call. The interface they share is
  described in sneakers.js, under "The far ends".
*/

(window.FarEnds ??= {}).fed = function (desk) {
  "use strict";

  const { el, rand, pick, CIPHER, churn, cellsOf, monitor, form, command } = desk;

  const pad = (n) => " ".repeat(n);
  const center = (text) => pad(Math.max(0, Math.round((79 - text.length) / 2))) + text;
  const RULE = `${pad(6)}${"=".repeat(66)}`;
  const HEADER = `DATANET PROC RECORD:  45-3456-W-3452${pad(28)}Transnet on/xc-3`;
  const menu = () => [
    HEADER,
    "",
    center("FEDERAL RESERVE TRANSFER NODE"),
    "",
    center(params.heading),
    "",
    `${pad(6)}************  Remote Systems Network Input Station    ************`,
    RULE,
    "",
    `${pad(9)}[1] Interbank Funds Transfer  (Code Prog: 485-GWU)`,
    `${pad(9)}[2] International Telelink Access  (Code Lim: XRP-262)`,
    `${pad(9)}[3] Remote Facsimile Send/Receive  (Code Tran:  2LZP-517)`,
    `${pad(9)}[4] Regional Bank Interconnect  (Security Code:  47-B34)`,
    `${pad(9)}[5] Update System Parameters  (Entry Auth. Req.)`,
    `${pad(9)}[6] Remote Operator Logon/Logoff`,
    "",
    RULE,
    "",
    `${pad(22)}[ ] Select Option or ESC to Abort`,
  ];

  // runs of junk, the shape of a screen, as the film shows it before the decode
  async function cipher() {
    const shape = [[0, 34, 30, 14], [0, 26], [], [14, 22], [], [0, 58], [2, 61], [0, 55], [0, 63], [3, 52], [0, 60], [0, 44], [], [8, 48], [], [20, 30]];
    const junk = (n) => Array.from({ length: n }, () => (rand(7) ? pick(CIPHER) : " ")).join("");
    const lines = shape.map(([at, length, gap, more]) =>
      at == null ? "" : el("p", { class: "cipher" }, pad(at) + junk(length) + (gap ? pad(gap) + junk(more) : "")));
    await desk.t.type(lines, { by: "line", lineDelay: 90 });
  }

  async function decode(call) {
    const { t } = desk;
    t.hold(); // the command line comes back as the screen's last line
    t.clear();
    const cells = [];
    const lines = menu().map((line) => cellsOf(line, cells, (ch) => ch));
    for (const cell of cells) cell.node.textContent = "";
    t.print(...lines);
    await churn(cells, call.up);
    if (call.up()) {
      lines.at(-1).remove();
      page = null;
      menuField();
    }
    t.release();
  }

  // ---------- The field ----------
  // The command line sits inside the brackets on the screen's last line. A
  // field of one cell works the way a form's does: a key overwrites what's
  // there and the cursor stays on it.
  const tail = form.querySelector(".prompt-tail");
  let field = 0; // how many characters it takes; 0 when there isn't one

  function bracket(before, size, after, secret = false) {
    field = size;
    monitor.dataset.bracket = "";
    monitor.toggleAttribute("data-secret", secret);
    monitor.style.setProperty("--field", size === 1 ? 1 : size + 1); // room for the cursor
    if (size > 1) command.maxLength = size;
    else command.removeAttribute("maxlength");
    desk.t.setPrompt(`${before}[`);
    tail.textContent = `]${after}`;
    command.value = "";
  }

  function unbracket() {
    field = 0;
    delete monitor.dataset.bracket;
    monitor.removeAttribute("data-secret");
    monitor.style.removeProperty("--field");
    command.removeAttribute("maxlength");
    tail.textContent = "";
  }

  function menuField() {
    const [before, after] = menu().at(-1).split("[ ]");
    bracket(before, 1, after);
  }

  const onCell = () => {
    if (field === 1 && (command.selectionStart || command.selectionEnd)) command.setSelectionRange(0, 0);
  };

  // what's typed lands before the caret, so it's the one to keep
  command.addEventListener("input", () => {
    if (field === 1 && command.value.length > 1) command.value = command.value[(command.selectionStart || 1) - 1];
    onCell();
  });
  document.addEventListener("selectionchange", () => {
    if (document.activeElement === command) onCell();
  });

  // Backspace and Delete blank the cell, and Escape blanks the field before
  // it goes back a screen; the history has nothing that fits
  form.addEventListener("keydown", (e) => {
    if (!field || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((field === 1 && (e.key === "Backspace" || e.key === "Delete")) || (e.key === "Escape" && command.value)) {
      e.preventDefault();
      e.stopPropagation();
      command.value = "";
      command.dispatchEvent(new Event("input"));
    } else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  // ---------- The node's books ----------
  // Money is in cents. A bank is its place in BANKS, plus one.

  const BANKS = [
    ["BOSTON", "R. TILLEY", "SHIPWRIGHTS"], ["NEW YORK", "A. MARCHETTI", "CLOCKMAKERS"],
    ["PHILADELPHIA", "W. OSTERMAN", "GLASSBLOWERS"], ["CLEVELAND", "P. KOVACS", "STONEMASONS"],
    ["RICHMOND", "L. BEAUCHAMP", "LAMPLIGHTERS"], ["ATLANTA", "T. GREER", "BEEKEEPERS"],
    ["CHICAGO", "S. WOJCIK", "WHEELWRIGHTS"], ["ST. LOUIS", "E. HOLLOWAY", "NAVIGATORS"],
    ["MINNEAPOLIS", "J. LINDQUIST", "ASTRONOMERS"], ["KANSAS CITY", "D. PRUITT", "SURVEYORS"],
    ["DALLAS", "C. ESPINOZA", "MAPMAKERS"], ["SAN FRANCISCO", "M. NAKASHIMA", "LOCKSMITHS"],
  ].map(([city, operator, station], i) => {
    const number = String(i + 1).padStart(2, "0");
    return { number, city, operator, station, id: number + operator[0] + operator[3], open: true };
  });
  const dark = (bank) => bank === BANKS[0] && desk.world.bostonDark();
  const lineOf = (bank) => (dark(bank) ? "OFFLINE" : bank.open ? "OPEN" : "CLOSED");
  const CLEARED = "ASTRONOMERS"; // NO MORE STARS, in the fax

  const ACCOUNTS = [
    ["U. S. TREASURY, GENERAL", 2, 2184655031277], ["REPUBLICAN NATIONAL COMMITTEE", 5, 4820000000],
    ["PLAYTRONICS, INC.", 12, 1275040018], ["NEW ENGLAND POWER, OPERATING", 1, 3390418550],
    ["AMNESTY INTERNATIONAL", 2, 41822075], ["GREENPEACE", 5, 38610940],
    ["UNITED NEGRO COLLEGE FUND", 5, 52240300], ["GINO'S PIZZA", 12, 120411],
  ].map(([name, bank, balance]) => ({ name, bank: BANKS[bank - 1], balance, opened: balance }));
  const [TREASURY, RNC, PLAYTRONICS, , AMNESTY, GREENPEACE, COLLEGE_FUND, GINOS] = ACCOUNTS;

  const params = { limit: 1000000000, rate: 3, heading: "National Headquarters", records: true };
  const granted = new Set(); // the options whose codes you've given
  const wires = [];
  let sent = 0;
  let operator = null; // the bank whose operator is logged on

  const dollars = (cents) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const clock = () => new Date().toTimeString().slice(0, 5);

  // an amount as typed, in cents; null if it isn't one
  function cents(text) {
    const plain = text.replace(/[$,\s]/g, "");
    if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(plain)) return null;
    const amount = Math.round(parseFloat(plain) * 100);
    return Number.isSafeInteger(amount) ? amount : null;
  }

  // ---------- The inner screens ----------
  // A page has a title, lines, and one field on its last line:
  //   { title, body: [lines], ask, size, after, secret, take(text) }
  // (and tight, for a long one: no blank lines around the body).
  // take gets what's typed; it opens another page, or returns why not, for
  // the line above the field. 0 and Escape go back to the menu (or to up(),
  // if the page has one).

  const READ = { ask: "", size: 1, after: "Enter 0 or ESC to Return" }; // nothing to fill in
  let page = null; // the page that's open; null at the menu

  function open(next, notice = "") {
    page = next;
    paint(notice, true);
  }

  function paint(notice = "", arriving = false) {
    const { t } = desk;
    const back = el("button", { type: "button", class: "return" }, "[0] Return");
    back.addEventListener("click", () => {
      goBack();
      command.focus({ preventScroll: true });
    });
    const gap = page?.tight ? [] : [""];
    const lines = page
      ? [HEADER, "", center(page.title), RULE, ...gap, ...page.body, ...gap, RULE,
        el("p", null, pad(6), el("span", { class: "notice", role: "status" }, notice.padEnd(56)), back), ""]
      : menu().slice(0, -1);
    const nodes = lines.map((line, n) => {
      const node = typeof line === "string" ? el("p", null, line || " ") : line;
      if (arriving) {
        node.classList.add("arriving");
        node.style.setProperty("--n", n);
      }
      return node;
    });
    t.clear();
    t.print(...nodes);
    if (page) bracket(pad(6) + (page.ask && `${page.ask} `), page.size, page.after ? ` ${page.after}` : "", page.secret);
    else menuField();
  }

  function goBack() {
    const up = page?.up;
    page = null;
    if (up) up();
    else paint("", true);
  }

  const at = (column, text, rest) => `${pad(6)}${text.padEnd(column)}${rest}`;

  // the code the menu prints by an option, once a visit
  const CODES = {
    1: ["Code Prog:", "485-GWU"], 2: ["Code Lim:", "XRP-262"], 3: ["Code Tran:", "2LZP-517"], 4: ["Security Code:", "47-B34"],
  };
  const TITLES = {
    1: "INTERBANK FUNDS TRANSFER", 2: "INTERNATIONAL TELELINK ACCESS", 3: "REMOTE FACSIMILE SEND/RECEIVE",
    4: "REGIONAL BANK INTERCONNECT", 5: "UPDATE SYSTEM PARAMETERS", 6: "REMOTE OPERATOR LOGON/LOGOFF",
  };
  const OPTIONS = { 1: transfer, 2: telelink, 3: faxes, 4: interconnect, 5: parameters, 6: logon };
  const bare = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, "");

  function choose(option) {
    if (!CODES[option] || granted.has(option)) return OPTIONS[option]();
    const [ask, code] = CODES[option];
    open({
      title: TITLES[option],
      body: [`${pad(6)}This function is restricted.`],
      ask, size: 10,
      take(text) {
        if (bare(text) !== bare(code)) return "CODE NOT ACCEPTED.";
        granted.add(option);
        OPTIONS[option]();
      },
    });
  }

  // ---------- [1] Interbank Funds Transfer ----------

  function transfer(wire = {}, notice = "") {
    const { from, to, amount } = wire;
    const book = ACCOUNTS.map((account, i) =>
      `${pad(6)}${i + 1}  ${account.name.padEnd(30)}${account.bank.city.padEnd(14)}${dollars(account.balance).padStart(19)}`);
    const form = [
      ...(from ? ["", at(10, "FROM", from.name)] : []),
      ...(to ? [at(10, "TO", to.name)] : []),
      ...(amount ? [at(10, "AMOUNT", dollars(amount))] : []),
    ];
    const account = (text) => ACCOUNTS[/^[1-8]$/.test(text) ? text - 1 : -1];
    const step = { title: TITLES[1], body: [...book, ...form], size: 1 };
    if (!from) {
      return open({ ...step, ask: "From account", after: "or R for the Wire Records", take(text) {
        if (/^r$/i.test(text)) return void records();
        const picked = account(text);
        if (!picked) return "NO SUCH ACCOUNT.";
        if (lineOf(picked.bank) !== "OPEN") return `LINE ${lineOf(picked.bank)}: ${picked.bank.city}.`;
        if (!picked.balance) return "THAT ACCOUNT IS EMPTY.";
        transfer({ from: picked });
      } }, notice);
    }
    const up = () => transfer();
    if (!to) {
      return open({ ...step, up, ask: "To account", take(text) {
        const picked = account(text);
        if (!picked) return "NO SUCH ACCOUNT.";
        if (picked === from) return "THAT IS THE SAME ACCOUNT.";
        if (lineOf(picked.bank) !== "OPEN") return `LINE ${lineOf(picked.bank)}: ${picked.bank.city}.`;
        transfer({ from, to: picked });
      } });
    }
    if (!amount) {
      return open({ ...step, up, ask: "Amount $", size: 18, after: "or ALL", take(text) {
        const value = /^all$/i.test(text) ? from.balance : cents(text);
        if (!value) return "NOT AN AMOUNT.";
        if (value > from.balance) return "INSUFFICIENT FUNDS.";
        if (value > params.limit) return `OVER THE LIMIT FOR ONE WIRE: ${dollars(params.limit)}`;
        transfer({ from, to, amount: value });
      } });
    }
    open({ ...step, up, ask: "Transmit? Y/N", take(text) {
      if (/^n$/i.test(text)) return transfer({}, "NOT SENT.");
      if (!/^y$/i.test(text)) return "Y OR N.";
      const lost = [from, to].find((account) => dark(account.bank)); // just now
      if (lost) return transfer({}, `NOT SENT. LINE OFFLINE: ${lost.bank.city}.`);
      from.balance -= amount;
      to.balance += amount;
      const number = `${from.bank.number}${to.bank.number}-${String(++sent).padStart(4, "0")}`;
      if (params.records) wires.push(`${clock()}  ${number}  ${from.name.slice(0, 16).padEnd(18)}${to.name.slice(0, 16).padEnd(18)}${dollars(amount)}`);
      transfer({}, `WIRE ${number} SENT. PAYMENT IS FINAL.`);
    } });
  }

  function records() {
    open({
      title: "WIRE RECORDS",
      body: wires.length ? wires.slice(-10).map((wire) => pad(6) + wire) : [`${pad(6)}No wires on record.`],
      ...READ, up: () => transfer(),
      take: () => void goBack(),
    }, params.records ? "" : "RECORDS ARE OFF.");
  }

  // ---------- [2] International Telelink Access ----------
  // The film closes on a bulletin: the Republicans broke, and large gifts
  // to three charities, from nobody.

  function telelink() {
    const gained = (account) => account.balance - account.opened;
    const news = [];
    const { out, restored, towerNoticed } = desk.world;
    if (out() === 7) news.push(["NEW ENGLAND", "Dark from Albany to Portland.", "Each utility says it was another."]);
    else if (out()) news.push(["NEW ENGLAND", "Some areas are without power.", "Crews are looking for a cause."]);
    else if (restored()) news.push(["NEW ENGLAND", "The lights are back on. Nobody will say how."]);
    if (towerNoticed()) news.push(["OAKLAND", "Controllers report a stranger on their scope.", "All aircraft are safe."]);
    if (RNC.balance < 100000) news.push(["WASHINGTON", "Republican National Committee says it is bankrupt.", "Treasurer asks for a recount of the money."]);
    for (const account of [AMNESTY, GREENPEACE, COLLEGE_FUND]) {
      if (gained(account) >= 100000000) news.push(["NEW YORK", `A large gift to ${account === AMNESTY ? "Amnesty International" : account === GREENPEACE ? "Greenpeace" : "the United Negro College Fund"}.`, "The donor did not leave a name."]);
    }
    if (gained(GINOS) >= 100000000) news.push(["SAN FRANCISCO", "Pizzeria now worth more than its block.", "Owner will stay open until two."]);
    if (PLAYTRONICS.balance < 100000) news.push(["SAN FRANCISCO", "Toy maker Playtronics cannot meet its payroll."]);
    if (TREASURY.balance < TREASURY.opened / 2) news.push(["WASHINGTON", "Treasury says it is looking into it."]);
    if (params.rate !== 3) news.push(["WASHINGTON", `Discount rate is now ${params.rate.toFixed(2)}%. Governors learn of it here.`]);
    const shut = BANKS.filter((bank) => !bank.open);
    if (shut.length) news.push([shut[0].city, "Reserve bank cannot be reached by wire."]);
    if (!news.length) news.push(["LONDON", "Markets quiet."], ["ZURICH", "Markets quiet."], ["TOKYO", "Markets closed."]);
    open({
      title: TITLES[2],
      body: news.slice(0, 5).flatMap(([place, ...lines]) => lines.map((line, i) => at(16, i ? "" : place, line))),
      ...READ,
      take: () => void goBack(),
    });
  }

  // ---------- [3] Remote Facsimile Send/Receive ----------

  const FAXES = [
    ["OPERATIONS", "Operator logon", [
      "To all operators:",
      "",
      "Your ID is your district, two digits, then your initials.",
      "Until the new passcodes are issued, yours is the name of your",
      "station. If you have forgotten your own station, it is on the",
      "interconnect list, where it should not be.",
    ]],
    ["FACILITIES", "Coffee machine", [
      "The second floor machine is out again.",
      "Please stop wiring it money.",
    ]],
    ["NIGHT DESK", "Who has parameters", [
      "Only one operator is cleared to change the system parameters",
      "this week. This is an open line, so I will not say which.",
      "",
      "I have mixed up the letters of the station:",
      "",
      "          NO MORE STARS",
    ]],
    ["GINO'S PIZZA", "Your order", [
      "One large pepperoni, for Carl.",
      "If this is not Carl, please tell Carl.",
    ]],
    ["WIRE ROOM", "Large transfers", [
      "The limit on one wire is in the system parameters.",
      "If you raise it, put it back.",
    ]],
  ];

  function faxes() {
    open({
      title: TITLES[3],
      body: [at(32, "   FROM", "SUBJECT"), "", ...FAXES.map(([from, subject], i) => at(32, `${i + 1}  ${from}`, subject))],
      ask: "Receive number", size: 1,
      take(text) {
        const fax = FAXES[/^\d$/.test(text) ? text - 1 : -1];
        if (!fax) return "NO SUCH FACSIMILE.";
        const [from, subject, lines] = fax;
        open({
          title: TITLES[3],
          body: [at(10, "FROM", from), at(10, "SUBJECT", subject), "", ...lines.map((line) => line && pad(6) + line)],
          ...READ, up: faxes,
          take: () => void goBack(),
        });
      },
    });
  }

  // ---------- [4] Regional Bank Interconnect ----------

  function interconnect(notice = "") {
    open({
      title: TITLES[4], tight: true,
      body: [
        `${pad(6)}NO  BANK            OPERATOR        STATION         LINE`,
        ...BANKS.map((bank) =>
          `${pad(6)}${bank.number}  ${bank.city.padEnd(16)}${bank.operator.padEnd(16)}${bank.station.padEnd(16)}${lineOf(bank)}`),
      ],
      ask: "Open or close line", size: 2,
      take(text) {
        const bank = BANKS[/^\d+$/.test(text) ? text - 1 : -1];
        if (!bank) return "NO SUCH BANK.";
        if (dark(bank)) return `${bank.city} DOES NOT ANSWER.`;
        bank.open = !bank.open;
        interconnect(`${bank.city}: LINE ${bank.open ? "OPEN" : "CLOSED"}.`);
      },
    }, notice);
  }

  // ---------- [5] Update System Parameters ----------

  function parameters(notice = "") {
    if (operator?.station !== CLEARED) {
      return open({
        title: TITLES[5],
        body: operator
          ? [`${pad(6)}Operator ${operator.id} is not cleared for parameters.`]
          : [`${pad(6)}Entry Auth. Req.`, "", `${pad(6)}No operator is logged on.`],
        ...READ,
        take: () => void goBack(),
      });
    }
    const set = (ask, size, take) => void open({
      title: TITLES[5], body: rows, ask, size, up: () => parameters(),
      take(text) {
        const wrong = take(text);
        if (wrong) return wrong;
        parameters("UPDATED.");
      },
    });
    const rows = [
      at(34, "1  Limit on one wire", dollars(params.limit)),
      at(34, "2  Discount rate", `${params.rate.toFixed(2)}%`),
      at(34, "3  Node heading", params.heading),
      at(34, "4  Wire records", params.records ? "ON" : "OFF"),
    ];
    open({
      title: TITLES[5], body: rows, ask: "Change", size: 1,
      take(text) {
        if (text === "1") {
          return set("Limit $", 18, (typed) => {
            const value = cents(typed);
            if (!value) return "NOT AN AMOUNT.";
            params.limit = value;
          });
        }
        if (text === "2") {
          return set("Rate %", 5, (typed) => {
            if (!/^\d{1,2}(\.\d{0,2})?$/.test(typed)) return "NOT A RATE.";
            params.rate = parseFloat(typed);
          });
        }
        if (text === "3") return set("Heading", 40, (typed) => { params.heading = typed; });
        if (text !== "4") return "NO SUCH PARAMETER.";
        params.records = !params.records;
        parameters("UPDATED.");
      },
    }, notice);
  }

  // ---------- [6] Remote Operator Logon/Logoff ----------

  function logon(notice = "") {
    if (operator) {
      return open({
        title: TITLES[6],
        body: [
          at(16, "OPERATOR", `${operator.id}  ${operator.operator}`),
          at(16, "BANK", operator.city),
          at(16, "PARAMETERS", operator.station === CLEARED ? "CLEARED" : "NOT CLEARED"),
        ],
        ask: "Log off? Y/N", size: 1,
        take(text) {
          if (/^n$/i.test(text)) return void goBack();
          if (!/^y$/i.test(text)) return "Y OR N.";
          operator = null;
          logon("LOGGED OFF.");
        },
      }, notice);
    }
    open({
      title: TITLES[6], body: [`${pad(6)}No operator is logged on.`], ask: "Operator ID", size: 8,
      take(id) {
        open({
          title: TITLES[6], body: [at(16, "OPERATOR ID", id.toUpperCase())], ask: "Passcode", size: 16, secret: true, up: () => logon(),
          take(passcode) {
            const bank = BANKS.find((each) => each.id === bare(id) && each.station === bare(passcode));
            if (bank) operator = bank;
            logon(bank ? "LOGGED ON." : "ID OR PASSCODE NOT ACCEPTED.");
          },
        });
      },
    }, notice);
  }

  return {
    cipher,
    decode,
    forget: true,
    line(call, line, typed) {
      if (page) {
        if (typed === "0") goBack();
        else {
          const wrong = page.take(typed);
          if (wrong) paint(wrong);
        }
        return true;
      }
      if (!/^[1-6]$/.test(line)) return false;
      if (!desk.objected(line)) choose(line);
      return true;
    },
    back() {
      if (!page) return false;
      goBack();
      return true;
    },
    close() {
      page = null;
      unbracket();
    },
  };
};
