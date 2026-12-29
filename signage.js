function createSignage({THREE, inst, canvasTex, mulberry32}) {
  // Harbor City media walls. Each spot is a single instanced batch, from artwork
  // drawn once at startup. Use an independent seed to preserve the city layout.
  const screens = Array.from({ length: 18 }, () => []);
  const screenCases = [], screenGlows = [], screenLEDs = [];
  const screenColors = [
    0xff3797, 0x64dfff, 0xff8544, 0x987bff,
    0xf93726, 0x17cbff, 0xfc35b2, 0xffb240,
    0x5ef7ff, 0xff4077, 0xffb447, 0x9cafff, 0xf32355, 0x2bcefc,
    0xff5e36, 0x64fcfb, 0xa6f4ff, 0xff4241
  ];

  function screenArt(g, W, H, spot) {
    const art = spot < 4, blade = spot >= 4 && spot < 8;
    const ink = '#081124', paper = '#fcfaff';
    const color = '#' + screenColors[spot].toString(16).padStart(6, '0');
    const glow = (light, blur) => { g.shadowColor = light; g.shadowBlur = blur; };
    const path = (d, fill, width = 0) => {
      const shape = new Path2D(d);
      if (width) { g.strokeStyle = fill; g.lineWidth = width; g.stroke(shape); }
      else { g.fillStyle = fill; g.fill(shape); }
    };
    const circle = (x,y,r,fill,width = 0) => {
      g.beginPath(); g.arc(x,y,r,0,Math.PI*2);
      if (width) { g.strokeStyle = fill; g.lineWidth = width; g.stroke(); }
      else { g.fillStyle = fill; g.fill(); }
    };
    const label = (str,x,y,size,fill,max,italic = false) => {
      g.font = (italic ? 'italic ' : '') + '900 ' + size + 'px Arial,"Noto Sans CJK SC",sans-serif';
      g.textAlign = 'center'; g.fillStyle = fill; g.fillText(str,x,y,max);
    };
    const wash = (...stops) => {
      const grad = g.createLinearGradient(0,0,0,1024);
      stops.forEach((c,i) => grad.addColorStop(i/(stops.length-1),c));
      return grad;
    };
    g.fillStyle = ink; g.fillRect(0,0,W,H);
    g.save();
    if (spot === 14 || spot === 15) {
      // Suspended-eye optics and maritime weather campaigns.
      g.scale(W/512,H/1024);
      g.fillStyle=wash('#060b19','#0a1d28','#152b39',ink);g.fillRect(0,0,512,1024);
      for(let j=0;j<36;j++){
        g.save();g.translate(256,429);g.rotate(j*Math.PI/18);
        g.fillStyle=j%6?'#20323b':color;g.fillRect(-1.5,172,3,j%6?32:64);g.restore();
      }
      glow(color,26);
      circle(256,429,160,color,4);
      circle(256,429,113,color,12);
      glow(color,0);
      circle(256,429,102,ink);
      if(spot===14){
        for(let j=0;j<7;j++) {
          g.save();g.translate(256,429);g.rotate(j*Math.PI*2/7);
          path('M61 4 L159 -133 L194 -114 L66 28Z',j%3?color:paper);g.restore();
        }
        circle(256,429,44,paper);circle(249,422,32,'#ffd599');circle(233,408,12,paper);
        label('SPECTRA',256,111,95,paper,438);
        label('赤   道   光   学',256,191,55,color,430);
        label('EYE / 9',256,794,125,paper,447,true);
        label('夜  间  视  野  强  化',256,863,34,paper,434);
      }else{
        path('M202 459 L256 298 L315 459 L256 493 Z',color);
        circle(256,462,52,color);
        path('M225 458 Q229 491 256 489',ink,8);
        label('AQUA',256,142,128,paper,425);
        label('港 湾 气 象 台',256,751,64,color,432);
        label('92%',256,882,148,paper,406);
      }
      g.fillStyle=color;g.fillRect(39,931,434,10);
      label('H A R B O R    //    D I S T R I C T   0 6',256,985,20,paper,429);
    } else if (spot===16 || spot===17) {
      g.scale(W/768,H/192);
      g.fillStyle=spot===16?'#0b3447':'#290f1a';g.fillRect(0,0,768,192);
      g.fillStyle=color;g.fillRect(11,12,746,5);g.fillRect(11,174,746,5);
      glow(color,18);
      if(spot===16) {
        label('湾 岸 线   /   南 站',327,99,78,paper,580);
        label('H A R B O R L I N E   •   S O U T H',330,153,36,color,560);
        path('M626 99 H713 M672 49 L722 99 L672 149',paper,14);
      } else {
        label('赤 塔 夜 市',387,105,94,paper,480);
        label('A F T E R   D A R K    •    0 4',387,154,31,color,446);
        for(const x of [30,632])for(let j=0;j<3;j++)
          path('M'+(x+j*31)+' 143 l27 -93 h17 l-27 93Z',color);
      }
    } else if (art) {
      g.scale(W/512,H/1024);
      g.fillStyle = wash(ink,color,ink); g.fillRect(0,0,512,1024);

      for(let i=-512;i<1024;i+=82) path('M0 '+i+' l512 -296 v8 l-512 296z','#10102a44');
      if (spot < 2) {
        // Pilot with a wireless cochlear interface, backlit by a ring.
        g.save();
        if (spot === 1) { g.translate(512,0); g.scale(-1,1); }
        const shadow = spot ? '#3455b0' : '#a71a65';
        const shade = spot ? '#a5f7ff' : '#ff9cac';
        const accent = spot ? '#faff6d' : '#90fcff';
        glow(color,24); circle(246,393,303,paper,13); glow(color,0);
        circle(246,393,284,paper,2);
        path('M-10 820 Q30 739 128 691 L161 566 Q16 495 19 354 Q21 163 175 152 Q391 97 410 342 L389 406 L448 477 L443 487 L408 497 L415 519 L400 528 L408 541 L391 557 Q402 610 362 603 L285 590 L267 663 L396 810Z',ink);
        path('M142 740 L180 513 L320 493 L269 641 L298 691Z',shadow);
        path('M178 672 L164 506 L307 554 L270 625 L278 664 L235 625 L267 586Z',ink);
        path('M161 362 L303 251 L386 280 L402 338 L382 405 L438 478 L400 488 L406 516 L391 526 L400 537 L382 554 Q393 602 359 596 L264 569 L168 484Z',shade);
        path('M288 294 L387 292 L399 342 L360 395 L383 464 L416 479 L363 474 L398 489 L405 516 L360 508 L374 534 L394 541 L377 555 L382 576 L347 551 L331 488 L260 440Z',paper);
        path('M238 464 L289 522 L362 595 L259 569 L194 513ZM399 489 L394 479 L369 480Z',shadow);
        path('M415 514 L387 510 L353 521 L379 538 L398 539 L391 526Z',color);
        path('M405 523 L355 521 L393 526Z',ink);
        path('M136 168 Q318 63 405 226 L451 374 L360 354 L287 259 L333 379 L270 374 L288 427 L234 393 L145 544 L107 495 L49 665 L62 521 L-5 603 L8 334 Q33 173 136 168Z',ink);
        path('M118 187 Q310 83 399 226 L439 358 L389 340 L297 181 L334 288 L258 211 L286 341 L230 219 L232 330 L177 250 L126 362 L141 276 L39 375Z',shadow);
        path('M83 239 Q260 47 380 206 Q246 136 83 239Z M344 193 L443 351 L404 210Z',color);
        path('M9 431 L391 368 L444 398 L400 438 L244 464 L232 434 L0 477Z',ink);
        glow(accent,12);
        path('M270 415 L442 392 L408 410 L289 433Z M267 450 L343 438 L308 450Z',accent);
        circle(149,445,105,accent,4); glow(accent,0);
        circle(149,445,98,ink); circle(149,445,84,shadow,9); circle(149,445,73,shade,4);
        path('M80 439 L159 378 L225 438 L156 506Z',color);
        circle(149,445,50,ink); circle(149,445,31,paper,5); circle(149,445,11,accent);
        path('M148 531 Q84 629 103 755 M189 512 Q121 644 139 700',ink,12);
        path('M-20 810 L35 740 L12 599 L281 704 L330 641 L430 748 L515 831 L516 914 L-9 910Z',ink);
        path('M19 610 L298 715 L360 804 L243 737 L26 650Z M316 685 L427 750 L336 661Z',color);
        path('M275 779 L50 670 L65 718 L140 788 L38 750 L95 803 L354 813Z',shadow);
        path('M17 605 L163 658 L97 626Z M309 688 L348 717 L331 697Z',paper);
        g.restore();
        label(spot ? 'T E L E P A T H' : 'S O N I C   L A B',256,74,34,paper,425);
        glow(color,18);
        label(spot ? 'ECHO' : 'NOVA',256,928,158,paper,465,true);
        label(spot ? '回  声   •   全  息  影  像' : '新  星   /   神  经  音  频',256,988,34,spot ? color : paper,444);
      } else if (spot === 2) {
        // Citrus tonic.
        circle(256,480,305,'#ffdb27');
        for(let a=0;a<14;a++){
          g.save(); g.translate(256,480); g.rotate(a*Math.PI/7);
          path('M0 0 L22 338 L-37 326Z','#ff7028'); g.restore();
        }
        g.save(); g.translate(248,497); g.rotate(.29);
        glow(ink,38);
        g.fillStyle = '#c9370b'; g.fillRect(-132,-266,264,532); glow(ink,0);
        const chrome = g.createLinearGradient(-132,0,132,0);
        ['#963109','#ff5f06','#ffa005','#ff6105','#b3270a','#ff9750'].forEach((c,i)=>chrome.addColorStop(i/5,c));
        path('M-132 -264 L-110 -297 H110 L132 -264 V265 L102 294 H-102 L-132 265 Z',chrome);
        path('M-113 -302 H113 M-103 294 H103',paper,13);
        path('M-16 -224 L-102 37 H-30 L-59 223 L106 -62 H31 L98 -224Z',ink);
        label('VOLT',0,45,99,paper,254,true);
        g.restore();
        label('VOLT!',256,166,156,paper,468,true);
        label('闪  电  汽  水',256,934,70,'#ffe776',472);
        label('Y U Z U    //    330 ML',256,984,34,paper,458);
      } else {
        // Orbital travel.
        g.fillStyle = wash('#121737','#332083','#ff63a1',ink); g.fillRect(0,0,512,1024);
        const dots = mulberry32(782);
        for(let i=0;i<185;i++) circle(dots()*512,dots()*722,dots()*2.5,paper);
        circle(258,452,210,wash('#fff','#ff9a51','#fc3672','#210e65'));
        for(let y=488;y<659;y+=16) g.fillRect(0,y,512,(y-458)*.06);
        path('M-20 705 L126 569 L173 625 L302 489 L367 559 L410 530 L522 600 V1024 H-20Z',ink);
        path('M182 617 L302 489 L288 557 L269 545 L249 601 L242 574Z M18 666 L126 569 L81 649 L73 633Z',color);
        path('M27 702 Q320 680 493 78 Q355 692 27 702',paper);
        label('月 球 航 线',256,103,71,paper,454);
        label('LUNA',256,850,164,paper,470,true);
        label('O R B I T A L    //    09',256,927,38,'#ff8bc7',438);
      }
    } else if (blade) {
      g.scale(W/192,H/1024);
      const [type,company] = [['赤焰重工','IGNIS'],['未来通信','FUTURA'],['幻梦歌厅','MIRAGE'],['极光旅店','AURORA']][spot-4];
      g.fillStyle = color+'38'; g.fillRect(0,0,192,1024);
      glow(color,26); path('M15 988 V29 H176 V988Z',color,9);
      path('M96 48 L154 104 L96 160 L38 104Z',color,13);
      path('M79 86 H114 V121 H79Z',paper);
      for(let i=0;i<4;i++) label(type[i],96,334+177*i,154,paper,143);
      label(company,96,952,38,color,150);
      glow(color,8); path('M12 987V30 M180 987V30',paper,3);
    } else {
      g.scale(W/768,H/192);
      const [mark,subtitle] = [
        ['AERIS','天 翼 重 工    •    A E R O S P A C E'],['BYTE','芯 片 计 划    //    V E R S I O N   9'],
        ['KAI','海 港 拉 面    •    2 4 H R S'],['ZENITH','苍 穹 银 行    //    B A N K'],
        ['RUSH','快 捷 速 运   /   E X P R E S S'],['TIDAL','潮 汐 电 力   /   E N E R G Y']
      ][spot-8];
      const solid = spot === 9 || spot === 12;
      if (solid) { g.fillStyle=color; g.fillRect(0,0,768,192); }
      glow(color,20);
      const logo = solid ? paper : color;
      if (spot === 10) {
        circle(118,98,83,color);
        path('M55 91H181 Q172 150 118 150 Q67 150 55 91Z',ink);
        path('M54 107H181 M116 85 L185 41 M124 84 L197 65',ink,8);
        path('M91 75 C71 57 105 48 85 28 M115 71 C96 53 129 41 114 29',paper,5);
      } else if (spot%2===0) {
        for(let i=0;i<3;i++) path('M'+(21+i*46)+' 151 l66 -112 h31 l-66 112Z',logo);
      } else {
        circle(109,96,65,logo,14); path('M18 126 L182 44 L83 109 L196 82 L46 159 L121 105Z',logo);
      }
      label(mark,477,124,132,paper,496,true);
      label(subtitle,477,172,30,logo,506);
    }
    g.restore();
    g.fillStyle = '#07122c25';
    for(let y=0;y<H;y+=4) g.fillRect(0,y,W,1);
  }

  // Use street-facing walls only. Reserve prominent locations on the northern
  // approach for the pilot and lunar travel campaigns.
  function addSignage(x,z,w,d,h,bi,bj) {
    if (bi == null || bj == null || h < 18) return;
    const random = mulberry32((x * 1033 + z * 1739) | 0);
    const wall = (nx,nz,spot,W,H,y,offset = 0) => {
      const center = (nx ? d : w)*offset;
      const cx = x + nx*w/2 + nz*center, cz = z + nz*d/2 - nx*center;
      const ry = Math.atan2(nx,nz), color = screenColors[spot];
      const at = (dist,dy = 0) => [cx+nx*dist, y+dy, cz+nz*dist, ry];
      screenCases.push([...at(.53), W+.55,H+.5,2.76]);
      screens[spot].push([...at(2.27), W,H,1]);
      screenGlows.push([...at(2.41), W+Math.min(13,W*1.5), H+Math.min(14,H*1.7), 1,color]);
      screenLEDs.push([...at(2.31,H*.5+.15),W*.98,.115,.11,color]);
    };
    if (Math.abs(x)===38 && w===50 && (z===114 || z===38 || z===-38)) {
      const east=x>0, nx=east?-1:1;
      const ad = z===114 ? east?0:15 : z===38 ? east?15:14 : east?14:1;
      // Place human-scale marquees below the lower canopy. The tall panel
      // is turned towards traffic approaching from the adjacent intersection.
      wall(0,1,ad,15.6,30,29,.207*nx);
      wall(0,1,east?16:17,18,3.8,7.16,.207*nx);
      wall(0,1,east?4:5,6,h*.53,h*.49,-.173*nx);
      wall(nx,0,east?16:17,18,3.5,6.54,-.112*nx);
      wall(nx,0,east?1:14,18,36,40,.163*nx);
      wall(nx,0,east?6:4,7,41,42,-.17*nx);
      wall(0,-1,east?17:16,22,4.5,14.34,-.14*nx);
      return;
    }
    const front = x===-190 && z===266 ? 0 : x===-266 && z===266 ? 3 : x===-114 && z===342 ? 1 : -1;
    if (front >= 0) {
      const W = Math.min(w*.71, h*.24), H = W*2.25;
      wall(0,1,front,W,H,h*.79-H/2);
      wall(0,1,front===0?8:front===1?10:9,w*.62,w*.145,h*.79-H-w*.115);
      const nx = x < -228 ? 1 : -1;
      wall(nx,0,front===0?4:front===1?6:5,d*.235,h*.49,h*.54,nx*.13);
      return;
    }
    const dx = x - (bi-4.5)*76, dz = z - (bj-4.5)*76;
    const faces = [[Math.sign(dx)||1,0],[0,Math.sign(dz)||1]];
    if (!dx && !dz) faces.push([-1,0],[0,-1]);
    for (const [nx,nz] of faces) {
      if (random() > (h > 60 ? .66 : .42)) continue;
      const span = nx?d:w;
      const panel = random();
      if (h>42 && panel < .33) {
        const W = Math.min(span*(.46+random()*.23), h*.243);
        const H = W*(1.9+random()*.42);
        wall(nx,nz,Math.floor(random()*4),W,H,10+H/2+random()*(h*.81-H-10));
      } else if (h>30 && panel < .61) {
        const H = Math.min(h*.51,span*1.3);
        wall(nx,nz,4+Math.floor(random()*4),H*.19,H,h*(.4+random()*.15),random()>.5?.18:-.18);
      } else {
        const W = span*.7;
        wall(nx,nz,8+Math.floor(random()*6),W,W*.25,8+random()*Math.max(0,h*.78-W*.125-8));
      }
    }
  }
  function buildSignage() {
    const plane = new THREE.PlaneGeometry(1,1);
    screens.forEach((list,i) => {
      if (!list.length) return;
      const [w,h] = i<4||i===14||i===15 ? [512,1024] : i<8 ? [192,1024] : [768,192];
      const map = canvasTex(w,h,(g,W,H) => screenArt(g,W,H,i));
      // Keep active panels in front of their cases even on 16-bit depth buffers.
      inst(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({
        map, toneMapped:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-3
      }),list);
    });
    inst(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:0x192131,metalness:.55,roughness:.36}),screenCases);
    inst(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({toneMapped:false}),screenLEDs);
    const glow = canvasTex(128,128,(g) => {
      const gradient = g.createRadialGradient(64,64,8,64,64,64);
      gradient.addColorStop(0,'white'); gradient.addColorStop(.64,'#fff8');
      gradient.addColorStop(1,'#fff0'); g.fillStyle = gradient; g.fillRect(0,0,128,128);
    });
    inst(plane,new THREE.MeshBasicMaterial({
      map:glow, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, opacity:.24, toneMapped:false
    }),screenGlows);
  }
  return {addSignage,buildSignage};
}
