// West coast expressway. The same arc length drives the road mesh, GPS and physics.
// Start outside the south gate, turn north, and come down beside the container port.
function createViaduct({ THREE, GB, inst, roadTex, smooth, addBox }) {
  const radius = 135, bend = 305, exit = bend + radius * Math.PI / 2;
  const length = exit + 782, half = 8;
  const height = s => 31 * smooth(0, 225, Math.min(s, length - s));
  function point(s, side = 0, lift = 0) {
    const y = height(s) + lift;
    if (s <= bend) return [-s, y, 437 + side];
    if (s >= exit) return [-440 - side, y, 302 - s + exit];
    const a = (s-bend) / radius;
    return [-305 - Math.sin(a)*(radius+side), y, 302 + Math.cos(a)*(radius+side)];
  }
  function deck(x,z,y) {
    if (x < -449 || x > 0 || z < -480 || z > 446 || (x > -431 && z < 302)) return -Infinity;
    let s, side;
    if (x >= -305) { s = -x; side = z-437; }
    else if (z < 302) { s = exit + 302-z; side = -440-x; }
    else {
      s = bend + radius * Math.atan2(-305-x, z-302);
      side = Math.hypot(x+305, z-302)-radius;
    }
    if (Math.abs(side) > half) return -Infinity;
    const h = height(s);
    return y >= h-2 ? h : -Infinity;
  }
  const road = new GB(), frame = new GB(), lights = new GB(), pillars = [];
  for (let s=0; s<length; s+=6) {
    const e = Math.min(s+6,length);
    function strip(g,a,b,ya,yb,normal) {
      g.quad(point(s,a,ya),point(s,b,yb),point(e,b,yb),point(e,a,ya),normal,
        [[0,s/16],[1,s/16],[1,e/16],[0,e/16]]);
    }
    strip(road,half,-half,.025,.025,[0,1,0]);
    strip(frame,-half,half,-1.3,-1.3,[0,-1,0]);
    for (const k of [-1,1]) {
      const a = Math.max(0, Math.min(Math.PI/2, (s-bend)/radius));
      const normal = [-k*Math.sin(a),0,k*Math.cos(a)];
      strip(frame,k*half,k*half,-1.3,.28,normal);
      strip(lights,k*half,k*half,.28,.43,normal);
      strip(lights,k*half,k*7.69,.43,.43,[0,1,0]);
    }
    if (s%42 === 0 && height(s)>3) {
      const [x,h,z] = point(s);
      pillars.push([x,(h-1.3)/2,z,0,3.8,h-1.3,3.8]);
      addBox(x,z,3.8,3.8,h-1.3);
    }
  }
  road.mesh(new THREE.MeshStandardMaterial({map: roadTex,roughness:.41,side:THREE.DoubleSide}));
  frame.mesh(new THREE.MeshStandardMaterial({color:0x475165,side:THREE.DoubleSide}));
  lights.mesh(new THREE.MeshBasicMaterial({color:0x80faff,side:THREE.DoubleSide,toneMapped:false}),false);
  inst(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:0x4a5368}),pillars,{cast:true});
  return {deck,point,length};
}
