// Shared by the player and operator pages: a card is fully determined by its short code,
// so the operator can rebuild any player's card without a server.
(function () {
  const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L to avoid misreading
  const CODE_LEN = 5;

  function newCode() {
    const bytes = new Uint32Array(CODE_LEN);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
  }

  function normalize(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
      .replace(/0/g, 'O').replace(/[1IL]/g, 'J').slice(0, CODE_LEN);
  }
  const isValid = (code) => code.length === CODE_LEN && [...code].every((c) => ALPHABET.includes(c));

  // cyrb53-style hash → 4 seeds for sfc32, a small well-mixed PRNG
  function seeds(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (const ch of 'bingo-dataglobal:' + str) {
      const k = ch.charCodeAt(0);
      h1 = Math.imul(h1 ^ k, 2654435761);
      h2 = Math.imul(h2 ^ k, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return [h1 >>> 0, h2 >>> 0, (h1 ^ h2) >>> 0, (h1 + h2) >>> 0];
  }
  function sfc32(a, b, c, d) {
    return function () {
      a |= 0; b |= 0; c |= 0; d |= 0;
      const t = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  }

  // 5 columns (B 1-15 … O 61-75), five sorted numbers each, center free (0)
  function cardFromCode(code) {
    const rand = sfc32(...seeds(code));
    for (let i = 0; i < 12; i++) rand(); // warm up
    const cols = [0, 1, 2, 3, 4].map((c) => {
      const pool = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, 5).sort((a, b) => a - b);
    });
    cols[2][2] = 0;
    return cols;
  }

  window.Carton = { newCode, normalize, isValid, cardFromCode, LETTERS: ['B', 'I', 'N', 'G', 'O'] };
})();
