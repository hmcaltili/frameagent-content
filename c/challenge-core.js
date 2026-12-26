/* Frame Agent · Hide & Seek challenge core
 * Shared by the web find page (content.articgamestudio.com/c/) and the game.
 * A challenge is a small object, signed, deflated and written as base32 so it
 * can live in a link:  https://content.articgamestudio.com/c/<paintingId>/#c-z<base32>
 * (the painting folder only changes the link preview image; the code is the source of truth)
 *
 *   { v:2, p:"p4", x:0.42, y:0.31, s:0.07, r:0, col:"#1f2a55", g:"<sig>" }
 *   p   painting id (must exist in PAINTINGS on both sides)
 *   x,y agent centre, 0..1 of painting width / height
 *   s   agent width as a share of painting width
 *   r   rotation in degrees
 *   col agent colour, picked from the painting
 *   k   symbol, only when it is not the agent: h heart, s star, c cat, b butterfly, k key
 *       (outside the signature on purpose: older app versions still open the link and show the agent)
 *   g   signature (first 5 bytes of SHA-256 over KEY + fields), hex
 */
(function (root) {
  'use strict';

  // Same key in the game build and on this page. It stops casual forging only;
  // anyone who reads this file can find it.
  var KEY = 'frameagent-hs-2026';

  // The 100 game paintings. frame: [border, paintingWidth, paintingHeight] in pixels of the
  // framed image (game: assets/hd/<id>.webp, web: c/paintings/<id>.jpg, same size).
  // Agent coordinates are always relative to the painting itself, never the frame.
  // lv: the game level that has this painting (it must be cleared before hiding in it).
  var PAINTINGS = {
    p1: { title: "Girl with a Pearl Earring", artist: "Johannes Vermeer", year: "c. 1665", lv: 1, frame: [130, 1323, 1739] },
    p2: { title: "The Scream", artist: "Edvard Munch", year: "1893", lv: 2, frame: [130, 1397, 1739] },
    p3: { title: "Whistler's Mother", artist: "James McNeill Whistler", year: "1871", lv: 3, frame: [130, 1739, 1545] },
    p4: { title: "The Starry Night", artist: "Vincent van Gogh", year: "1889", lv: 4, frame: [130, 1739, 1368] },
    p5: { title: "American Gothic", artist: "Grant Wood", year: "1930", lv: 5, frame: [130, 1434, 1739] },
    p6: { title: "The Kiss", artist: "Gustav Klimt", year: "1907\u20131908", lv: 6, frame: [130, 1732, 1739] },
    p7: { title: "Sunflowers", artist: "Vincent van Gogh", year: "1888", lv: 7, frame: [130, 1329, 1739] },
    p8: { title: "The Great Wave off Kanagawa", artist: "Katsushika Hokusai", year: "c. 1831", lv: 8, frame: [130, 1739, 1183] },
    p9: { title: "The Milkmaid", artist: "Johannes Vermeer", year: "c. 1658", lv: 9, frame: [130, 1578, 1739] },
    p10: { title: "The Arnolfini Portrait", artist: "Jan van Eyck", year: "1434", lv: 10, frame: [130, 1262, 1739] },
    p11: { title: "Napoleon Crossing the Alps", artist: "Jacques-Louis David", year: "1801", lv: 11, frame: [100, 1133, 1331] },
    p12: { title: "The Boulevard Montmartre on a Winter Morning", artist: "Camille Pissarro", year: "1897", lv: 12, frame: [130, 1739, 1395] },
    p13: { title: "Caf\u00e9 Terrace at Night", artist: "Vincent van Gogh", year: "1888", lv: 13, frame: [130, 1386, 1739] },
    p14: { title: "Primavera", artist: "Sandro Botticelli", year: "c. 1480", lv: 14, frame: [130, 1739, 1163] },
    p15: { title: "A Sunday Afternoon on the Island of La Grande Jatte", artist: "Georges Seurat", year: "1884\u20131886", lv: 15, frame: [130, 1739, 1151] },
    p16: { title: "Impression, Sunrise", artist: "Claude Monet", year: "1872", lv: 16, frame: [130, 1739, 1346] },
    p17: { title: "The Night Watch", artist: "Rembrandt van Rijn", year: "1642", lv: 17, frame: [130, 1739, 1306] },
    p18: { title: "Water Lilies", artist: "Claude Monet", year: "c. 1916", lv: 18, frame: [130, 1739, 1153] },
    p19: { title: "Luncheon of the Boating Party", artist: "Pierre-Auguste Renoir", year: "1880\u20131881", lv: 19, frame: [130, 1739, 1282] },
    p20: { title: "Hunters in the Snow", artist: "Pieter Bruegel the Elder", year: "1565", lv: 20, frame: [130, 1739, 1234] },
    p21: { title: "Mona Lisa", artist: "Leonardo da Vinci", year: "c. 1503\u20131519", lv: 21, frame: [130, 1160, 1739] },
    p22: { title: "The Ballet Class", artist: "Edgar Degas", year: "1871\u20131874", lv: 22, frame: [130, 1557, 1739] },
    p23: { title: "Wanderer above the Sea of Fog", artist: "Caspar David Friedrich", year: "c. 1818", lv: 23, frame: [130, 1464, 1739] },
    p24: { title: "Las Meninas", artist: "Diego Vel\u00e1zquez", year: "1656", lv: 24, frame: [130, 1453, 1739] },
    p25: { title: "The Tower of Babel", artist: "Pieter Bruegel the Elder", year: "1563", lv: 25, frame: [130, 1739, 1280] },
    p26: { title: "Madame Moitessier", artist: "Jean-Auguste-Dominique Ingres", year: "1856", lv: 26, frame: [130, 1327, 1739] },
    p27: { title: "The Swing", artist: "Jean-Honor\u00e9 Fragonard", year: "1767", lv: 27, frame: [130, 1360, 1739] },
    p28: { title: "Starry Night Over the Rh\u00f4ne", artist: "Vincent van Gogh", year: "1888", lv: 28, frame: [130, 1739, 1412] },
    p29: { title: "Ophelia", artist: "John Everett Millais", year: "1851\u20131852", lv: 29, frame: [130, 1739, 1181] },
    p30: { title: "The Lady of Shalott", artist: "John William Waterhouse", year: "1888", lv: 30, frame: [130, 1739, 1336] },
    p37: { title: "Irises", artist: "Vincent van Gogh", year: "1889", lv: 31, frame: [130, 1739, 1343] },
    p31: { title: "Rain, Steam and Speed", artist: "J. M. W. Turner", year: "1844", lv: 32, frame: [130, 1739, 1299] },
    p32: { title: "The Gleaners", artist: "Jean-Fran\u00e7ois Millet", year: "1857", lv: 33, frame: [130, 1739, 1301] },
    p33: { title: "The Ambassadors", artist: "Hans Holbein the Younger", year: "1533", lv: 34, frame: [130, 1739, 1713] },
    p34: { title: "A Bar at the Folies-Berg\u00e8re", artist: "\u00c9douard Manet", year: "1882", lv: 35, frame: [130, 1739, 1299] },
    p35: { title: "Paris Street; Rainy Day", artist: "Gustave Caillebotte", year: "1877", lv: 36, frame: [130, 1739, 1318] },
    p36: { title: "The Sleeping Gypsy", artist: "Henri Rousseau", year: "1897", lv: 37, frame: [130, 1739, 1111] },
    p38: { title: "The Fighting Temeraire", artist: "J. M. W. Turner", year: "1839", lv: 38, frame: [130, 1739, 1278] },
    p39: { title: "View of Delft", artist: "Johannes Vermeer", year: "1660\u20131661", lv: 39, frame: [130, 1739, 1443] },
    p40: { title: "The Feast in the House of Levi", artist: "Paolo Veronese", year: "1573", lv: 40, frame: [130, 1739, 731] },
    p41: { title: "Wheat Field with Cypresses", artist: "Vincent van Gogh", year: "1889", lv: 41, frame: [130, 1739, 1383] },
    p42: { title: "The Japanese Footbridge", artist: "Claude Monet", year: "1899", lv: 42, frame: [130, 1739, 1402] },
    p43: { title: "The Third of May 1808", artist: "Francisco Goya", year: "1814", lv: 43, frame: [130, 1739, 1343] },
    p44: { title: "Flaming June", artist: "Frederic Leighton", year: "1895", lv: 44, frame: [130, 1739, 1713] },
    p45: { title: "Portrait of Madame X", artist: "John Singer Sargent", year: "1884", lv: 45, frame: [130, 896, 1739] },
    p46: { title: "Dance at Le Moulin de la Galette", artist: "Pierre-Auguste Renoir", year: "1876", lv: 46, frame: [130, 1739, 1292] },
    p47: { title: "Woman with a Parasol", artist: "Claude Monet", year: "1875", lv: 47, frame: [130, 1400, 1739] },
    p48: { title: "The Last Supper", artist: "Leonardo da Vinci", year: "1495\u20131498", lv: 48, frame: [130, 1739, 906] },
    p49: { title: "The Blue Boy", artist: "Thomas Gainsborough", year: "1770", lv: 49, frame: [130, 1197, 1739] },
    p50: { title: "The Fight Between Carnival and Lent", artist: "Pieter Bruegel the Younger", year: "1616", lv: 50, frame: [130, 1739, 1212] },
    p51: { title: "A Girl with a Watering Can", artist: "Pierre-Auguste Renoir", year: "1876", lv: 51, frame: [130, 1236, 1739] },
    p52: { title: "Field with Poppies", artist: "Vincent van Gogh", year: "1890", lv: 52, frame: [130, 1739, 1341] },
    p53: { title: "The Harvesters", artist: "Pieter Bruegel the Elder", year: "1565", lv: 53, frame: [130, 1739, 1236] },
    p54: { title: "The Astronomer", artist: "Johannes Vermeer", year: "c. 1668", lv: 54, frame: [95, 1093, 1266] },
    p55: { title: "Symphony in White, No. 1", artist: "James McNeill Whistler", year: "1862", lv: 55, frame: [130, 812, 1739] },
    p56: { title: "View of Toledo", artist: "El Greco", year: "c. 1599", lv: 56, frame: [130, 1541, 1739] },
    p57: { title: "The Goldfinch", artist: "Carel Fabritius", year: "1654", lv: 57, frame: [130, 1101, 1739] },
    p58: { title: "Lady with an Ermine", artist: "Leonardo da Vinci", year: "c. 1490", lv: 58, frame: [130, 1234, 1739] },
    p59: { title: "The School of Athens", artist: "Raphael", year: "1511", lv: 59, frame: [130, 1739, 1325] },
    p60: { title: "Woman Reading a Letter", artist: "Johannes Vermeer", year: "c. 1663", lv: 60, frame: [130, 1432, 1739] },
    p61: { title: "Two Sisters (On the Terrace)", artist: "Pierre-Auguste Renoir", year: "1881", lv: 61, frame: [130, 1393, 1739] },
    p62: { title: "The Ninth Wave", artist: "Ivan Aivazovsky", year: "1850", lv: 62, frame: [130, 1739, 1110] },
    p63: { title: "The Drummer Boy", artist: "Thomas Couture", year: "1857", lv: 63, frame: [130, 1284, 1739] },
    p64: { title: "The Basket of Apples", artist: "Paul C\u00e9zanne", year: "c. 1893", lv: 64, frame: [130, 1739, 1369] },
    p65: { title: "Bringing Home the Body of King Karl XII", artist: "Gustaf Cederstr\u00f6m", year: "1884", lv: 65, frame: [130, 1739, 1204] },
    p66: { title: "Almond Blossoms", artist: "Vincent van Gogh", year: "1890", lv: 66, frame: [130, 1739, 1351] },
    p67: { title: "The Procession of the Magi", artist: "Benozzo Gozzoli", year: "c. 1460", lv: 67, frame: [82, 1030, 1096] },
    p68: { title: "Bedroom in Arles", artist: "Vincent van Gogh", year: "1889", lv: 68, frame: [130, 1739, 1336] },
    p69: { title: "Barge Haulers on the Volga", artist: "Ilya Repin", year: "1870\u201373", lv: 69, frame: [130, 1739, 744] },
    p70: { title: "Portrait of Dr. Gachet", artist: "Vincent van Gogh", year: "1890", lv: 70, frame: [130, 1428, 1739] },
    p71: { title: "Mont Sainte-Victoire", artist: "Paul C\u00e9zanne", year: "c. 1904", lv: 71, frame: [130, 1378, 1739] },
    p72: { title: "The Wedding Dance", artist: "Pieter Bruegel the Elder", year: "1566", lv: 72, frame: [130, 1739, 1314] },
    p73: { title: "Haystacks (End of Summer)", artist: "Claude Monet", year: "1891", lv: 73, frame: [130, 1739, 977] },
    p74: { title: "The Umbrellas", artist: "Pierre-Auguste Renoir", year: "c. 1885", lv: 74, frame: [130, 1066, 1739] },
    p75: { title: "Children's Games", artist: "Pieter Bruegel the Elder", year: "1560", lv: 75, frame: [130, 1739, 1232] },
    p76: { title: "The Tortoise Trainer", artist: "Osman Hamdi Bey", year: "1906", lv: 76, frame: [130,  930,  1739] },
    p77: { title: "Two Musician Girls", artist: "Osman Hamdi Bey", year: "1880", lv: 77, frame: [130,  1193,  1739] },
    p78: { title: "Morning in a Pine Forest", artist: "Ivan Shishkin & Konstantin Savitsky", year: "1889", lv: 78, frame: [130,  1739,  1179] },
    p79: { title: "Portrait of an Unknown Woman", artist: "Ivan Kramskoi", year: "1883", lv: 79, frame: [130,  1739,  1310] },
    p80: { title: "The Poor Poet", artist: "Carl Spitzweg", year: "1839", lv: 80, frame: [130,  1739,  1360] },
    p81: { title: "Young Hare", artist: "Albrecht Dürer", year: "1502", lv: 81, frame: [130,  1566,  1739] },
    p82: { title: "Surprised!", artist: "Henri Rousseau", year: "1891", lv: 82, frame: [130,  1739,  1390] },
    p83: { title: "The Horse Fair", artist: "Rosa Bonheur", year: "1852–1855", lv: 83, frame: [130,  1739,  824] },
    p84: { title: "Strolling along the Seashore", artist: "Joaquín Sorolla", year: "1909", lv: 84, frame: [130,  1717,  1739] },
    p85: { title: "The Parasol", artist: "Francisco Goya", year: "1777", lv: 85, frame: [130,  1739,  1205] },
    p86: { title: "Summer", artist: "Giuseppe Arcimboldo", year: "1563", lv: 86, frame: [130,  1314,  1739] },
    p87: { title: "The Fourth Estate", artist: "Giuseppe Pellizza da Volpedo", year: "1901", lv: 87, frame: [130,  1739,  946] },
    p88: { title: "Saudade", artist: "Almeida Júnior", year: "1899", lv: 88, frame: [130,  872,  1739] },
    p89: { title: "The Laughing Cavalier", artist: "Frans Hals", year: "1624", lv: 89, frame: [130,  1424,  1739] },
    p90: { title: "Composition II in Red, Blue and Yellow", artist: "Piet Mondrian", year: "1930", lv: 90, frame: [130,  1716,  1739] },
    p91: { title: "Stańczyk", artist: "Jan Matejko", year: "1862", lv: 91, frame: [130,  1739,  1294] },
    p92: { title: "Storks", artist: "Józef Chełmoński", year: "1900", lv: 92, frame: [130,  1739,  1324] },
    p93: { title: "Sudden Shower over Shin-Ōhashi Bridge", artist: "Utagawa Hiroshige", year: "1857", lv: 93, frame: [130,  1147,  1739] },
    p94: { title: "Red Fuji", artist: "Katsushika Hokusai", year: "c. 1831", lv: 94, frame: [130,  1739,  1174] },
    p95: { title: "Ssireum", artist: "Kim Hong-do", year: "late 18th c.", lv: 95, frame: [130,  1445,  1739] },
    p96: { title: "Seodang", artist: "Kim Hong-do", year: "late 18th c.", lv: 96, frame: [130,  1482,  1739] },
    p97: { title: "The Procession", artist: "Yahya al-Wasiti", year: "1237", lv: 97, frame: [130,  1739,  1726] },
    p98: { title: "The Camel Rider", artist: "Yahya al-Wasiti", year: "1237", lv: 98, frame: [130,  1739,  1699] },
    p99: { title: "The Hay Wain", artist: "John Constable", year: "1821", lv: 99, frame: [130,  1739,  1199] },
    p100: { title: "Breezing Up", artist: "Winslow Homer", year: "1873–1876", lv: 100, frame: [130,  1739,  1094] }
  };

  var A = 'abcdefghijklmnopqrstuvwxyz234567';
  function b32(u8) {
    var s = '', bits = 0, val = 0;
    for (var i = 0; i < u8.length; i++) {
      val = (val << 8) | u8[i]; bits += 8;
      while (bits >= 5) { s += A[(val >>> (bits - 5)) & 31]; bits -= 5; }
    }
    if (bits) s += A[(val << (5 - bits)) & 31];
    return s;
  }
  function unb32(s) {
    var out = [], bits = 0, val = 0;
    for (var i = 0; i < s.length; i++) {
      var k = A.indexOf(s[i]); if (k < 0) continue;
      val = (val << 5) | k; bits += 5;
      if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
    }
    return new Uint8Array(out);
  }
  function pipe(u8, Stream) {
    var r = new Blob([u8]).stream().pipeThrough(new Stream('deflate-raw'));
    return new Response(r).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function fields(o) { return [o.v, o.p, o.x, o.y, o.s, o.r, o.col].join('|'); }
  // Small SHA-256 for web views where crypto.subtle is missing.
  function sha256(bytes) {
    var K = [], H = [], i, j, isP = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return 0; return 1; };
    for (i = 2, j = 0; j < 64; i++) if (isP(i)) { if (j < 8) H[j] = (Math.pow(i, 1 / 2) * 4294967296) | 0; K[j++] = (Math.pow(i, 1 / 3) * 4294967296) | 0; }
    var l = bytes.length, m = new Uint8Array(((l + 9 + 63) >> 6) << 6); m.set(bytes); m[l] = 0x80;
    var dv = new DataView(m.buffer); dv.setUint32(m.length - 4, l * 8); dv.setUint32(m.length - 8, Math.floor(l / 536870912));
    var w = new Array(64), rr = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (var o = 0; o < m.length; o += 64) {
      for (i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (i = 16; i < 64; i++) { var a0 = w[i - 15], a1 = w[i - 2]; w[i] = (w[i - 16] + (rr(a0, 7) ^ rr(a0, 18) ^ (a0 >>> 3)) + w[i - 7] + (rr(a1, 17) ^ rr(a1, 19) ^ (a1 >>> 10))) | 0; }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        var t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32); for (i = 0; i < 8; i++) new DataView(out.buffer).setUint32(i * 4, H[i]); return out;
  }
  function digest(u8) {
    try { if (self.crypto && crypto.subtle && crypto.subtle.digest) return crypto.subtle.digest('SHA-256', u8).catch(function () { return sha256(u8).buffer; }); } catch (e) {}
    return Promise.resolve(sha256(u8).buffer);
  }
  function sign(o) {
    return digest(new TextEncoder().encode(KEY + fields(o))).then(function (h) {
      return Array.prototype.map.call(new Uint8Array(h).slice(0, 5), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function clean(st) {
    var r4 = function (n) { return Math.round(n * 10000) / 10000; };
    var o = { v: 2, p: st.p, x: r4(st.x), y: r4(st.y), s: r4(st.s), r: Math.round(st.r || 0), col: String(st.col).toLowerCase() };
    if (st.k && st.k !== 'a') o.k = st.k;
    return o;
  }
  function valid(o) {
    return o && o.v === 2 && PAINTINGS.hasOwnProperty(o.p) &&
      typeof o.x === 'number' && o.x >= 0 && o.x <= 1 &&
      typeof o.y === 'number' && o.y >= 0 && o.y <= 1 &&
      typeof o.s === 'number' && o.s >= 0.02 && o.s <= 0.2 &&
      typeof o.r === 'number' && Math.abs(o.r) <= 45 &&
      /^#[0-9a-f]{6}$/.test(o.col) && (o.k === undefined || /^[hscbk]$/.test(o.k));
  }

  // state -> code (string starting with "c-")
  function encode(st) {
    var o = clean(st);
    return sign(o).then(function (g) {
      o.g = g;
      var j = new TextEncoder().encode(JSON.stringify(o));
      if (typeof CompressionStream !== 'undefined') {
        return pipe(j, CompressionStream).then(function (z) { return 'c-z' + b32(z); }, function () { return 'c-j' + b32(j); });
      }
      return 'c-j' + b32(j);
    });
  }

  // code or full link -> verified challenge object; rejects with 'unreadable' | 'forged'
  function decode(code) {
    code = String(code || '').trim().replace(/^.*#/, '').toLowerCase();
    if (code.indexOf('c-') !== 0) return Promise.reject('unreadable');
    var u = unb32(code.slice(3));
    var p = code[2] === 'z' ? pipe(u, DecompressionStream) : Promise.resolve(u);
    return p.then(function (b) { return JSON.parse(new TextDecoder().decode(b)); })
      .catch(function () { throw 'unreadable'; })
      .then(function (o) {
        if (!valid(o)) throw 'unreadable';
        return sign(o).then(function (g) { if (g !== o.g) throw 'forged'; return o; });
      });
  }

  // Draws the agent (one colour + a very soft dark outline) onto ctx.
  // ctx is in painting pixels (W x H). agentImg: alpha mask PNG.
  function drawAgent(ctx, st, W, H, agentImg) {
    var aw = st.s * W, ah = aw * (agentImg.naturalHeight / agentImg.naturalWidth);
    var w = Math.ceil(aw), h = Math.ceil(ah), o = Math.max(1.2, aw * 0.014), P = Math.ceil(o) + 2;
    var fill = document.createElement('canvas'); fill.width = w; fill.height = h;
    var fc = fill.getContext('2d');
    fc.fillStyle = st.col; fc.fillRect(0, 0, w, h);
    fc.globalCompositeOperation = 'destination-in'; fc.drawImage(agentImg, 0, 0, w, h);
    var ring = document.createElement('canvas'); ring.width = w + P * 2; ring.height = h + P * 2;
    var rc = ring.getContext('2d');
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; rc.drawImage(agentImg, P + Math.cos(a) * o, P + Math.sin(a) * o, w, h); }
    rc.globalCompositeOperation = 'source-in'; rc.fillStyle = 'rgba(0,0,0,.32)'; rc.fillRect(0, 0, ring.width, ring.height);
    ctx.save();
    ctx.translate(st.x * W, st.y * H); ctx.rotate((st.r || 0) * Math.PI / 180);
    ctx.drawImage(ring, -aw / 2 - P, -ah / 2 - P); ctx.drawImage(fill, -aw / 2, -ah / 2);
    ctx.restore();
    return { aw: aw, ah: ah };
  }

  // Is the point (painting pixels) on the agent? pad: extra margin as share of size.
  function hit(st, W, H, agentImg, px, py, pad) {
    pad = pad == null ? 0.25 : pad;
    var aw = st.s * W, ah = aw * (agentImg.naturalHeight / agentImg.naturalWidth);
    var dx = px - st.x * W, dy = py - st.y * H, r = -(st.r || 0) * Math.PI / 180;
    var u = (dx * Math.cos(r) - dy * Math.sin(r)) / aw + 0.5, v = (dx * Math.sin(r) + dy * Math.cos(r)) / ah + 0.5;
    return u > -pad && u < 1 + pad && v > -pad && v < 1 + pad;
  }

  var api = { PAINTINGS: PAINTINGS, SIZE: [0.04, 0.12], _sha256: sha256, encode: encode, decode: decode, drawAgent: drawAgent, hit: hit, valid: valid, clean: clean,
    // lang + symbol pick the link preview card (c/p6-tr-h/): title in the sender's language, symbol on the image
    link: function (code, p, lang, k) {
      var L = /^(en|tr|es|fr|de|it|pt|nl|pl|ru|ja|ko|ar)$/.test(lang || '') ? lang : 'en';
      return 'https://content.articgamestudio.com/c/' + (p ? p + '-' + L + '-' + (k || 'a') + '/' : '') + '#' + code; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FAChallenge = api;
})(typeof self !== 'undefined' ? self : this);
