// Fictional prop meshes, grouped by finish. The hand joint uses +Z for its local aim axis.
function createArsenal(T, merge, canvasTex) {
  const codes = ['', 'VOLT / 09', 'MANTA / 12', 'KITE / 36'];
  const finish = (color, metalness=.45, roughness=.35) =>
    new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
  const black=finish(0x222833,.56,.39), rubber=finish(0x141721,.04,.72);
  const silver=finish(0x91a0ae,.8,.23), brass=finish(0xdc7e26,.58,.29);
  const series = [null,[0x19b8a0,0xffec72],[0xb4bec9,0xff4840],[0xf2a51e,0x4efeff]];
  const catalog = new Map();

  function build(kind){
    const short=kind===1, twin=kind===2;
    const length=short?.287:twin?.54:.64, y=.077;
    const paint=finish(series[kind][0],.32,.31);
    const led=new T.MeshBasicMaterial({color:series[kind][1],toneMapped:false});
    const bins=new Map();
    function mount(m,geometry,x,h,z,rx=0,ry=0,rz=0){
      if(!bins.has(m)) bins.set(m,[]);
      bins.get(m).push([geometry,x,h,z,rx,ry,rz]);
    }
    const box=(m,x,h,z,w,b,d,rx=0)=>mount(m,new T.BoxGeometry(w,b,d),x,h,z,rx);
    const shaft=(m,x,h,z,r,d,n=16)=>mount(m,new T.CylinderGeometry(r,r,d,n),x,h,z,Math.PI/2);
    function plate(m,x,w,pts,b=.002){
      const shape=new T.Shape(pts.map(v=>new T.Vector2(v[0],v[1])));
      const geo = new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2});
      mount(m,geo,x+w/2,0,0,0,-Math.PI/2);
    }
    const shellEnd=length-(short?.041:twin?.063:.136);
    plate(rubber,0,.043,[[-.035,.05],[.034,.04],[.005,-.078],[-.046,-.072],[-.056,-.059]]);
    plate(black,0,.05,[[-.044,.023],[-.043,.095],[-.028,.107],[shellEnd,.107],[shellEnd,.026],[.05,.026],[.026,.018]]);
    plate(black,0,.05,[[-.062,-.08],[.005,-.083],[.014,-.067],[-.057,-.061]]);
    for(let i=0;i<7;i++) box(black,0,-.053+i*.009,-.024+i*.002,.049,.004,.046,-.06);
    box(silver,0,-.014,.058,.019,.009,.087);
    box(black,0,.005,.097,.022,.043,.012,-.24);
    box(brass,0,.01,.051,.008,.03,.009,.3);

    if(!short){
      plate(black,0,.046,[[-.31,.098],[-.08,.098],[-.013,.063],[-.065,.039],[-.19,.043],[-.29,-.012]]);
      plate(rubber,0,.059,[[-.315,.096],[-.295,.1],[-.283,-.019],[-.301,-.025],[-.322,-.005]]);
      box(paint,0,.103,-.144,.056,.015,.156);
      box(brass,0,.045,-.125,.025,.012,.095);
      plate(black,0,.046,[[.122,.028],[.198,.027],[.227,-.103],[.163,-.126],[.141,-.096]]);
      for(let i=0;i<3;i++)box(silver,0,-.028,.15+i*.015,.047,.079,.004,-.19);
      box(rubber,0,-.108,.193,.057,.024,.079,-.29);
      for(let i=0;i<15;i++)box(black,0,.132,-.082+i*.017,.039,.009,.01);
      // Open holographic sight and lens.
      box(rubber,0,.144,.03,.052,.018,.114);
      mount(black,new T.TorusGeometry(.029,.007,8,16),0,.173,.044);
      mount(silver,new T.TorusGeometry(.028,.003,6,16),0,.173,.052);
      box(led,0,.172,.044,.002,.002,.003);
      if(twin) {
        shaft(black,0,.007,.324,.032,.172,10);
        for(let i=0;i<9;i++)shaft(rubber,0,.007,.257+i*.017,.035,.01,10);
      } else {
        plate(rubber,0,.042,[[.236,.034],[.388,.042],[.375,.003],[.292,-.013],[.276,-.044],[.251,-.041]]);
      }
    }
    for(const sign of [-1,1]){
      const x=sign*.028;
      plate(paint,x,.012,[[-.046,.065],[-.06,.088],[-.041,.123],[shellEnd-.033,.123],
        [shellEnd,.099],[shellEnd,.043],[shellEnd-.053,.043],[shellEnd-.068,.058],[.108,.058],[.086,.044],[.035,.044],[.024,.065]]);
      for(let j=0;j<5;j++)box(black,sign*.036,.093,-.026+j*.011,.004,.038,.005,-.26);
      for(let j=0;j<(short?3:8);j++){
        const z=shellEnd-.027-j*.014;
        box(black,sign*.036,.087,z,.006,.034,.009,-.27);
        box(led,sign*.04,.088,z,.002,.017,.003,-.27);
      }
      const end=short?.145:.308;
      plate(black,sign*.036,.005,[[.035,.115],[end,.115],[end-.019,.073],[.049,.073],[.035,.084]],.001);
      box(led,sign*.04,.106,(end+.04)/2,.002,.004,end-.047);
      if(!short){
        box(brass,sign*.042,.049,.187,.009,.016,.156);
        for(let i=0;i<7;i++)box(black,sign*.048,.049,.131+.018*i,.005,.019,.009,.3);
      }
      for (const [z,h] of [[-.034,.074],[.066,.055],[shellEnd-.011,.057],[.003,-.015]]) {
        mount(silver,new T.CylinderGeometry(.005,.005,.004,8),sign*(h<0?.025:.037),h,z,0,0,Math.PI/2);
      }
    }
    box(silver,0,.126,shellEnd-.034,.014,.008,.029);
    box(led,0,.132,shellEnd-.034,.008,.006,.024);
    const axes=twin?[-.021,.021]:[0];
    for(const axis of axes){
      const r=twin?.021:.026;
      shaft(silver,axis,y,length-.083,r*.72,.154);
      shaft(black,axis,y,length-.035,r,.07,8);
      shaft(brass,axis,y,length-.057,r+.001,.009,8);
      for(const dz of [.01,.018,.026])shaft(silver,axis,y,length-dz,r+.001,.003,8);
      shaft(rubber,axis,y,length+.001,r*.78,.003);
      mount(led,new T.TorusGeometry(r*.62,.0016,5,16),axis,y,length+.003);
    }
    const label=canvasTex(256,64,g=>{
      g.fillStyle='#252930';g.fillRect(0,0,256,64);
      g.fillStyle='#f6f9fc';g.font='900 38px sans-serif';g.fillText(codes[kind],6,43,216);
      g.fillStyle='#ff974d';g.fillRect(233,10,13,42);
    });
    const g=new T.Group();
    for(const [m,parts] of bins){
      const piece=new T.Mesh(merge(parts),m);piece.castShadow=true;g.add(piece);
    }
    const badge=new T.MeshBasicMaterial({map:label,toneMapped:false});
    for(const side of [-1,1]){
      const logo=new T.Mesh(new T.PlaneGeometry(.076,.019),badge);
      logo.rotation.y=side*Math.PI/2;
      logo.position.set(side*.041,.09,short?.087:.122);g.add(logo);
    }
    return {g,length};
  }
  return kind=>{
    if(!catalog.has(kind))catalog.set(kind,build(kind));
    const {g,length}=catalog.get(kind);
    const instance=g.clone();
    const muzzle=new T.Object3D();muzzle.position.set(0,.077,length+.008);
    instance.add(muzzle);
    instance.userData.muzzle=muzzle;
    instance.rotation.x=Math.PI/2;
    instance.position.set(0,-.03,.02);
    return instance;
  };
}
