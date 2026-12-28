// Port Ward. Windows are painted at room scale, trim is instanced across the city.
// Keep the playable footprint clear at street level and reserve the wall centres
// for advertising. Do not consume the world generator's random stream.
function createTowers({ THREE, GB, canvasTex, mulberry32, hash2, inst, speckle, roofGB, ACs, antennas, blinkPts }) {
  const PI = Math.PI;
  const steel = [], lamps = [], halos = [];
  const shells = Array.from({ length: 5 }, () => new GB());
  const palettes = [
    // panel, glass, structural finish, window light
    ['#354458', '#142335', 0x628299, '#bceaff'],
    ['#515c68', '#203044', 0xabb7c2, '#e2f3ff'],
    ['#313c51', '#111d2a', 0x476684, '#95d8ff'],
    ['#474357', '#242438', 0x92605b, '#ffdfb1'],
    ['#365155', '#142734', 0x50808b, '#fff3b9']
  ];
  const accents = [0x72faff, 0xff3a51, 0xb1deff, 0xff60bb, 0xffba63];
  const graphite = 0x283441, titanium = 0x7e8da0;
  function windows(type) {
    const R = mulberry32(250 + type), [panel, glass, , light] = palettes[type];
    const cells = [];
    for (let r = 0; r < 16; r++) {
      const busy = R() < .17 ? .85 : .11 + .29 * R();
      const tint = R() < .82 ? light : R() < .5 ? '#ffe2b2' : '#9cc8fc';
      for (let c = 0; c < 8; c++) {
        const on = R() < busy;
        cells.push({ x: c * 64, y: r * 64, glow: on ? .37 + .63 * R() : .035 + .095 * R(),
          tint, blind: R() > .73, occupied: R() < .87, offset: R() * 31 });
      }
    }
    const pass = emissive => canvasTex(512, 1024, (g, W, H) => {
      function rect(c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
      rect(emissive ? '#000' : panel, 0, 0, W, H);
      const gap = [1, 7, 2, 5, 1][type], sill = [7, 13, 16, 10, 12][type];
      const w = 64 - 2 * gap, h = 64 - sill * 2;
      for (const cell of cells) {
        const {x, y, glow, tint, blind, occupied, offset} = cell;
        const l = x + gap, t = y + sill;
        if (!emissive) {
          rect('rgba(0,0,0,.29)', x, y, 64, 2);
          rect('rgba(255,255,255,.21)', x, y + 2, 64, 1);
          rect('rgba(0,0,0,.21)', x, y, 1, 64);
          rect('#0b1721', l - 2, t - 3, w + 4, h + 6);
          rect('#89909d', l - 1, t + h + 3, w + 2, 1);
          if (type === 2 || type === 3) {
            for (let i = 0; i < 3; i++) rect('#232838', x, y + i * 2 + 3, 64, 1);
          }
        }
        g.globalAlpha = emissive ? glow : 1;
        rect(emissive ? tint : glass, l, t, w, h);
        g.globalAlpha = 1;
        const shade = g.createLinearGradient(0, t, 0, t + h);
        shade.addColorStop(0, 'rgba(0,0,0,.54)');
        shade.addColorStop(.20, emissive ? 'rgba(0,0,0,.12)' : 'rgba(192,226,255,.23)');
        shade.addColorStop(1, 'rgba(2,8,16,.63)');
        rect(shade, l, t, w, h);
        if (emissive && glow > .3) rect('rgba(255,255,255,.66)', l + 5, t + 4, w * .54, 2);
        if (occupied) {
          rect('rgba(6,10,17,.56)', l + offset, t + h - 7, 15, 7);
          rect('rgba(6,10,17,.4)', l + offset + 4, t + h - 13, 6, 6);
        }
        if (blind) for (let k = 0; k < h * .74; k += 4) rect('rgba(2,8,16,.43)', l, t + k, w, 2);
        rect('#0b131e', l + w / 2, t, 2, h);
        if (type !== 2) rect('rgba(6,10,17,.72)', l, t + h * .24, w, 1);
      }
      if (!emissive) speckle(g, W, H, 8000, .075, R);
    }, true);
    return new THREE.MeshStandardMaterial({ map: pass(false), emissiveMap: pass(true),
      emissive: 0xffffff, emissiveIntensity: 1.64, roughness: type === 0 ? .27 : .38,
      metalness: .49, envMapIntensity: .58 });
  }

  // Local axes of a facade are horizontal along the wall, vertical, outward.
  // Store a second rotation for braces that lean in the wall's own plane.
  function add(x, z, w, d, h, base, style) {
    const R = mulberry32(Math.floor(hash2(x, z) * 2147483647));
    const type = Math.floor(R() * shells.length);
    const trim = palettes[type][2], neon = accents[Math.floor(R() * accents.length)];
    const tall = h > 42, tower = h > 76;
    const form = Math.floor(R() * 5);
    const gb = shells[type];
    const deck = tall && form !== 1 ? h * (.83 + R() * .07) : h;
    const levels = Math.max(1, Math.round((deck - base) / 3.45));
    const floor = (deck - base) / levels;
    const texW = 8 * (2.6 + R() * 1.25);
    const offset = { uo: Math.floor(R() * 8) / 8, vo: (Math.floor(R() * 16) - base / floor) / 16 };
    const shell = (cx, cz, width, depth, lo, hi) => {
      const u = width / 2, v = depth / 2;
      gb.box(cx - u, lo, cz - v, cx + u, hi, cz + v, texW, floor * 16, offset);
      roofGB.top(cx - u, cz - v, cx + u, cz + v, hi, 6);
    };
    const belt = (height, thickness, overhang, color) =>
      steel.push([x, height, z, 0, w + overhang * 2, thickness, d + overhang * 2, color]);
    shell(x, z, w, d, base, deck);
    belt(deck - .52, .98, .48, graphite);
    belt(deck - .06, .12, .53, trim);
    const podium = base + Math.min(levels - 1, 2) * floor;
    if (levels > 3) {
      belt(podium, 1.05, .58, graphite);
      belt(podium + .44, .16, .62, titanium);
    }
    if (levels > 6) {
      const step = [8, 7, 4, 5, 9][form];
      for (let i = step; i < levels - 1; i += step) {
        const y = base + floor * i;
        belt(y, form === 1 ? 1.6 : .78, .45, form === 2 ? trim : graphite);
        if (form === 1 || form === 3) belt(y + 1, .25, .46, trim);
      }
    }
    // Service risers, reinforced corners, external trusses, narrow light wells.
    const landmark = w >= 43;
    const lit = landmark || R() < (tall ? .68 : .16);
    const axis = !landmark && R() > .5 ? 1 : 0;
    const start = Math.max(base + .7, 5.9);
    for (let side = 0; side < 4; side++) {
      const a = side * PI / 2, nx = Math.sin(a), nz = Math.cos(a);
      const wide = side % 2 ? d : w, deep = side % 2 ? w : d;
      const face = (batch, u, y, out, width, height, depth, color, tilt = 0) => {
        const radius = deep / 2 + out;
        batch.push([x + nz * u + nx * radius, y, z - nx * u + nz * radius,
          a, width, height, depth, color, tilt]);
      };
      const post = wide * .44, mid = (start + deck) / 2;
      const primary = side % 2 === axis;
      if (tall || form === 0) {
        const width = form === 1 ? 2.7 : 1.38;
        face(steel, post, mid, .14, width, deck - start, 1.08, trim);
        if (primary || form === 1) face(steel, -post, mid, .14, width, deck - start, 1.08, trim);
        if (primary && form === 4) {
          face(steel, -post, mid, .33, 3.85, deck - start, .88, graphite);
          for (let k = -1; k <= 1; k++) face(steel, -post + k, mid, .8, .35, deck - start, .3, trim);
        }
      }
      if (primary && tower && form === 1) {
        const bays = Math.floor((deck - podium) / 23);
        const span = (deck - podium) / bays;
        for (let b = 0; b < bays; b++) {
          for (const dir of [-1, 1]) {
            face(steel, 0, podium + (b + .5) * span, .31, 1.05,
              Math.hypot(2 * post, span), .45, trim, dir * Math.atan2(2 * post, span));
          }
        }
      }
      if (landmark && primary && tower) {
        // Two-tone structural frame on the harbor-facing megablocks.
        face(steel, -post, mid, .49, 3.5, deck - start, .83, graphite);
        for (let k = -1; k <= 1; k++)
          face(steel, -post + k, mid, .94, .38, deck - start, .17, trim);
        for (let y = podium + 4; y < deck - 3; y += 13)
          face(lamps, -post, y, 1.05, 2.35, .35, .1, 0xcbebff);
      }
      if (primary && lit && h > 14) {
        const y = (podium + deck) * .5, length = deck - podium - 2;
        face(steel, post, y, .69, landmark ? 2.6 : .78, length + .3, .19, graphite);
        face(lamps, post, y, .81, landmark ? .87 : .34, length, .09, neon);
        face(halos, post, y, .88, landmark ? 9 : 4.5, length, 1, neon);
      }
    }

    // Offset penthouses and roof machinery give each block a distinct skyline.
    let cx = x, cz = z, cw = w, cd = d;
    if (deck < h) {
      cw = w * (form === 4 ? .51 : .79);
      cd = d * (form === 0 ? .56 : .78);
      cx += (R() - .5) * (w - cw);
      cz += (R() - .5) * (d - cd);
      shell(cx, cz, cw, cd, deck, h);
      steel.push([cx, h - 1.1, cz, 0, cw + .7, 2, cd + .7, trim]);
      if (form === 2 || form === 0) {
        // Projecting sunshades with an illuminated gap below the upper slab.
        steel.push([cx, h, cz, 0, cw + 2, .57, cd + 2, graphite]);
        lamps.push([cx, h - .55, cz, 0, cw + .79, .22, cd + .79, neon]);
        steel.push([cx, h - 3.3, cz, 0, cw + 1.55, .38, cd + 1.55, graphite]);
      }
    }
    const mx = cx + cw * .22, mz = cz - cd * .21;
    steel.push([mx, h + .77, mz, 0, cw * .35, 1.55, cd * .41, graphite]);
    steel.push([mx, h + 1.56, mz, 0, cw * .36, .2, cd * .42, titanium]);
    if (!landmark) for (let j = 0; j < 3; j++) ACs.push([cx - cw * .32, h, cz + (j - 1) * 2.3, 0, 2.4, 1.25, 1.65]);
    if (landmark) {
      // Roof plant and steel rails around the waterfront terraces.
      for (const dir of [-1, 1]) {
        steel.push([cx + dir * (cw / 2 - .45), h + .42, cz, 0, .24, .85, cd - .8, trim]);
        steel.push([cx, h + .42, cz + dir * (cd / 2 - .45), 0, cw - .8, .85, .24, trim]);
        for (let k = -1; k <= 1; k++) {
          const ax = cx + dir * cw * .25, az = cz + cd * .28 + k * 2.33;
          steel.push([ax, h + 1.1, az, 0, cw * .32, 2.2, 2.18, graphite]);
          steel.push([ax, h + 2.24, az, 0, cw * .31, .25, 1.75, titanium]);
        }
      }
      if (tower && form === 0) {
        for (let i = 0; i < 3; i++) {
          const y = h - 4 + 1.8 * i;
          steel.push([cx, y, cz, 0, cw + 3 + i, .93, cd + 2 + i, graphite]);
          lamps.push([cx, y + .5, cz, 0, cw + 3 + i, .15, cd + 2 + i, neon]);
        }
      }
    }
    if (tower && (landmark || R() < .6)) {
      const length = (landmark ? 16 : 8) + R() * 18;
      antennas.push([mx, h, mz, 0, 1.2, length, 1.2]);
      for (const sign of [-1, 1]) {
        steel.push([mx + .72 * sign, h + length * .31, mz, 0, .24, length * .62, .24, graphite]);
        steel.push([mx + .72 * sign, h + length * .6, mz, 0, .58, 2.1, .66, titanium]);
      }
      for (let i = 3; i < length * .63; i += 2.2) steel.push([mx, h + i, mz, 0, 1.8, .18, .62, trim]);
      blinkPts.push(mx, h + length, mz);
    }
  }

  function finish() {
    shells.forEach((gb, i) => { if (gb.p.length) gb.mesh(windows(i)); });
    const unit = new THREE.BoxGeometry(1, 1, 1);
    const frame = inst(unit, new THREE.MeshStandardMaterial({ metalness: .39, roughness: .52 }), steel);
    const transform = new THREE.Object3D();
    steel.forEach(([x, y, z, yaw, sx, sy, sz, , tilt], i) => {
      if (!tilt) return;
      transform.position.set(x, y, z);
      transform.rotation.set(0, yaw, tilt, 'YXZ');
      transform.scale.set(sx, sy, sz);
      transform.updateMatrix();
      frame.setMatrixAt(i, transform.matrix);
    });
    inst(unit, new THREE.MeshBasicMaterial({ toneMapped: false }), lamps, { receive: false });
    const glow = canvasTex(64, 4, g => {
      const t = g.createLinearGradient(0, 0, 64, 0);
      for (const u of [0, .28, .46, .5, .54, .72, 1])
        t.addColorStop(u, 'rgba(255,255,255,' + Math.pow(1 - 2 * Math.abs(.5 - u), 3) + ')');
      g.fillStyle = t;
      g.fillRect(0, 0, 64, 4);
    });
    inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: glow, transparent: true, toneMapped: false, opacity: .53,
      depthWrite: false, blending: THREE.AdditiveBlending
    }), halos, { receive: false });
    steel.length = lamps.length = halos.length = shells.length = 0;
  }
  return { add, finish };
}
