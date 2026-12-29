// Exercise the actual scene, objects, keyboard handlers and physics without a GPU.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const read = file => readFileSync(file,'utf8');
const noop = () => {};
const ctx = new Proxy({
  createImageData: (w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
  createRadialGradient: () => ({addColorStop:noop}),
  createLinearGradient: () => ({addColorStop:noop})
}, {get: (obj,key) => obj[key] ?? noop});
const el = () => ({
  style:{}, firstChild:{style:{}}, children:[], classList:{add:noop},
  addEventListener(name,fn) { this[name]=fn; },
  remove:noop,append:noop,prepend:noop,getContext:()=>ctx
});
function world() {
  const nodes = {}, events = {}, values = new Map();
  const THREE = {...require('../vendor/three.min.js'),
    WebGLRenderer:class { domElement=el(); shadowMap={}; setPixelRatio(){} setSize(){} render(){} },
    PMREMGenerator:class {fromScene(){return {texture:null}} dispose(){}}
  };
  const sandbox = vm.createContext({
    window:{THREE}, THREE, document:{body:el(),getElementById:id=>nodes[id]??=el(),
      addEventListener:noop, createElement:el,createTextNode:noop},
    performance, Math, atob, console, innerWidth:1280, innerHeight:720, devicePixelRatio:1,
    Path2D:class {}, requestAnimationFrame:noop, setTimeout:noop,
    addEventListener:(key,fn)=>events[key]=fn,
    localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
  });
  const html = read('index.html');
  for (const [,file] of html.matchAll(/<script src="([^"]+)"/g)) {
    if (!file.startsWith('vendor/')) vm.runInContext(read(file), sandbox, {filename:file});
  }
  const game = html.split('<script>')[1].split('</script>')[0];
  vm.runInContext(game.slice(0,game.lastIndexOf('}'))+`
    window.state = {P,hero,step,updateCamera,viaduct,groundAt,skyRoute,updateHUD,
      streetStart,camera,canvas:renderer.domElement,lock:()=>{locked=true},run:()=>skyRun, service, cars, jets,helis, launchHero, race:()=>race};
  }`, sandbox, {filename:'index.html'});
  const {P,hero,step,updateCamera,viaduct,groundAt,skyRoute,updateHUD,run,launchHero,jets,helis,race} = sandbox.window.state;
  const press = code => events.keydown({code, preventDefault:noop});
  const release = code => events.keyup({code});
  const tap = code => {press(code);release(code)};
  function tick(n=1) {
    for (let i=0; i<n; i++) {step(1/60);updateCamera(1/60);}
    updateHUD(.016);
  }
  return {sandbox, nodes, events, values, THREE, tick, press, release, tap, ...sandbox.window.state};
}

test('street launch starts parked on the boulevard, supports leaving and re-entering',()=>{
  const {nodes, hero, streetStart, P, tick, tap} = world();
  nodes.drive.click(); tick();
  assert.equal(P.veh,hero);
  assert.ok(!hero.flying && !P.h.visible);
  assert.ok(hero.pos.distanceTo(streetStart)<.5);
  tap('KeyF'); tick();
  assert.ok(P.h.visible && !P.veh);
  tap('KeyF'); tick();
  assert.equal(P.veh,hero);
});

test('on foot the Blender character can be inspected, aim and fire',()=>{
  const {nodes, hero, P, camera, lock, canvas, events, tick, press, release, tap} = world();
  nodes.walk.click(); tick(30);
  assert.ok(P.h.visible && P.pos.distanceTo(hero.pos)<4.5);
  const distance = () => camera.position.distanceTo(P.pos);
  const before = distance();
  press('KeyQ'); tick(30);
  assert.ok(distance()<before && camera.position.z<P.pos.z);
  release('KeyQ'); tick(30);
  assert.ok(distance()>before-.25);
  lock(); tap('Digit1'); tick(20);
  const u=P.h.userData, fov=camera.fov, mag=P.ammo[1].mag;
  for (const gun of u.guns.slice(1)) {
    assert.equal(gun.parent,u.R.hand);
    assert.ok(gun.userData.muzzle.position.z>0);
  }
  assert.ok(u.guns[1].visible);
  press('KeyQ'); tick(5);
  assert.ok(u.R.el.rotation.z > .8);
  assert.equal(nodes.hud.style.opacity, '0');
  release('KeyQ'); tick(10);
  assert.equal(u.R.el.rotation.z, 0);
  assert.equal(nodes.hud.style.opacity, '');
  canvas.mousedown({button:2}); tick(15);
  assert.ok(camera.fov<fov && u.R.sh.rotation.x < -1);
  canvas.mousedown({button:0}); tick();
  events.mouseup({button:0}); events.mouseup({button:2});
  assert.equal(P.ammo[1].mag,mag-1);
});

