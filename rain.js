// Wet street reflections and a low-light camera. All targets are reused across frames.
// Three r128 writes the display transfer function to the sRGB targets. Post passes
// read their stored values directly for glare thresholding and the final film curve.
function createRain({ THREE:T, renderer, scene, camera, canvasTex, mulberry32 }) {
  const makeTarget = depth => new T.WebGLRenderTarget(1,1,{
    depthBuffer:depth, stencilBuffer:false, encoding:T.sRGBEncoding
  });
  const frame=makeTarget(true), mirror=makeTarget(true), glow=makeTarget(false), veil=makeTarget(false);
  const mirrored = camera.clone(), forward=new T.Vector3(), screen=new T.Vector2();
  const roads=[], seed=mulberry32(9243);
  const grain=canvasTex(256,256,g=>{
    const img=g.createImageData(256,256);
    for(let i=0;i<img.data.length;i+=4){
      for(let k=0;k<3;k++) img.data[i+k]=seed()*256;
      img.data[i+3]=255;
    }
    g.putImageData(img,0,0);
  },true,true);
  grain.anisotropy=2;
  const shared={
    wetView:{value:mirror.texture}, grainMap:{value:grain}, wetStrength:{value:0},
    driver:{value:new T.Vector4()}, heading:{value:new T.Vector2()}, clockWet:{value:0}
  };
  function wet(mesh) {
    roads.push(mesh);
    mesh.material.onBeforeCompile = shader=>{
      Object.assign(shader.uniforms,shared);
      const varying='varying vec3 wetPos; varying vec4 wetClip;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        wetClip=gl_Position;
        wetPos=(modelMatrix*vec4(transformed,1.)).xyz;`);
      shader.fragmentShader=varying+`
        uniform vec4 driver;
        uniform vec2 heading;
        uniform sampler2D wetView,grainMap;
        uniform float wetStrength,clockWet;
      `+shader.fragmentShader.replace('#include <fog_fragment>',`
        #include <fog_fragment>
        vec2 w=wetPos.xz;
        float fade=1.-smoothstep(32.,119.,length(w-cameraPosition.xz));
        vec3 fine=texture2D(grainMap,w*.076).rgb-.5;
        float pool=texture2D(grainMap,w*.0019).g;
        float asphaltNoise=texture2D(grainMap,w*.006).r;
        vec2 ripple=texture2D(grainMap,w*.026+vec2(.001, .008)*clockWet).rg-.5;
        float gloss=smoothstep(.2,.86,pool*.67+asphaltNoise*.33);
        vec2 jitter=(fine.xy+.48*ripple)*vec2(.013,.074)*(1.1-.78*gloss);
        vec2 uv=wetClip.xy/wetClip.w*vec2(-.5,.5)+.5+jitter;
        vec3 refl=texture2D(wetView,uv).rgb;
        float grazing=1.-abs(normalize(cameraPosition-wetPos).y);
        float amount=wetStrength*fade*(.21+.46*gloss)*(.28+.72*grazing);
        // Dark patches of asphalt retain broad, broken reflections. White road paint scatters them.
        gl_FragColor.rgb *= vec3(.68,.87,1.)*(.85+.19*asphaltNoise+.18*fine.x);
        gl_FragColor.rgb += refl*(.55+refl)*amount*(1.-.51*diffuseColor.g);
        vec2 rel=w-driver.xy;
        float z=dot(rel,heading);
        float x=abs(dot(rel,vec2(heading.y,-heading.x)));
        float dy=max(0.,-z-2.32);
        float brake=smoothstep(2.15,2.6,-z)*exp(-dy*.49)*exp(-abs(x-.82+fine.r*.08)/(.18+dy*.082));
        float beam=smoothstep(2.,3.,z)*exp(-max(z-4.,0.)*.088)*exp(-abs(x-.81)/(.48+max(z,0.)*.14));
        vec3 lamps=vec3(.98,.054,.018)*brake*driver.w+vec3(.46,.67,.72)*beam*.62;
        gl_FragColor.rgb+=lamps*driver.z*(.6+.58*gloss+.52*fine.y);
      `);
    };
  }

  const rainPositions=[], alphas=[];
  for(let i=0;i<2600;i++){
    const x=seed()*36, y=seed()*22, z=seed()*36;
    rainPositions.push(x,y,z,x,y,z);
    alphas.push(0,.075+seed()*.26);
  }
  const rainGeo=new T.BufferGeometry();
  rainGeo.setAttribute('position',new T.Float32BufferAttribute(rainPositions,3));
  rainGeo.setAttribute('strength',new T.Float32BufferAttribute(alphas,1));
  const rain=new T.LineSegments(rainGeo,new T.ShaderMaterial({
    uniforms:{time:shared.clockWet},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time;
      attribute float strength;
      varying float alpha;
      void main(){
        vec3 stride=vec3(36.,22.,36.);
        vec3 p=mod(position-cameraPosition+vec3(-1.55,-19.,.61)*time,stride)-stride*.5;
        alpha=strength*smoothstep(1.,4.,length(p))*(1.-smoothstep(10.,18.,length(p)));
        p+=strength*vec3(-.09,-1.04,.033);
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
      }`,
    fragmentShader:'varying float alpha;void main(){ gl_FragColor=vec4(.48,.74,.88,alpha); }'
  }));
  rain.frustumCulled=false; scene.add(rain);

  const quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2)); quad.frustumCulled=false;
  const pass=(uniforms,code)=>new T.ShaderMaterial({
    uniforms, depthWrite:false,depthTest:false,toneMapped:false,
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 p;\n'+code
  });
  const pixel={value:new T.Vector2()};
  const bloom=(tex,bright)=>pass({tex:{value:tex},pixel},`
    uniform sampler2D tex;
    uniform vec2 pixel;
    vec3 tap(float x,float y){
      vec3 c=texture2D(tex,p+vec2(x,y)*pixel*${bright?'1.65':'6.5'}).rgb;
      ${bright?'c*=smoothstep(.57,.96,max(c.r,max(c.b,c.g)));':''}
      return c;
    }
    void main(){
      vec3 c=tap(0.,0.)*4.;
      c+=2.*(tap(1.,0.)+tap(-1.,0.)+tap(0.,1.)+tap(0.,-1.));
      c+=tap(1.,1.)+tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.);
      gl_FragColor=vec4(c/16.,1.);
    }`);
  const highlights=bloom(frame.texture,true),blur=bloom(glow.texture,false);
  const grade=pass({base:{value:frame.texture},light:{value:glow.texture},halo:{value:veil.texture},
    grain:{value:grain},time:shared.clockWet,pixel},`
    uniform sampler2D base,light,halo,grain;
    uniform vec2 pixel;
    uniform float time;
    void main(){
      vec2 d=p-.5;
      vec3 c=texture2D(base,p).rgb;
      vec3 aa=.25*(texture2D(base,p+vec2(0.,pixel.y)).rgb+texture2D(base,p-vec2(0.,pixel.y)).rgb+
                     texture2D(base,p+vec2(pixel.x,0.)).rgb+texture2D(base,p-vec2(pixel.x,0.)).rgb);
      c=mix(c,aa,.12+.28*smoothstep(.14,.45,length(c-aa)));
      vec3 haloC=texture2D(halo,p).rgb;
      vec2 a=pixel*vec2(17.,17.);
      haloC+=.5*(texture2D(halo,p+a).rgb+texture2D(halo,p-a).rgb+
        texture2D(halo,p+vec2(a.x,-a.y)).rgb+texture2D(halo,p+vec2(-a.x,a.y)).rgb);
      vec3 radiance=texture2D(light,p).rgb*.31+haloC*.235;
      c=max(vec3(0.),(c-.027)*1.085);
      c+=radiance*(1.-min(c,.99)*.59);
      c=mix(vec3(.008,.018,.038),c,1.-.72*dot(d,d));
      c+=(texture2D(grain,gl_FragCoord.xy/256.+fract(time*.7)).r-.5)*.019;
      gl_FragColor=vec4(c,1.);
    }`);
  function drawQuad(material,destination){
    renderer.setRenderTarget(destination);
    quad.material=material;renderer.render(quad,quadCamera);
  }
  function draw(time,car,quality) {
    renderer.getDrawingBufferSize(screen);
    if(frame.width!==screen.x || frame.height!==screen.y){
      const w=screen.x,h=screen.y;
      frame.setSize(w,h);mirror.setSize(Math.ceil(w*.45),Math.ceil(h*.45));
      glow.setSize(Math.ceil(w/4),Math.ceil(h/4));veil.setSize(Math.ceil(w/12),Math.ceil(h/12));
      pixel.value.set(1/w,1/h);
    }
    shared.clockWet.value=time;
    if(car){
      shared.driver.value.set(car.pos.x,car.pos.z,car.pos.y<.7 && !car.dead ? 1:0,car.inp.t<0?1.45:.91);
      shared.heading.value.set(Math.sin(car.yaw),Math.cos(car.yaw));
    } else shared.driver.value.z=0;
    shared.wetStrength.value=0;
    if(quality>0 && camera.position.y<14 && camera.position.y>.05 && Math.abs(camera.position.x)<440) {
      mirrored.copy(camera);
      mirrored.position.y=.04-camera.position.y;
      camera.getWorldDirection(forward);forward.y*=-1;
      mirrored.up.y*=-1;
      mirrored.lookAt(forward.add(mirrored.position));
      mirrored.far=220;mirrored.updateProjectionMatrix();
      for(const m of roads) m.visible=false;
      rain.visible=false;
      renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(mirror); renderer.render(scene,mirrored);
      renderer.shadowMap.autoUpdate=true;
      for(const m of roads) m.visible=true;
      rain.visible=true;
      shared.wetStrength.value=Math.min(1,(14-camera.position.y)/6);
    }
    renderer.setRenderTarget(frame);renderer.render(scene,camera);
    drawQuad(highlights,glow);drawQuad(blur,veil);drawQuad(grade,null);
  }
  return {wet,draw};
}
