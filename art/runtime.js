// Match the regular car's wheel and damage hierarchy. Only the hero uses this mesh.
function makeAfterglowCar(blob, dot) {
  const T = THREE;
  const parts = /* BLENDER_MESHES */ {};
  function decode([count, source], mirror) {
    const bytes = Uint8Array.from(atob(source), v => v.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const n = (bytes.length - count * 9) / 2;
    const copies = mirror ? 2 : 1;
    const xyz = new Float32Array(count * 3 * copies);
    const normal = new Int8Array(xyz.length);
    const indices = new Uint16Array(n * copies);
    for (let j = 0; j < copies; j++) {
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < 3; k++) {
          const p = (j * count + i) * 3 + k;
          const sign = j && k === 0 ? -1 : 1;
          xyz[p] = sign * view.getInt16(i * 9 + k * 2, true) / 10000;
          normal[p] = sign * view.getInt8(i * 9 + k + 6);
        }
      }
      for (let i = 0; i < n; i++) {
        const idx = j ? i + 2 - 2 * (i % 3) : i;
        indices[n * j + i] = j * count + view.getUint16(count * 9 + idx * 2, true);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(xyz, 3));
    geo.setAttribute('normal', new T.BufferAttribute(normal, 3, true));
    geo.setIndex(new T.BufferAttribute(indices, 1));
    return geo;
  }

  const car = new T.Group(), body = new T.Group(), wheel = new T.Group();
  car.rotation.order = 'YXZ';
  car.add(body);
  const lit = color => new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false });
  const metal = (color, metalness, roughness, envMapIntensity = 1) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity, side: T.DoubleSide });
  const paint = new T.MeshPhysicalMaterial({ color: 0x273543, metalness: .81, roughness: .18,
    clearcoat: .85, clearcoatRoughness: .07, envMapIntensity: 1.29, side: T.DoubleSide });
  const materials = {
    paint, bronze: metal(0xc99054,.67,.26,1.56), glass: metal(0x101722, .88, .065, 1.51), rim: metal(0x8c9ab2, .84, .23, 1.22),
    carbon: metal(0x181b24, .43, .43), tyre: metal(0x14141b, .15, .77), vent: lit(0x06050a),
    tail: lit(0xff1104), heart: lit(0xffb593), ice: lit(0xd3f8ff), heat: lit(0xff7823), boost: lit(0x76ffff)
  };
  const paints = [], wheels = [], front = [];
  for (const [name, data] of Object.entries(parts)) {
    const rolling = name.startsWith('w.');
    const mat = materials[rolling ? name.slice(2) : name];
    const mesh = new T.Mesh(decode(data, !rolling), mat);
    mesh.castShadow = rolling || mat === paint || mat === materials.glass;
    if (mat === paint) paints.push(mesh);
    (rolling ? wheel : body).add(mesh);
  }

  const shadow = new T.Mesh(new T.PlaneGeometry(3.7, 6.45).rotateX(-Math.PI / 2), blob);
  shadow.position.y = .04;
  car.add(shadow);
  const glow = (color, opacity) => new T.SpriteMaterial({ map: dot, color, opacity,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
  const red = glow(0xff0801, .48), cyan = glow(0x0ee7ff, .84), white = glow(0xc5eaff, .68);
  function flare(mat, x, y, z, w, h) {
    const sprite = new T.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(w, h, 1);
    body.add(sprite);
    return sprite;
  }
  // Recessed VTOL thrusters. Their local Y axis follows the car's bank.
  const jets = new T.Group(), jetGlow = glow(0x26ceff, .76);
  const jetMesh = new T.CylinderGeometry(.105, .019, .64, 12, 1, true);
  const thrust = new T.MeshBasicMaterial({ color: 0x73efff, transparent: true, opacity: .38,
    blending: T.AdditiveBlending, toneMapped: false, depthWrite: false });
  const glowMat = new T.MeshBasicMaterial({ color: 0x87faff, toneMapped: false });
  const outlet = new T.CylinderGeometry(.149, .122, .061, 12);
  body.add(jets);
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) {
      const pivot = new T.Group(), rim = wheel.clone();
      pivot.position.set(s * (z > 0 ? .866 : .90), .36, z * 1.43);
      rim.scale.x = s;
      pivot.add(rim);
      wheels.push(rim);
      if (z > 0) front.push(pivot);
      car.add(pivot);
      const cone = new T.Mesh(jetMesh, thrust), cap = new T.Mesh(outlet, glowMat);
      cone.position.set(s * .55, -.18, z * 1.58);
      cap.position.set(s * .55, .14, z * 1.58);
      const aura = new T.Sprite(jetGlow);
      aura.position.set(s * .55, -.081, z * 1.58);
      aura.scale.set(.63, 1.49, 1);
      jets.add(cone, cap, aura);
    }
    flare(white, s * .764, .605, 2.394, .86, .41);
    flare(red, s * .83, .72, -2.453, 1.31, .67);
    flare(red, s * .65, .70, -2.43, 1.24, .236);
    flare(cyan, s * .646, .265, -2.475, .81, .64);
  }
  flare(red, 0, .39, -2.48, .79, .38);
  function updateLights(c) {
    jets.visible = !!c.flying && !c.dead;
    shadow.visible = !c.air && !c.flying;
    thrust.opacity = c.boosting ? .67 : .28;
    jetGlow.opacity = c.boosting ? .95 : .72;
    const brake = c.inp.t < 0 || (c.inp.hb && c.vF > 1);
    red.opacity = c.dead ? 0 : brake ? .92 : .53;
    white.visible = !c.dead;
    materials.tail.color.setHex(c.dead ? 0x150403 : brake ? 0xff2417 : 0xff1104).convertSRGBToLinear();
    materials.heart.color.setHex(c.dead ? 0x050100 : brake ? 0xffecd8 : 0xffba98).convertSRGBToLinear();
    materials.heat.visible = materials.ice.visible = !c.dead;
    materials.boost.visible = cyan.visible = !!c.boosting && !c.dead;
  }
  materials.boost.visible = cyan.visible = false;
  car.userData = { body, paints, wheels, front, siren: null, updateLights, heroPaint: paint,
    dims: { W: 2.13, H: 1.34, L: 4.86 } };
  return car;
}