const {P,hero,viaduct,groundAt,skyRoute,run,launchHero,jets,helis,race,
       sandbox,nodes,values,THREE,tick,press,release,tap} = world();
test('flight launch, throttle, boost, steering and controlled descent',()=>{
  nodes.go.click(); tick();
  assert.equal(P.veh,hero); assert.equal(hero.pos.y,83);
  press('KeyW'); press('ShiftLeft'); tick(60);
  assert.ok(hero.pos.z<505 && hero.nitro<1 && hero.boosting);
  release('ShiftLeft'); press('KeyA'); press('Space'); tick(30);
  assert.ok(hero.yaw>Math.PI && hero.pos.y>90);
  release('KeyA'); release('Space'); release('KeyW');
  press('KeyC');tick(45);release('KeyC');
  assert.ok(hero.pos.y<90);
  tap('KeyF'); assert.equal(P.veh,hero);
});
test('autoland, walk, re-enter, road acceleration, take off, reset',()=>{
  tap('KeyT'); tap('KeyV'); tick(270);
  assert.equal(hero.flying,false); assert.equal(hero.pos.y,0);
  tap('KeyF'); tick(); assert.equal(P.mode,'foot');
  tap('KeyF'); tick(); assert.equal(P.veh,hero);
  press('KeyW');tick(40);release('KeyW');assert.ok(hero.pos.z<517);
  tap('KeyV'); tick(12); assert.ok(hero.flying && hero.pos.y>0);
  tap('KeyT'); tick();assert.equal(hero.pos.z,520);
});
test('trial requires reaching gates in 3D, cancels and pays once',()=>{
  launchHero(); tap('KeyG');
  press('KeyW'); tick(290); release('KeyW');assert.equal(run().i,1);
  tap('KeyG'); assert.equal(run(),null);
  tap('KeyG'); const money=P.money;
  for (const target of skyRoute) {
    hero.pos.copy(target);tick();
  }
  tick(); assert.equal(run(),null);assert.equal(P.money,money+3000);
  assert.ok(Number(values.get('afterglow_sky'))>0);
});
test('elevated road follows the arc and has an underpass',()=>{
  for (let s=0; s<viaduct.length; s+=2) {
    const [x,h,z] = viaduct.point(s,4);
    assert.ok(Math.abs(groundAt(x,z,h)-h)<.001);
    if (h>5) assert.equal(groundAt(x,z,0),0);
  }
});
test('aerial collisions deflect the car, rooftops prevent landing',()=>{
  launchHero();hero.pos.set(-190,83,290);hero.vel.z=-34; tick(6);
  assert.ok(hero.pos.z>287 && hero.vel.z>0 && hero.hp<100);
  hero.pos.set(-190,165,266);hero.vel.set(0,0,0);
  tap('KeyV');tick(70);assert.ok(hero.flying && hero.pos.y>151);
});
test('original ground race and aircraft still accessible',()=>{
  launchHero(); hero.flying=false;hero.pos.set(330,.2,20);tick();
  assert.ok(race());
  tap('KeyF');tick();assert.equal(race(),null);
  for(const v of [jets[0],helis[0]]) {
    P.pos.copy(v.pos);tap('KeyF');assert.equal(P.veh,v);tick();tap('KeyF');
  }
});
test('the custom clearcoat receives the purchased paint and survives restoration',()=>{
  launchHero(); hero.flying=false; hero.pos.set(342,.2,53);
  tap('KeyF');
  const before=P.money, oldColor=hero.color;
  sandbox.window.state.service('paint');
  assert.equal(P.money,before-200);
  assert.notEqual(hero.color,oldColor);
  hero.restore();
  const expected = new THREE.Color(hero.color).convertSRGBToLinear();
  for (const mesh of hero.mesh.userData.paints) {
    assert.equal(mesh.material,hero.mesh.userData.heroPaint);
    assert.ok(mesh.material.color.equals(expected));
  }
});
