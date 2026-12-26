/* Regras da cobra, sem desenho. Funciona no navegador e no teste. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Cobra = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  var OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

  function create(opts) {
    opts = opts || {};
    var cols = opts.cols || 21;
    var rows = opts.rows || 21;
    var rng = opts.rng || Math.random;
    var len = Math.min(opts.length || 4, cols - 1);
    var y = Math.floor(rows / 2);
    var headX = len;
    var snake = [];
    for (var i = 0; i < len; i++) snake.push({ x: headX - i, y: y });
    var state = {
      cols: cols,
      rows: rows,
      snake: snake,
      dir: "right",
      nextDir: "right",
      food: null,
      score: 0,
      alive: true,
      won: false,
      reason: "",
      tick: 0,
      rng: rng,
    };
    placeFood(state);
    return state;
  }

  function placeFood(state) {
    var taken = {};
    for (var i = 0; i < state.snake.length; i++) {
      var p = state.snake[i];
      taken[p.x + "," + p.y] = true;
    }
    var free = [];
    for (var y = 0; y < state.rows; y++) {
      for (var x = 0; x < state.cols; x++) {
        if (!taken[x + "," + y]) free.push({ x: x, y: y });
      }
    }
    if (!free.length) {
      state.food = null;
      state.won = true;
      return;
    }
    var pick = free[Math.floor(state.rng() * free.length) % free.length];
    state.food = { x: pick.x, y: pick.y };
  }

  function turn(state, dir) {
    if (!DIRS[dir] || !state.alive || state.won) return false;
    if (dir === OPPOSITE[state.dir]) return false;
    state.nextDir = dir;
    return true;
  }

  function step(state) {
    if (!state.alive || state.won) return state;
    state.dir = state.nextDir;
    var d = DIRS[state.dir];
    var head = state.snake[0];
    var nx = head.x + d.x;
    var ny = head.y + d.y;
    state.tick += 1;
    if (nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows) {
      state.alive = false;
      state.reason = "parede";
      return state;
    }
    var eat = state.food && nx === state.food.x && ny === state.food.y;
    var limit = eat ? state.snake.length : state.snake.length - 1;
    for (var i = 0; i < limit; i++) {
      if (state.snake[i].x === nx && state.snake[i].y === ny) {
        state.alive = false;
        state.reason = "corpo";
        return state;
      }
    }
    state.snake.unshift({ x: nx, y: ny });
    if (eat) {
      state.score += 10;
      placeFood(state);
    } else {
      state.snake.pop();
    }
    return state;
  }

  return { create: create, turn: turn, step: step, DIRS: DIRS };
});
