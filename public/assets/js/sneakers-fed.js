/*
  Sneakers: the Federal Reserve's transfer node, in Culpeper, Virginia.

  Pale green ciphertext, then the film's text screen, 80 columns across,
  whose last line becomes the command line: [ ] Select Option.

  One of the far ends that answer a call. The interface they share is
  described in sneakers.js, under "The far ends".
*/

(window.FarEnds ??= {}).fed = function (desk) {
  "use strict";

  const { el, rand, pick, CIPHER, churn, cellsOf, monitor, form, command } = desk;

  const pad = (n) => " ".repeat(n);
  const FED = [
    `DATANET PROC RECORD:  45-3456-W-3452${pad(28)}Transnet on/xc-3`,
    "",
    `${pad(25)}FEDERAL RESERVE TRANSFER NODE`,
    "",
    `${pad(29)}National Headquarters`,
    "",
    `${pad(6)}************  Remote Systems Network Input Station    ************`,
    `${pad(6)}${"=".repeat(66)}`,
    "",
    `${pad(9)}[1] Interbank Funds Transfer  (Code Prog: 485-GWU)`,
    `${pad(9)}[2] International Telelink Access  (Code Lim: XRP-262)`,
    `${pad(9)}[3] Remote Facsimile Send/Receive  (Code Tran:  2LZP-517)`,
    `${pad(9)}[4] Regional Bank Interconnect  (Security Code:  47-B34)`,
    `${pad(9)}[5] Update System Parameters  (Entry Auth. Req.)`,
    `${pad(9)}[6] Remote Operator Logon/Logoff`,
    "",
    `${pad(6)}${"=".repeat(66)}`,
    "",
    `${pad(22)}[ ] Select Option or ESC to Abort`,
  ];
  const SELECT = FED.at(-1).indexOf("[");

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
    const lines = FED.map((line) => cellsOf(line, cells, (ch) => ch));
    for (const cell of cells) cell.node.textContent = "";
    t.print(...lines);
    await churn(cells, call.up);
    if (call.up()) {
      lines.at(-1).remove();
      bracket(true);
    }
    t.release();
  }

  // the command line inside the brackets: one cell, the way a form's
  // field works, so a key overwrites what's there and the cursor stays on it
  const tail = form.querySelector(".prompt-tail");
  let boxed = false;

  function bracket(on) {
    boxed = on;
    if (on) {
      monitor.dataset.bracket = "";
      desk.t.setPrompt(pad(SELECT) + "[");
      tail.textContent = FED.at(-1).slice(SELECT + 2);
      command.value = "";
    } else {
      delete monitor.dataset.bracket;
      tail.textContent = "";
    }
  }

  const onCell = () => {
    if (boxed && (command.selectionStart || command.selectionEnd)) command.setSelectionRange(0, 0);
  };

  // what's typed lands before the caret, so it's the one to keep
  command.addEventListener("input", () => {
    if (boxed && command.value.length > 1) command.value = command.value[(command.selectionStart || 1) - 1];
    onCell();
  });
  document.addEventListener("selectionchange", () => {
    if (document.activeElement === command) onCell();
  });

  // Backspace and Delete blank the cell; the history has nothing that fits
  form.addEventListener("keydown", (e) => {
    if (!boxed || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      command.value = "";
      command.dispatchEvent(new Event("input"));
    } else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  return {
    cipher,
    decode,
    line(call, line) {
      if (!/^[1-6]$/.test(line)) return false;
      if (!desk.objected(line)) desk.beep();
      return true;
    },
    close: () => bracket(false),
  };
};
