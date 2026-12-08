import * as THREE from 'three';

// Route-local voxel scenery. All supports and roadside props stay outside
// the guardrails; overhead structures have at least 7 m road clearance.
// Instanced solid and emissive batches are chunked for frustum culling.
const PALETTES={
 neo_tazader:{base:0x263349,trim:0x667c9e,glow:0x2eeaff,alt:0xf343c8,signs:['NEO / 01','APEX LEAGUE','NIGHT RUN']},
 chiang_tung:{base:0x615a4b,trim:0xd9b57a,glow:0xffc25a,alt:0xf18b30,signs:['TOUGE / 02','SUMMIT PASS','HAIRPIN AHEAD']},
 curitiba:{base:0x376a7f,trim:0xe9d5ad,glow:0x9ff3ff,alt:0xff955b,signs:['COAST / 03','MARINA DISTRICT','HORIZON RUN']},
 nantwich:{base:0x79513b,trim:0xc5b085,glow:0xffd394,alt:0xe4a050,signs:['RALLY / 04','VILLAGE AHEAD','FINAL STAGE']}
};
export function planRoadDressing(world){
 const route=world.route,style=world.style,p=PALETTES[style.id]||PALETTES.neo_tazader;
 const chunks=[],span=route.zMax-route.zMin,half=style.road.width/2+style.road.shoulder;
 for(let z0=route.zMin;z0<route.zMax;z0+=240){
  const solid=[],glow=[],signs=[];
  const box=(list,x,y,z,sx,sy,sz,color,angle=0)=>list.push({x,y,z,sx,sy,sz,color,angle});
  const verge=(z,side,extra)=>{const b=world.getRoadBounds(z),x=b.centerX+side*(half+extra);return {x,y:Math.max(b.y,world.getTrackHeight(x,z)),z,angle:b.heading||0};};
  for(let z=z0+20;z<Math.min(z0+240,route.zMax-18);z+=40){
   const i=Math.round((z-route.zMin)/40),side=i%2?1:-1,v=verge(z,side,2.1);
   // Kilometer posts, reflective caps, contrasting arrows/reflectors.
   box(solid,v.x,v.y+.65,z,.23,1.3,.24,0xddddcc);
   box(glow,v.x,v.y+1.12,z,.25,.20,.26,p.glow);
   if(style.id==='neo_tazader'){
    const a=verge(z,side,4.5);
    // Street kiosk / vending booth with lit awning and vertical neon stripes.
    box(solid,a.x,a.y+1.1,z,2.1,2.2,2.0,p.base);
    box(solid,a.x,a.y+2.30,z,2.5,.22,2.4,p.trim);
    box(glow,a.x-side*1.07,a.y+1.50,z,.045,.82,1.45,i%2?p.alt:p.glow);
    for(let k=0;k<3;k++)box(glow,a.x,a.y+2.5,z+(k-1)*.6,1.8,.11,.09,p.glow);
   }else if(style.id==='chiang_tung'){
    const a=verge(z,side,4.2);
    for(let k=0;k<4;k++){const size=1.5-(k%3)*.3;box(solid,a.x+side*k*.72,a.y+size*.47,z+(k-1.5)*.8,size,size*.95,size,p.base,(i+k)*.7);}
    box(solid,v.x,v.y+1.55,z,.15,.95,1.30,0x343840);
    for(let k=0;k<3;k++)box(glow,v.x-side*.09,v.y+1.55,z+(k-1)*.36,.04,.55,.13,p.glow);
   }else if(style.id==='curitiba'){
    const a=verge(z,side,4.6);
    // Coastal marina: stacked shipping crates, blue-white bollards.
    if(i%3===0){for(let k=0;k<3;k++)box(solid,a.x+side*k*1.15,a.y+.65,z,1.05,1.30,2.6,[0x276b8d,0xb85d40,0xe0b65e][k]);}
    else{box(solid,a.x,a.y+.55,z,2.0,1.10,2.4,p.trim);box(solid,a.x,a.y+1.23,z,2.25,.22,2.65,p.base);box(glow,a.x-side*1.14,a.y+1.24,z,.045,.13,1.9,p.glow);}
   }else{
    const a=verge(z,side,3.9);
    // Farm fence, hay bales and red-white rally bollards.
    for(let k=0;k<4;k++)box(solid,a.x,a.y+.6,z+k*1.4,.15,1.2,.15,p.base);
    for(const h of [.42,.92])box(solid,a.x,a.y+h,z+2.1,.11,.12,4.3,p.trim);
    if(i%2===0)for(let k=0;k<3;k++)box(solid,a.x+side*1.7,a.y+.49,z+k*1.1,.95,.98,.98,0xbfa254);
   }
  }
  // Wide, high-mounted racing gantries and visible signs every 240 metres.
  const gz=z0+115;
  if(gz<route.zMax-25&&gz>route.zMin+25){
   const b=world.getRoadBounds(gz),width=half+2.5,y=b.y;
   // Sample a generous span using the actual road width; no road intrusion.
   for(const side of [-1,1]){
    const v=verge(gz,side,2.5),height=y+9-v.y;
    if(height>0)box(solid,v.x,v.y+height/2,gz,.42,height,.50,p.base);
    box(glow,v.x,y+8.5,gz,.60,.26,.65,p.glow);
   }
   box(solid,b.centerX,y+9,gz,width*2+.7,.64,.68,p.base);
   box(glow,b.centerX,y+8.6,gz,width*2,.10,.20,p.glow);
   signs.push({x:b.centerX,y:y+8.1,z:gz+.42,width:Math.min(12,width*1.4),text:p.signs[chunks.length%p.signs.length]});
  }
  chunks.push({solid,glow,signs});
 }
 return chunks;
}
export function buildRoadDressing(world){
 const group=new THREE.Group();group.name='apex_route_detail';
 const chunks=planRoadDressing(world),solidMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.68,metalness:.18}),glowMaterial=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const materials=[solidMaterial,glowMaterial],textures=[],signCache=new Map(),dummy=new THREE.Object3D(),color=new THREE.Color();
 const batch=(entries,material)=>{
  if(!entries.length)return;
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material,entries.length);
  entries.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.rotation.set(0,v.angle,0);dummy.scale.set(v.sx,v.sy,v.sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.setHex(v.color));});
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);
 };
 function signMaterial(text){
  if(signCache.has(text))return signCache.get(text);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#101c30';ctx.fillRect(0,0,512,96);ctx.strokeStyle='#78e8ff';ctx.lineWidth=6;ctx.strokeRect(5,5,502,86);
  ctx.font='bold 36px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#eaf9ff';ctx.fillText(text,256,48,475);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.NearestFilter;
  const mat=new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide});textures.push(tex);materials.push(mat);signCache.set(text,mat);return mat;
 }
 for(const chunk of chunks){
  batch(chunk.solid,solidMaterial);batch(chunk.glow,glowMaterial);
  for(const s of chunk.signs){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(s.width,1.5),signMaterial(s.text));mesh.position.set(s.x,s.y,s.z);group.add(mesh);}
 }
 // Floating, animated nitro pickups along alternating driving lanes.
 const pickups=[],pickupMat=new THREE.MeshBasicMaterial({color:0x5bf4ff,toneMapped:false});
 materials.push(pickupMat);
 for(let z=world.route.zMax-110,i=0;z>world.route.zMin+40;z-=150,i++){
  const b=world.getRoadBounds(z),x=b.centerX+(i%2?1:-1)*world.style.road.width*.21,y=world.getTrackHeight(x,z)+.92;
  const mesh=new THREE.Mesh(new THREE.OctahedronGeometry(.52),pickupMat);mesh.position.set(x,y,z);group.add(mesh);
  pickups.push({mesh,x,y,z,used:false,phase:i*.8});
 }
 let elapsed=0;
 return {group,propCount:chunks.reduce((n,c)=>n+c.solid.length+c.glow.length+c.signs.length,0)+pickups.length,
 resetPickups(){for(const p of pickups){p.used=false;p.mesh.visible=true;}},
 update(dt,player){elapsed+=dt;for(const p of pickups){if(p.used)continue;p.mesh.rotation.y=elapsed*2.5+p.phase;p.mesh.position.y=p.y+Math.sin(elapsed*4+p.phase)*.17;
  if(player&&player.speed>2&&Math.abs(player.x-p.x)<1.9&&Math.abs(player.z-p.z)<3.2){p.used=true;p.mesh.visible=false;player.nitroCharge=Math.min(1,(player.nitroCharge||0)+.28);world.game?.audioEngine?.playSelection?.();}
 }},
 dispose(){for(const mat of materials)mat.dispose();for(const tex of textures)tex.dispose();}};

}
