import * as THREE from 'three';

// Original fictional voxel cars. Shared loader contract, true wheel pivots,
// canonical -Z forward, ground at zero. No external assets or copied meshes.
const defs=[
 ['apex_ion','Ion GT','Electric Hypercar','hyper',0x18bed8,330,9.8,9.4,8.6,220000,'Dual-motor electric','AWD','720 HP'],
 ['apex_ronin','Ronin R','Street Tuner','tuner',0xdbc044,275,8.7,9.7,9.8,54000,'2.6L twin-turbo I6','RWD','390 HP'],
 ['apex_ember','Ember 440','Muscle Coupe','muscle',0xc94d31,290,9.2,8.2,9.5,69000,'7.2L V8','RWD','530 HP'],
 ['apex_mistral','Mistral Club','Retro Roadster','retro',0x4184de,245,8.2,9.4,9.1,39000,'2.0L turbo I4','RWD','260 HP'],
 ['apex_kestrel','Kestrel Rally','Rally Hatch','rally',0xeeeeee,255,8.9,9.7,9.6,65000,'1.6L turbo I4','AWD','320 HP'],
 ['apex_bastion','Bastion X','Expedition 4x4','truck',0x71885c,215,7.9,7.9,7.7,83000,'3.5L twin-turbo V6','4WD','410 HP'],
 ['apex_vanta','Vanta LM','Endurance Prototype','prototype',0x3c354e,350,9.9,9.8,8.5,420000,'Hybrid racing V6','AWD','840 HP'],
 ['apex_comet','Comet RS','Hot Hatch','hatch',0xeb6fa3,235,8.0,9.6,8.8,31000,'2.0L turbo I4','FWD','275 HP']
];
export const ORIGINAL_CARS=Object.freeze(defs.map(([id,name,cls,shape,color,topSpeed,accel,handling,drift,price,engine,drivetrain,power])=>Object.freeze({id,name,class:cls,shape,color,topSpeed,accel,handling,drift,price,engine,drivetrain,power,trans:shape==='hyper'?'Single-speed drive':'6-speed sport transmission',brakeForce:shape==='truck'?68:78,nitroMultiplier:shape==='prototype'?1.55:1.45})));
const shapes={
 hyper:[2.03,4.65,.30,.72,1.08,1.20,.34,.25,1.47],
 tuner:[1.84,4.25,.32,.86,1.38,1.72,.32,.23,1.38],
 muscle:[1.98,4.90,.36,.99,1.45,1.65,.37,.27,1.65],
 retro:[1.75,4.03,.30,.76,1.18,1.40,.31,.22,1.29],
 rally:[1.86,4.04,.34,.91,1.56,2.10,.34,.24,1.30],
 truck:[2.10,5.05,.51,1.15,1.95,2.18,.46,.30,1.65],
 prototype:[2.12,4.95,.25,.58,1.02,1.05,.35,.28,1.65],
 hatch:[1.75,3.76,.30,.86,1.46,1.92,.31,.22,1.20]
};
export function createOriginalVehicle(id){
 const spec=ORIGINAL_CARS.find(c=>c.id===id);if(!spec)return null;
 const [w,l,base,deck,roof,cabin,radius,tireWidth,axle]=shapes[spec.shape],s=spec.shape;
 const root=new THREE.Group();root.name='vehicle_'+id;
 const paint=new THREE.MeshStandardMaterial({color:spec.color,metalness:.38,roughness:.36,envMapIntensity:1});
 const dark=new THREE.MeshStandardMaterial({color:0x151923,metalness:.18,roughness:.68});
 const glass=new THREE.MeshStandardMaterial({color:0x273c50,metalness:.53,roughness:.20});
 const alloy=new THREE.MeshStandardMaterial({color:0xb8c8d6,metalness:.75,roughness:.28});
 const rubber=new THREE.MeshStandardMaterial({color:0x111217,roughness:.94});
 const white=new THREE.MeshStandardMaterial({color:0xe8f8ff,emissive:0x9edaff,emissiveIntensity:.8});
 const red=new THREE.MeshStandardMaterial({color:0xff203e,emissive:0xd31532,emissiveIntensity:.9});
 const accent=new THREE.MeshStandardMaterial({color:s==='rally'?0x146bdc:s==='prototype'?0x5cf1ff:0xf4f3df,metalness:.22,roughness:.46});
 const box=(parent,mat,x,y,z,a,b,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 // Stepped, faceted bodywork rather than a single rectangular hull.
 box(root,dark,0,base+.06,0,w*.88,.17,l*.91);
 box(root,paint,0,(base+deck)/2,0,w*.94,deck-base,l*.91);
 box(root,paint,0,deck-.07,-l*.30,w*.92,.16,l*.31);
 box(root,paint,0,deck-.10,l*.34,w*.95,.18,l*.25);
 box(root,dark,0,base+.12,-l*.48,w*.91,.14,.13);
 box(root,dark,0,base+.12,l*.48,w*.96,.18,.15);
 const cz=s==='muscle'?.29:s==='truck'?-.38:s==='prototype'?.10:.05;
 const cw=w*(s==='prototype'?.50:.73);
 box(root,glass,0,(deck+roof)/2,cz,cw,roof-deck,cabin*.84);
 box(root,paint,0,roof-.05,cz,cw*.86,.10,cabin*.76);
 // Pixel stair-step windshield / rear glass, pillars and mirrors.
 for(const side of [-1,1]){
  box(root,paint,side*cw*.48,(deck+roof)/2,cz-cabin*.32,.075,roof-deck,.10);
  box(root,paint,side*cw*.48,(deck+roof)/2,cz+cabin*.32,.075,roof-deck,.10);
  box(root,dark,side*w*.52,deck+.05,cz-cabin*.35,.17,.10,.22);
  box(root,white,side*w*.30,deck-.10,-l*.465,w*.27,.105,.07);
  box(root,red,side*w*.31,deck-.10,l*.463,w*.28,.11,.07);
  box(root,dark,side*w*.48,base+.12,0,.10,.16,l*.43);
  // Four named wheel pivots; each wheel's axle is local X.
  for(const [end,z] of [['f',-axle],['r',axle]]){
   const group=new THREE.Group();group.name='wheel_'+end+(side===-1?'l':'r');group.position.set(side*(w/2-tireWidth*.30),radius,z);root.add(group);
   const tire=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,tireWidth,12,1),rubber);tire.rotation.z=Math.PI/2;tire.castShadow=true;group.add(tire);
   const rim=new THREE.Mesh(new THREE.CylinderGeometry(radius*.64,radius*.64,tireWidth*1.04,10),alloy);rim.rotation.z=Math.PI/2;group.add(rim);
   box(group,dark,side*tireWidth*.55,0,0,.025,radius*.73,.055);
   box(group,dark,side*tireWidth*.55,0,0,.025,.055,radius*.73);
   // Raised voxel fenders, with empty lower wheel area.
   box(root,paint,side*w*.45,radius*1.93,z,.22,.12,radius*1.92);
  }
 }
 box(root,dark,0,deck-.18,-l*.47,w*.35,.12,.08);
 if(['hyper','prototype','tuner','rally'].includes(s)){
  for(const side of [-1,1])box(root,dark,side*w*.31,deck+.14,l*.40,.12,.34,.15);
  box(root,s==='rally'?accent:dark,0,deck+.34,l*.40,w*.94,.10,.37);
 }
 if(s==='prototype'){box(root,accent,0,deck+.02,-l*.29,.18,.045,l*.31);box(root,paint,0,roof+.13,cz+.38,.12,.30,.62);}
 if(s==='muscle'){box(root,dark,0,deck+.05,-l*.28,.55,.13,.70);for(const side of [-1,1])box(root,accent,side*.16,deck+.10,-l*.30,.09,.02,.85);}
 if(s==='rally'){box(root,accent,0,deck+.035,-l*.28,w*.50,.045,.70);for(const side of [-1,1]){box(root,accent,side*w*.477,deck-.26,0,.028,.15,1.32);box(root,white,side*.23,deck+.05,-l*.45,.16,.16,.15);}}
 if(s==='truck'){box(root,dark,0,deck+.03,l*.31,w*.78,.14,l*.27);box(root,dark,0,roof+.12,cz,w*.86,.12,1.25);for(const side of [-1,1])box(root,alloy,side*w*.49,base+.03,0,.20,.10,2.1);}
 if(s==='retro'){box(root,alloy,0,base+.2,-l*.49,w*.93,.09,.06);box(root,accent,0,deck+.025,-l*.29,.16,.04,.75);}
 if(s==='hatch')box(root,dark,0,roof-.10,cz+cabin*.48,cw,.12,.25);
 return {root,dimensions:new THREE.Vector3(w+tireWidth*.4,roof+.34,l),groundOffset:0,forward:new THREE.Vector3(0,0,-1),up:new THREE.Vector3(0,1,0),right:new THREE.Vector3(1,0,0)};
}
