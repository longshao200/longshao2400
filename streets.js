// Raised shopping arcades, loading bays, tram shelters and curb furniture.
// All coordinates on each facade use an outward normal and a horizontal tangent.
function createStreets({THREE, GB, canvasTex, inst, hash2, mulberry32, speckle, addPole}) {
  const steel=[], paint=[], light=[], panes=[], cones=[], halos=[], blades=[];
  const ink=0x10202a, zinc=0x627787, slate=0x2c434e, ice=0xd7fcff, orange=0xff8121;
  const colors=[0x5af5ff,0xff765a,0xe4fffd,0xa0e4ed,0xff9470,0xff5671,0x65c7fc,0x7ee1d7];
  const stores=['海 岸 薬 局','拉 麺 食 堂','NEON / CARE','运 输 局','旧 城 商 会','TAPE / 88','元 素 电 器','轨 道 交 通'];
  const marks=['Rx','麺','＋','↗','海','88','Ω','M'];
  const glass = new GB();
  // Eight storefront bays share an atlas. Glass, internal frames, security
  // shutters and lights are painted separately to preserve depth at night.
  function shops(g) {
    const R=mulberry32(4039);
    const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    const text=(s,x,y,h,w,c)=>{g.fillStyle=c; g.font='bold '+h+'px Arial,"Noto Sans CJK SC",sans-serif';g.fillText(s,x,y,w);};
    for (let i=0; i<8; i++) {
      const neon='#'+colors[i].toString(16).padStart(6,'0'), lit=i!==3&&i!==6;
      g.save(); g.translate(i%2*1024,Math.floor(i/2)*512);
      rect('#101a21',0,0,1024,512);
      const tint=g.createLinearGradient(0,84,0,512);
      tint.addColorStop(0,lit?'#394853':'#131c23'); tint.addColorStop(.28,lit?neon:'#353f47'); tint.addColorStop(.47,'#15303a');tint.addColorStop(1,'#20282c');
      rect(tint,10,85,1004,399);
      if(lit) {
        rect('#05182496',14,88,996,315);
        for(let j=0;j<6;j++) {
          const x=j*162+22;
          rect('#1c333b',x,100,11,288);
          rect(neon,x+15,170,124,5);
          rect('#ffffff',x+18,170,105,3);
          for(let k=0;k<4;k++) {
            const y=258+k*41;
            rect('#111a1e',x,y,155,13);
            rect('#90bab9',x,y,153,3);
            for(let p=x+12;p<x+137;p+=11) {
              const h=7+R()*22;
              rect(['#c45749','#e4b26b','#143840','#318499','#acbec6','#46504a'][Math.floor(R()*6)],p,y-h,8,h);
              rect('#112731',p+1,y-h+6,6,3);
            }
          }
        }
        rect('#05152574',0,178,1024,277);
        for(let j=0;j<4;j++) {
          const x=38+j*247;
          if(R()>.5) {
            rect('#192932',x,224,96,147);rect(neon,x+5,229,86,137);
            rect('#101f29',x+5,315,86,42);text('24H',x+14,345,24,65,'#fff');
            text(marks[i],x+16,298,62,62,'#17272f');
          }
          rect('#dafbff50',x,125,182,5);
        }
        const refl=g.createLinearGradient(0,0,120,450);
        refl.addColorStop(0,'#10152798');refl.addColorStop(.38,'#79dcff35');refl.addColorStop(.4,'#9de6ff13');refl.addColorStop(.8,'#0115216e');refl.addColorStop(1,'#66789822');
        rect(refl,8,83,1008,360);
        for(let j=0;j<=6;j++) {
          const x=13+j*165;
          rect('#060f14',x,85,12,378);rect('#485861',x+3,85,4,378);
        }
        rect('#132931',12,147,1000,13);rect('#0a121b',8,440,1008,38);
        rect(neon,4,326,1018,7);
        for(let j=0;j<2;j++)rect('#ecfaff',493+j*40,295,6,49);
      } else {
        for(let y=90;y<=480;y+=13) {
          rect('#070d11',6,y,1010,5);rect('#5f6a6f',6,y+5,1010,2);
        }
        text('H / '+(i+1),110,340,165,661,'#d8d7c335');
        rect('#263c4c',850,87,133,399);
        rect('#ff8249',868,245,62,18);text('⚠',882,261,18,26,'#000');
      }
      const n=i%3;
      rect('#050c0e',0,0,1024,95); rect('#273b47',22,5,980,80);
      rect('#101e26',28,10,970,68);
      rect(neon,32,12,95,63);
      text(marks[i],51,65,52,66,'#0f252a');
      g.shadowBlur=10;g.shadowColor=neon;
      text(stores[i],176,65,55,460,lit?'#e9ffff':neon);
      g.shadowBlur=0;
      for(let x=709;x<882;x+=9)rect('#415661',x,30,5,30);
      text('0'+(12+i),916,60,31,70,'#c8dce5');
      rect('#000710',0,86,1024,14);rect(neon,12,94,1000,6);
      rect('#000c12',0,487,1024,25);
      rect('#657982',0,483,1024,4);
      g.restore();
    }
    speckle(g,2048,2048,38000,.12,R);
  }

  function add(x,z,w,d,h,bi,bj) {
    const rnd=mulberry32(Math.floor(hash2(z,x)*2147483647));
    const dx=x-(bi-4.5)*76, dz=z-(bj-4.5)*76;
    const faces=[[1,0],[0,1],[-1,0],[0,-1]];
    for(const [nx,nz] of faces) {
      const W=nx?d:w, D=nx?w:d, a=Math.atan2(nx,nz);
      const cx=x+nx*D/2, cz=z+nz*D/2;
      const at=(u,y,t)=>[cx+u*nz+nx*t,y,cz-u*nx+nz*t];
      const put=(batch,u,y,t,width,H,T,color)=>batch.push([...at(u,y,t),a,width,H,T,color]);
      const active=(nx?dx*nx:dz*nz)>=0;
      const featured=nx&&Math.abs(x)===38 && nx*x<0 && Math.abs(z)<=114;
      const first=featured && z===114;
      const front=featured ? x>0 ? 7 : 1 : Math.floor(rnd()*8);
      const accent=colors[front];
      const N=Math.round(W/9), bay=W/N;
      for(let j=0;j<N;j++) {
        const l=-W/2+j*bay, r=l+bay;
        const n=active ? (front+Math.floor(j/2)*5)%8 : 3;
        const U=(n%2)*.5, V=1-.25*Math.floor(n/2);
        glass.quad(at(l,0,.01),at(r,0,.01),at(r,4.6,.01),at(l,4.6,.01),[nx,0,nz],
          [[U+.002,V-.248],[U+.498,V-.248],[U+.498,V-.002],[U+.002,V-.002]]);
      }
      if(!active) continue;
      // Leave the gutter open for light poles and pedestrians. Main artery
      // anchors have an oversized upper deck with recessed underside lighting.
      const eave=Math.min(4.35, (38 - Math.abs(nx?dx:dz)-D*.5) - 9.45);
      const projection=featured ? 6.9 : Math.min(eave+1.2,4.55);
      const high=featured || (rnd()<.45 && h>38);
      const top=first ? (x>0?10.4:12.5) : 8.3+rnd()*2;
      put(steel,0,4.49,eave*.5,W+.14,.45,eave,ink);
      put(steel,0,4.72,eave-.2,W+.1,.12,.45,zinc);
      put(light,0,4.31,eave+.02,W*.95,.068,.055,accent);
      put(halos,0,4.3,eave+.08,W,1.45,1,accent);
      for(let j=0;j<=N;j++) {
        const u=-W*.5+j*bay;
        put(steel,u,2.26,.17,.43,4.42,.41,slate);
        if(featured || (j===0 && rnd()<.5)){
          put(steel,u,.62,.19,.61,.95,.56,ink);
          put(light,u,2.1,.395,.082,1.34,.02,ice);
        }
        if(j===N) continue;
        if(featured || rnd()<.36) put(light,u+bay*.5,4.22,eave*.52,3.6,.06,.27,ice);
      }
      if(high) {
        put(steel,0,top,projection*.5,W+.8,.96,projection,slate);
        put(steel,0,top+.61,projection-.43,W+.91,.35,1.12,ink);
        put(steel,0,top+.9,projection-.35,W+.96,.14,.76,zinc);
        put(steel,0,top-.57,projection*.66,W+.7,.23,projection*.61,ink);
        put(light,0,top+.42,projection+.142,W+.56,.045,.074,accent);
        if(featured) {
          // A deep, ribbed transit canopy catching blue ribs of light.
          put(steel,0,top-.65,.61,W+.3,2.7,1.24,ink);
          put(steel,0,top-1.9,.9,W+.45,.57,1.74,slate);
          for(let k=0;k<23;k++){
            const u=(k/22-.5)*W;
            put(steel,u,top-.72,projection*.5,.26,.4,projection,zinc);
            if(k%4===1) put(light,u+.18,top-.78,projection*.58,.088,.054,projection*.78,ice);
          }
          for(let k=0;k<=N;k++){
            const u=k*bay-W/2;
            put(steel,u,6.48,1.2,.84,4.1,.98,slate);
            put(steel,u,7.14,1.66,.44,2.64,.37,ink);
            put(light,u,6.7,1.86,.125,2.5,.052,accent);
            put(steel,u,top-.15,projection,.57,1.59,.66,ink);
            put(paint,u,top+.05,projection+.355,.37,.88,.092,orange);
          }
          if(x<0) {
            put(steel,0,top+2.41,projection*.5,W+.41,3.7,projection-.12,ink);
            for(let j=0;j<42;j++)put(steel,(j/42-.5)*W,top+2.56,projection,.43,3.3,.45,slate);
            put(steel,0,top+4.22,projection*.5,W+.75,.38,projection+.3,zinc);
            put(light,0,top+4.01,projection+.18,W,.13,.065,0xff655d);
          }
        }
      }
      if(featured||rnd()<.38) {
        // Double-faced perpendicular signboards visible along the road.
        const u=W*(rnd()>.5?.38:-.38), H=featured?4.5:3.4, y=5.12+H/2;
        const offset=featured ? projection-.95 : eave+.48;
        put(steel,u,y,offset,.43,H+.19,1.56,ink);
        put(steel,u,y+H*.35,offset*.5,.19,.2,offset,zinc);
        put(steel,u,y-H*.32,offset*.5,.19,.17,offset,zinc);
        put(light,u,y,offset+.8,.17,H,.064,accent);
        for(const dir of [-1,1]) blades.push([...at(u+dir*.24,y,offset),a+dir*Math.PI*.5,1.45,H,1,front]);
      }
      if(featured) {
        // Neon strips in the service well and the long recess above the shops.
        put(light,0,6.84,1.344,W*.97,.1,.12,accent);
        put(halos,0,6.84,1.44,W,4.25,1,accent);
        for(const s of [-1,1]) {
          put(steel,s*(W*.5-.7),6.6,1.6,.23,3.65,.26,zinc);
          put(steel,s*(W*.5-1.2),6.6,1.6,.12,3.65,.16,orange);
        }
      }
    }
  }

  function finish() {
    const map=canvasTex(2048,2048,shops);
    glass.mesh(new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,
      emissiveIntensity:1.1,roughness:.28,metalness:.4}),false);
    const cube=new THREE.BoxGeometry(), plane=new THREE.PlaneGeometry();
    // Breaks in the curb rail allow the sidewalk to be accessed at every crossing.
    for(let i=0;i<10;i++) for(let j=0;j<10;j++) {
      if (i===9 && j===5) continue;
      const cx=(i-4.5)*76, cz=(j-4.5)*76;
      for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const active=nx && Math.abs(cx)===38 && cx*nx<0;
        const r=hash2(cx+nx,cz+nz);
        if(!active && r>.42) continue;
        const a=Math.atan2(nx,nz);
        const start=active?-24:r<.2?-24:3;
        const stop=active?24:start+18;
        const post=(batch,u,y,t,w,h,d,c)=>batch.push([cx+nx*(29.56+t)+nz*u,y,cz+nz*(29.56+t)-nx*u,a,w,h,d,c]);
        for(let k=start;k<=stop;k+=3){
          if(active && Math.abs(k)<3)continue;
          const X=cx+nx*29.56+nz*k, Z=cz+nz*29.56-nx*k;
          addPole(X,Z);
          post(paint,k,.81,0,.115,1.22,.14,orange);
          post(steel,k,.35,0,.28,.53,.29,ink);
          if(active)post(light,k,1.06,.08,.106,.155,.03,ice);
          if(k===stop||active&&k===-3)continue;
          post(paint,k+1.5,1.36,0,3,.13,.14,orange);
          post(steel,k+1.5,.73,0,3,.096,.105,slate);
          if(active) {
            post(paint,k+1.5,.29,0,3,.18,.2,orange);
            post(light,k+1.5,1.36,.077,.57,.075,.02,0xffbf57);
          }
        }
      }
    }
    // Projected lane guides over the central boulevard. The two curbside
    // projectors are solid, while the text and scanning light pass through vehicles.
    const guides=[];
    for(const z of [93,-59,-211]) {
      for(const s of [-1,1]) {
        const x=s*8.74;
        addPole(x,z);
        steel.push([x,3.92,z,0,.21,7.54,.23,zinc],
                   [x,1.02,z,0,.51,1.72,.51,ink],
                   [x,6.54,z,0,.45,1.95,.51,ink],
                   [x,7.52,z,0,.74,.34,.69,slate]);
        light.push([x-s*.257,6.54,z,0,.074,1.79,.22,ice],
                   [x,7.72,z,0,.15,.11,.15,0xff4422],
                   [x,1.57,z,0,.52,.07,.52,orange]);
        guides.push([0,6.55,z+.08*s,s<0?Math.PI:0,16.85,2.12,1]);
      }
    }
    const guide=canvasTex(1536,192,g=>{
      const tint=['#ff6241','#64fbff','#ffe7ad'];
      for(let i=0;i<3;i++) {
        const x=i*512;
        g.fillStyle='rgba(0,16,31,.82)';g.fillRect(x+3,2,504,188);
        g.fillStyle=tint[i];g.fillRect(x+5,4,500,6);
        g.fillRect(x+5,178,500,3);
        g.font='900 72px sans-serif';g.fillText(['↖ 西港','↑ 北岸','↗ 广场'][i],x+37,99,425);
        g.font='bold 31px monospace';g.fillText(['DOCKS   /  04','NORTH   /  01','PLAZA   /  09'][i],x+47,151);
        for(let j=0;j<6;j++)g.fillRect(x+415+j*11,32,5,70-j*9);
      }
      g.fillStyle='rgba(0,0,0,.28)';
      for(let y=0;y<192;y+=4)g.fillRect(0,y,1536,1);
    });
    inst(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({
      map:guide, transparent:true, opacity:.93, toneMapped:false, depthWrite:false
    }),guides,{receive:false});
    inst(cube,new THREE.MeshStandardMaterial({metalness:.45,roughness:.48}),steel);
    inst(cube,new THREE.MeshStandardMaterial({emissive:0xd44608,emissiveIntensity:.47,metalness:.28,roughness:.44}),paint);
    inst(cube,new THREE.MeshBasicMaterial({toneMapped:false}),light,{receive:false});
    const strip=canvasTex(4,64,g=>{
      const grad=g.createLinearGradient(0,0,0,64);
      for(const y of [0,.36,.49,.51,.64,1])grad.addColorStop(y,'rgba(255,255,255,'+Math.pow(1-2*Math.abs(.5-y),2.7)+')');
      g.fillStyle=grad;g.fillRect(0,0,4,64);
    });
    inst(plane,new THREE.MeshBasicMaterial({map:strip,blending:THREE.AdditiveBlending,
      opacity:.48,toneMapped:false,depthWrite:false,transparent:true}),halos,{receive:false});
    const signs=new GB();
    for(const [x,y,z,a,w,h,,n] of blades) {
      const dx=w*.5*Math.cos(a), dz=-w*.5*Math.sin(a), l=(n%4)*.25, b=n<4?.5:0;
      signs.quad([x-dx,y-h/2,z-dz],[x+dx,y-h/2,z+dz],[x+dx,y+h/2,z+dz],[x-dx,y+h/2,z-dz],
        [Math.sin(a),0,Math.cos(a)],[[l+.004,b+.005],[l+.246,b+.005],[l+.246,b+.495],[l+.004,b+.495]]);
    }
    const signMap=canvasTex(1024,1024,g=>{
      for(let i=0;i<8;i++) {
        g.save(); g.translate(i%4*256,i<4?0:512);
        const tint='#'+colors[i].toString(16).padStart(6,'0');
        g.fillStyle='#0b2029';g.fillRect(0,0,256,512);
        g.textAlign='center';g.shadowBlur=18;g.shadowColor=tint;
        g.strokeStyle=tint;g.lineWidth=8;g.strokeRect(11,10,234,490);
        g.fillStyle=tint;g.font='bold 155px sans-serif';g.fillText(marks[i],128,182,204);
        g.fillStyle='#eaffff';g.font='bold 38px sans-serif';g.fillText(stores[i],128,265,213);
        g.fillStyle=tint;
        for(let j=0;j<3;j++){
          const y=287+j*58;
          g.beginPath();g.moveTo(48,y);g.lineTo(128,y+34);g.lineTo(208,y);
          g.lineWidth=17;g.stroke();
        }
        g.restore();
      }
    });
    signs.mesh(new THREE.MeshBasicMaterial({map:signMap,toneMapped:false}),false);
    steel.length=paint.length=light.length=halos.length=blades.length=0;
  }
  return {add,finish};
}
