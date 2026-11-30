(function () {
  "use strict";

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function updateClock() {
    const targets = [$("#header-time"), $("#local-time"), $("#local-time-2")].filter(Boolean);
    if (!targets.length) return;
    let time = "--:--";
    try {
      time = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Lagos",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
    } catch (error) {
      const now = new Date();
      time = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    }
    targets.forEach((el) => {
      el.textContent = time + " WAT";
    });
  }
  updateClock();
  setInterval(updateClock, 30000);

  const header = $("#site-header");
  const progress = $("#scroll-progress");
  function onScroll() {
    const y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 60);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, y / max) : 0;
      progress.style.transform = "scaleX(" + ratio + ")";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const menuToggle = $("#menu-toggle");
  const menuClose = $("#menu-close");
  const mobileMenu = $("#mobile-menu");

  function openMenu() {
    document.body.classList.add("menu-open");
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "true");
    if (mobileMenu) mobileMenu.setAttribute("aria-hidden", "false");
  }
  function closeMenu() {
    document.body.classList.remove("menu-open");
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
    if (mobileMenu) mobileMenu.setAttribute("aria-hidden", "true");
  }
  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      if (document.body.classList.contains("menu-open")) closeMenu();
      else openMenu();
    });
  }
  if (menuClose) menuClose.addEventListener("click", closeMenu);
  if (mobileMenu) {
    $$("a", mobileMenu).forEach((link) => link.addEventListener("click", closeMenu));
  }
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  const navLinks = $$(".nav a");
  const navSections = navLinks
    .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
    .filter(Boolean);
  if ("IntersectionObserver" in window && navSections.length) {
    const navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (link) {
            link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    navSections.forEach((section) => navObserver.observe(section));
  }

  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  function animateStat(el) {
    const target = parseInt(el.dataset.count, 10) || 0;
    const duration = 1400;
    const start = performance.now();
    function frame(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = String(target);
    }
    requestAnimationFrame(frame);
  }

  const statsEl = $(".stats");
  if (statsEl) {
    const numbers = $$(".stat-num", statsEl);
    if ("IntersectionObserver" in window) {
      let started = false;
      const statsObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !started) {
              started = true;
              numbers.forEach(animateStat);
              statsObserver.disconnect();
            }
          });
        },
        { threshold: 0.4 }
      );
      statsObserver.observe(statsEl);
    } else {
      numbers.forEach((el) => {
        el.textContent = el.dataset.count;
      });
    }
  }

  const filters = $$(".filter");
  const projects = $$(".project");
  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      const filter = button.dataset.filter;
      filters.forEach(function (btn) {
        const active = btn === button;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
      projects.forEach(function (card) {
        const cats = (card.dataset.cat || "").split(/\s+/);
        const show = filter === "all" || cats.indexOf(filter) !== -1;
        card.classList.toggle("is-hidden", !show);
      });
    });
  });

  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    $$(".project-media").forEach(function (media) {
      media.addEventListener("mousemove", function (event) {
        const rect = media.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        media.style.transform =
          "perspective(1000px) rotateX(" + (-y * 2.6).toFixed(2) + "deg) rotateY(" + (x * 2.6).toFixed(2) + "deg)";
      });
      media.addEventListener("mouseleave", function () {
        media.style.transform = "";
      });
    });
  }

  const cursorDot = $("#cursor-dot");
  const cursorRing = $("#cursor-ring");
  if (cursorDot && cursorRing && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    window.addEventListener("mousemove", function (event) {
      mouseX = event.clientX;
      mouseY = event.clientY;
      cursorDot.style.transform =
        "translate3d(" + mouseX + "px, " + mouseY + "px, 0) translate(-50%, -50%)";
      document.body.classList.add("cursor-on");
    });
    (function loop() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      cursorRing.style.transform =
        "translate3d(" + ringX.toFixed(2) + "px, " + ringY.toFixed(2) + "px, 0) translate(-50%, -50%)";
      requestAnimationFrame(loop);
    })();
    $$("a, button, .project-media, .sq").forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        document.body.classList.add("cursor-hover");
      });
      el.addEventListener("mouseleave", function () {
        document.body.classList.remove("cursor-hover");
      });
    });
    document.addEventListener("mouseleave", function () {
      document.body.classList.remove("cursor-on");
    });
  }

  const email = "salmansanusi90@gmail.com";
  const toast = $("#toast");
  let toastTimer = null;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2200);
  }

  const copyButton = $("#copy-email");
  if (copyButton) {
    copyButton.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(
          function () {
            showToast("Email copied");
          },
          function () {
            fallbackCopy();
          }
        );
      } else {
        fallbackCopy();
      }
      function fallbackCopy() {
        const field = document.createElement("textarea");
        field.value = email;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        try {
          document.execCommand("copy");
          showToast("Email copied");
        } catch (error) {
          showToast("Copy failed — select it manually");
        }
        document.body.removeChild(field);
      }
    });
  }

  function initChess() {
    const boardEl = $("#chess-board");
    if (!boardEl) return;
    const statusEl = $("#chess-status");
    const evalEl = $("#chess-eval");
    const movesEl = $("#chess-moves");
    const ranksEl = $("#chess-ranks");
    const filesEl = $("#chess-files");
    const promoEl = $("#chess-promo");
    const hintButton = $("#chess-hint");
    const newButton = $("#chess-new");
    const undoButton = $("#chess-undo");
    const flipButton = $("#chess-flip");
    const levelButtons = $$("#chess-level [data-level]");

    if (typeof window.Chess !== "function") {
      if (statusEl) statusEl.textContent = "The chess engine could not load.";
      return;
    }

    const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
    const MATERIAL = { p: 1, n: 3, b: 3, r: 5, q: 9 };
    const FILES = "abcdefgh";
    const ABORT = { aborted: true };

    let game = new window.Chess();
    let flipped = false;
    let selected = null;
    let legalMoves = [];
    let lastMove = null;
    let hintMove = null;
    let pendingPromo = null;
    let thinking = false;
    let gameOver = false;
    let level = 2;
    let searchDeadline = 0;
    let searchNodes = 0;

    function setStatus(html) {
      if (statusEl) statusEl.innerHTML = html;
    }

    function squareAt(row, col) {
      if (flipped) return FILES[7 - col] + (row + 1);
      return FILES[col] + (8 - row);
    }

    function sizePieces() {
      const width = boardEl.clientWidth;
      if (width) {
        boardEl.style.setProperty("--piece-size", Math.round((width / 8) * 0.74) + "px");
      }
    }

    function updateEval() {
      if (!evalEl) return;
      let score = 0;
      const board = game.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c];
          if (!piece) continue;
          score += (piece.color === "w" ? 1 : -1) * (MATERIAL[piece.type] || 0);
        }
      }
      if (score === 0) evalEl.textContent = "Even";
      else evalEl.textContent = (score > 0 ? "+" : "") + score;
    }

    function renderMoves() {
      if (!movesEl) return;
      const history = game.history();
      if (!history.length) {
        movesEl.innerHTML =
          '<span class="mnum">—</span><span class="m">No moves yet.</span><span class="m"></span>';
        return;
      }
      let html = "";
      for (let i = 0; i < history.length; i += 2) {
        html +=
          '<span class="mnum">' +
          (Math.floor(i / 2) + 1) +
          '.</span><span class="m">' +
          history[i] +
          '</span><span class="m">' +
          (history[i + 1] || "") +
          "</span>";
      }
      movesEl.innerHTML = html;
      movesEl.scrollTop = movesEl.scrollHeight;
    }

    function render() {
      boardEl.innerHTML = "";
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const square = squareAt(row, col);
          const piece = game.get(square);
          const isLight = (row + col) % 2 === 0;
          const cell = document.createElement("button");
          cell.type = "button";
          cell.className = "sq " + (isLight ? "light" : "dark");
          cell.dataset.square = square;
          cell.setAttribute(
            "aria-label",
            square +
              (piece
                ? " " + (piece.color === "w" ? "white " : "black ") + piece.type
                : " empty")
          );
          if (selected === square) cell.classList.add("sel");
          if (lastMove && (lastMove.from === square || lastMove.to === square)) {
            cell.classList.add("last");
          }
          if (hintMove && (hintMove.from === square || hintMove.to === square)) {
            cell.classList.add("hint");
          }
          const legal = legalMoves.filter(function (move) {
            return move.to === square;
          })[0];
          if (legal) {
            const isCapture = legal.captured || (legal.flags && legal.flags.indexOf("e") !== -1);
            cell.classList.add(isCapture ? "capture" : "move");
          }
          if (piece) {
            const span = document.createElement("span");
            span.className = "piece " + (piece.color === "w" ? "w" : "b");
            const img = document.createElement("img");
            img.src = "assets/chess/" + piece.color + piece.type + ".png";
            img.alt = "";
            span.appendChild(img);
            cell.appendChild(span);
          }
          if (
            piece &&
            piece.type === "k" &&
            piece.color === game.turn() &&
            game.in_check()
          ) {
            cell.classList.add("check");
          }
          cell.addEventListener("click", function () {
            onSquare(square);
          });
          boardEl.appendChild(cell);
        }
      }

      if (ranksEl) {
        const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
        ranksEl.innerHTML = ranks.map((n) => "<span>" + n + "</span>").join("");
      }
      if (filesEl) {
        const files = flipped ? ["h", "g", "f", "e", "d", "c", "b", "a"] : FILES.split("");
        filesEl.innerHTML = files.map((f) => "<span>" + f + "</span>").join("");
      }

      updateEval();
      renderMoves();
      sizePieces();
    }

    function finishIfOver() {
      if (game.in_checkmate()) {
        gameOver = true;
        thinking = false;
        const winner = game.turn() === "w" ? "Black" : "White";
        setStatus("<strong>Checkmate.</strong> " + winner + " wins.");
        render();
        return true;
      }
      if (game.in_stalemate()) {
        gameOver = true;
        thinking = false;
        setStatus("<strong>Stalemate.</strong> Draw.");
        render();
        return true;
      }
      if (typeof game.insufficient_material === "function" && game.insufficient_material()) {
        gameOver = true;
        thinking = false;
        setStatus("<strong>Draw.</strong> Insufficient material.");
        render();
        return true;
      }
      if (typeof game.in_threefold_repetition === "function" && game.in_threefold_repetition()) {
        gameOver = true;
        thinking = false;
        setStatus("<strong>Draw.</strong> Threefold repetition.");
        render();
        return true;
      }
      if (game.in_draw()) {
        gameOver = true;
        thinking = false;
        setStatus("<strong>Draw.</strong>");
        render();
        return true;
      }
      return false;
    }

    function openPromo(from, to) {
      pendingPromo = { from: from, to: to };
      if (promoEl) {
        promoEl.classList.add("is-open");
        promoEl.setAttribute("aria-hidden", "false");
      }
    }

    function closePromo() {
      pendingPromo = null;
      if (promoEl) {
        promoEl.classList.remove("is-open");
        promoEl.setAttribute("aria-hidden", "true");
      }
    }

    function makeMove(from, to, promotion) {
      const move = game.move({ from: from, to: to, promotion: promotion || "q" });
      if (!move) return;
      lastMove = { from: move.from, to: move.to };
      selected = null;
      legalMoves = [];
      hintMove = null;
      closePromo();
      render();
      if (finishIfOver()) return;
      thinking = true;
      setStatus("Mahoraga is thinking…");
      setTimeout(botMove, 240);
    }

    function onSquare(square) {
      if (thinking || gameOver) return;
      if (selected) {
        const options = legalMoves.filter(function (move) {
          return move.to === square;
        });
        if (options.length) {
          const needsPromotion = options.some(function (move) {
            return move.promotion;
          });
          if (needsPromotion) {
            openPromo(selected, square);
            return;
          }
          makeMove(selected, square);
          return;
        }
      }
      const piece = game.get(square);
      if (piece && piece.color === game.turn()) {
        selected = square;
        legalMoves = game.moves({ square: square, verbose: true });
        hintMove = null;
      } else {
        selected = null;
        legalMoves = [];
      }
      render();
    }

    function orderMoves(moves) {
      return moves.sort(function (a, b) {
        const aScore = (a.captured ? VALUE[a.captured] : 0) * 10 + (a.promotion ? 800 : 0);
        const bScore = (b.captured ? VALUE[b.captured] : 0) * 10 + (b.promotion ? 800 : 0);
        return bScore - aScore;
      });
    }

    function evaluate(g) {
      if (g.in_checkmate()) return -100000;
      if (g.in_draw()) return 0;
      let score = 0;
      const board = g.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = board[r][c];
          if (!piece) continue;
          const sign = piece.color === "w" ? 1 : -1;
          let value = VALUE[piece.type];
          if (piece.type === "n" || piece.type === "b") {
            value += Math.round((3.5 - Math.abs(c - 3.5)) * 6 + (3.5 - Math.abs(r - 3.5)) * 6);
          }
          if (piece.type === "p") {
            const advance = piece.color === "w" ? 6 - r : r - 1;
            value += advance * 6;
          }
          score += sign * value;
        }
      }
      return g.turn() === "w" ? score : -score;
    }

    function search(g, depth, alpha, beta) {
      searchNodes++;
      if ((searchNodes & 255) === 0 && Date.now() > searchDeadline) throw ABORT;
      if (g.in_checkmate()) return -100000 - depth;
      if (g.in_draw()) return 0;
      if (depth <= 0) return evaluate(g);
      const moves = orderMoves(g.moves({ verbose: true }));
      if (!moves.length) return 0;
      let best = -Infinity;
      for (let i = 0; i < moves.length; i++) {
        const move = moves[i];
        g.move(move);
        let score;
        try {
          score = -search(g, depth - 1, -beta, -alpha);
        } finally {
          g.undo();
        }
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }

    function rootSearch(g, depth) {
      const moves = orderMoves(g.moves({ verbose: true }));
      let bestScore = -Infinity;
      let bestMoves = [];
      for (let i = 0; i < moves.length; i++) {
        const move = moves[i];
        g.move(move);
        let score;
        try {
          score = -search(g, depth - 1, -Infinity, Infinity);
        } finally {
          g.undo();
        }
        if (score > bestScore + 0.01) {
          bestScore = score;
          bestMoves = [move];
        } else if (Math.abs(score - bestScore) <= 0.01) {
          bestMoves.push(move);
        }
      }
      if (!bestMoves.length) return null;
      return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    function chooseBestMove(maxDepth, budget) {
      searchDeadline = Date.now() + budget;
      searchNodes = 0;
      let best = null;
      for (let depth = 1; depth <= maxDepth; depth++) {
        try {
          const result = rootSearch(game, depth);
          if (result) best = result;
        } catch (error) {
          if (error !== ABORT) throw error;
          break;
        }
      }
      return best;
    }

    function randomMove(moves) {
      const captures = moves.filter(function (move) {
        return move.captured;
      });
      const pool = captures.length && Math.random() < 0.65 ? captures : moves;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function botMove() {
      if (game.game_over()) {
        thinking = false;
        finishIfOver();
        return;
      }
      const moves = game.moves({ verbose: true });
      if (!moves.length) {
        thinking = false;
        finishIfOver();
        return;
      }
      let chosen = null;
      if (level === 1) {
        chosen = randomMove(moves);
      } else {
        chosen = chooseBestMove(level === 2 ? 2 : 3, level === 2 ? 600 : 1200);
        if (!chosen) chosen = randomMove(moves);
      }
      const move = game.move(chosen);
      lastMove = { from: move.from, to: move.to };
      thinking = false;
      render();
      if (finishIfOver()) return;
      if (game.in_check()) setStatus("<strong>Check!</strong> Your move.");
      else setStatus("Your move.");
    }

    function newGame() {
      game = new window.Chess();
      flipped = false;
      selected = null;
      legalMoves = [];
      lastMove = null;
      hintMove = null;
      pendingPromo = null;
      thinking = false;
      gameOver = false;
      closePromo();
      setStatus("You're White. Make your move.");
      render();
    }

    function undoMove() {
      if (thinking) return;
      if (!game.history().length) return;
      game.undo();
      if (game.turn() === "b" && game.history().length) game.undo();
      selected = null;
      legalMoves = [];
      hintMove = null;
      gameOver = false;
      closePromo();
      const history = game.history({ verbose: true });
      const last = history[history.length - 1];
      lastMove = last ? { from: last.from, to: last.to } : null;
      render();
      setStatus("Move undone. Your move.");
    }

    function flipBoard() {
      flipped = !flipped;
      selected = null;
      legalMoves = [];
      render();
    }

    function showHint() {
      if (thinking || gameOver || game.turn() !== "w") return;
      setStatus("Looking for a good move…");
      if (hintButton) hintButton.disabled = true;
      setTimeout(function () {
        const move = chooseBestMove(2, 500);
        if (hintButton) hintButton.disabled = false;
        if (!move) {
          setStatus("No hint available.");
          return;
        }
        hintMove = { from: move.from, to: move.to };
        selected = null;
        legalMoves = [];
        render();
        setStatus("Try <strong>" + move.san + "</strong>.");
      }, 30);
    }

    if (newButton) newButton.addEventListener("click", newGame);
    if (undoButton) undoButton.addEventListener("click", undoMove);
    if (flipButton) flipButton.addEventListener("click", flipBoard);
    if (hintButton) hintButton.addEventListener("click", showHint);

    levelButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        level = parseInt(button.dataset.level, 10) || 2;
        levelButtons.forEach(function (btn) {
          btn.classList.toggle("is-active", btn === button);
        });
        if (!gameOver) {
          setStatus("Difficulty: <strong>" + button.textContent + "</strong>. Your move.");
        }
      });
    });

    if (promoEl) {
      $$("[data-piece]", promoEl).forEach(function (button) {
        button.addEventListener("click", function () {
          if (!pendingPromo) return;
          const from = pendingPromo.from;
          const to = pendingPromo.to;
          const piece = button.dataset.piece;
          closePromo();
          makeMove(from, to, piece);
        });
      });
      promoEl.addEventListener("click", function (event) {
        if (event.target === promoEl) {
          closePromo();
          render();
        }
      });
    }

    if ("ResizeObserver" in window) {
      new ResizeObserver(sizePieces).observe(boardEl);
    } else {
      window.addEventListener("resize", sizePieces);
    }

    setStatus("You're White. Make your move.");
    render();
  }

  initChess();
})();
