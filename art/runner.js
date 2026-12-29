// The Blender export groups surfaces by rigid joint and finish. Attachment
// points follow animHuman, including both hand pivots and the neck swivel.
function makeRunner(THREE) {
  const { bones, groups, colors } = /* RUNNER_GEOMETRY */ {};
  const joints = {root:new THREE.Group()};
  for (const [name,[parent,x,y,z]] of Object.entries(bones)) {
    const part = joints[name] = new THREE.Group();
    const [,px,py,pz] = bones[parent] || ['',0,0,0];
    part.position.set((x-px)/1000,(y-py)/1000,(z-pz)/1000);
    joints[parent].add(part);
  }
  const finishes = {
    matte:new THREE.MeshStandardMaterial({roughness:.66}),
    shell:new THREE.MeshStandardMaterial({metalness:.32,roughness:.40}),
    alloy:new THREE.MeshStandardMaterial({metalness:.72,roughness:.27}),
    lit:new THREE.MeshBasicMaterial({toneMapped:false})
  };
  for (const m of Object.values(finishes)) {
    m.vertexColors = true;
    m.side = THREE.DoubleSide;
    m._lin = true;
  }
  const palette = colors.map(v=>new THREE.Color(v).convertSRGBToLinear());
  for (const [bone,finish,count,packed] of groups) {
    const data = Uint8Array.from(atob(packed), x=>x.charCodeAt(0));
    const v = new DataView(data.buffer);
    const position = new Float32Array(count*3), normal = new Int8Array(count*3), color = new Float32Array(count*3);
    const indices = new Uint16Array((data.length-10*count)/2);
    for (let i=0;i<count;i++) {
      for (let k=0;k<3;k++) {
        position[3*i+k] = v.getInt16(10*i+k*2,true)/20000;
        normal[3*i+k] = v.getInt8(10*i+6+k);
      }
      palette[data[10*i+9]].toArray(color,3*i);
    }
    for (let i=0;i<indices.length;i++) indices[i]=v.getUint16(count*10+i*2,true);
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position',new THREE.BufferAttribute(position,3));
    mesh.setAttribute('normal',new THREE.BufferAttribute(normal,3,true));
    mesh.setAttribute('color',new THREE.BufferAttribute(color,3));
    mesh.setIndex(new THREE.BufferAttribute(indices,1));
    const object = new THREE.Mesh(mesh,finishes[finish]);
    object.castShadow = finish !== 'lit';
    object.receiveShadow = true;
    joints[bone].add(object);
  }
  const {root,body,spine,head,hipL,hipR,kneeL,kneeR} = joints;
  const arm = s => ({sh:joints['sh'+s],el:joints['el'+s],hand:joints['hand'+s]});
  root.userData = {body,spine,head,hipL,hipR,kneeL,kneeR,L:arm('L'),R:arm('R'),ph:0};
  return root;
}
