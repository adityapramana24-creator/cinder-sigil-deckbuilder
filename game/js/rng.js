// Cinder Sigil — seeded random numbers (mulberry32).
// Every run of the game is driven by one RNG created from the run seed,
// so a fixed seed always deals the same hands, map and rewards.
(function (global) {
  var C = (global.Cinder = global.Cinder || {});

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // An RNG object: next() in [0,1), int(n) in [0,n), pick(arr), shuffle(arr).
  function makeRng(seed) {
    var next = mulberry32(seed);
    return {
      next: next,
      int: function (n) {
        return Math.floor(next() * n);
      },
      range: function (lo, hi) {
        return lo + Math.floor(next() * (hi - lo + 1));
      },
      pick: function (arr) {
        return arr[Math.floor(next() * arr.length)];
      },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1));
          var t = a[i];
          a[i] = a[j];
          a[j] = t;
        }
        return a;
      },
    };
  }

  C.makeRng = makeRng;
})(typeof window !== 'undefined' ? window : globalThis);
