import * as THREE from 'three';

// Bounded GPU particle pool and visual-only chassis dynamics. No model assets changed.
export class DrivingFX {
    constructor(scene, mobile = false) {
        this.scene = scene;
        this.count = mobile ? 96 : 240;
        this.particles = Array.from({length:this.count}, () => ({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,kind:0,max:1}));
        this.cursor = 0; this.carry = 0; this.skidCursor=0; this.skidClock=0; this.pitch = 0; this.roll = 0; this.previousSpeed = 0;
        this.positions = new Float32Array(this.count*3);
        this.colors = new Float32Array(this.count*3);
        this.sizes = new Float32Array(this.count);
        this.opacity = new Float32Array(this.count);
        this.geometry = new THREE.BufferGeometry();
        for (const [name,data,size] of [['position',this.positions,3],['color',this.colors,3],['aSize',this.sizes,1],['aOpacity',this.opacity,1]]) {
            this.geometry.setAttribute(name,new THREE.BufferAttribute(data,size).setUsage(THREE.DynamicDrawUsage));
        }
        this.material = new THREE.ShaderMaterial({
            transparent:true,depthWrite:false,vertexColors:true,
            vertexShader:`attribute float aSize; attribute float aOpacity; varying vec3 vColor; varying float vAlpha;
            void main(){vColor=color;vAlpha=aOpacity;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*240.0/max(1.0,-mv.z),1.0,72.0);}`,
            fragmentShader:`varying vec3 vColor;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5)*2.0;float a=(1.0-smoothstep(.15,1.0,r))*vAlpha;gl_FragColor=vec4(vColor,a);}`
        });
        this.points = new THREE.Points(this.geometry,this.material); this.points.frustumCulled=false; scene.add(this.points);
        const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
        const ctx=canvas.getContext('2d'); const g=ctx.createRadialGradient(32,32,2,32,32,32);
        g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(.58,'rgba(0,0,0,.48)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
        this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
        this.shadow.rotation.x=-Math.PI/2;scene.add(this.shadow);this.shadow.visible=false;
        const skidGeo=new THREE.PlaneGeometry(.20,1.0);skidGeo.rotateX(-Math.PI/2);
        this.skids=new THREE.InstancedMesh(skidGeo,new THREE.MeshBasicMaterial({color:0x17191e,transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),mobile?128:384);
        this.skids.count=0;this.skids.frustumCulled=false;this.skids.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(this.skids);
        this.skidTransform=new THREE.Object3D();
        this.headlight=new THREE.SpotLight(0xcce7ff,0,42,.42,.72,1.6);
        this.headlight.castShadow=false;scene.add(this.headlight,this.headlight.target);
        this.brakeGlow=new THREE.PointLight(0xff183d,0,5,2);scene.add(this.brakeGlow);
        this.impactEnergy=0;
        this.rainDrops=Array.from({length:mobile?80:220},()=>({x:(Math.random()-.5)*38,y:Math.random()*13,z:(Math.random()-.5)*45}));
        this.rainPositions=new Float32Array(this.rainDrops.length*6);
        const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(this.rainPositions,3).setUsage(THREE.DynamicDrawUsage));
        this.rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xb5d9ff,transparent:true,opacity:.32,depthWrite:false}));this.rain.frustumCulled=false;this.rain.visible=false;scene.add(this.rain);
    }
    reset(speed=0) { this.previousSpeed=speed;this.pitch=this.roll=this.carry=0;for(const p of this.particles)p.life=0;this.points.visible=false;this.shadow.visible=false;this.skids.count=0;this.skidCursor=0;this.skidClock=0;this.headlight.intensity=0;this.brakeGlow.intensity=0;this.impactEnergy=0;this.rain.visible=false; }
    emit(x,y,z,angle,kind) {
        const p=this.particles[this.cursor++%this.count], r=Math.random()-.5;
        const side=(Math.random()<.5?-1:1)*.65;
        p.x=x+Math.cos(angle)*side+Math.sin(angle)*1.45;p.y=y+.28;p.z=z-Math.sin(angle)*side+Math.cos(angle)*1.45;
        p.kind=kind;p.life=p.max=kind!==0?.32+Math.random()*.22:.65+Math.random()*.45;
        const velocity=kind!==0?13:3;
        p.vx=Math.sin(angle)*velocity+r*3;p.vz=Math.cos(angle)*velocity+r*3;p.vy=kind!==0?.3:1.1+Math.random();
    }
    update(dt,physics,car,world,enabled=true,controls={}) {
        if(!enabled||!physics||!car){this.reset();return;}
        const rainy=world?.game?.raceManager?.activeEvent?.weather==='rain';
        this.rain.visible=rainy;
        if(rainy){this.rain.position.set(physics.x,physics.y,physics.z);for(let i=0;i<this.rainDrops.length;i++){const p=this.rainDrops[i],j=i*6;p.y-=dt*15;p.x+=dt*1.1;p.z+=dt*(Math.abs(physics.speed)*.14);if(p.y<0||p.z>22.5||p.x>19){p.y=13;p.x=(Math.random()-.5)*38;p.z=(Math.random()-.5)*45;}this.rainPositions.set([p.x,p.y,p.z,p.x-.10,p.y+.75,p.z-.18],j);}this.rain.geometry.attributes.position.needsUpdate=true;}
        const speed=physics.speed, accel=(speed-this.previousSpeed)/Math.max(dt,.001);this.previousSpeed=speed;
        const k=1-Math.exp(-dt*8);
        const fx=-Math.sin(physics.angle),fz=-Math.cos(physics.angle);
        const night=world?.style?.night || world?.game?.sunLight?.intensity<.8;
        this.headlight.position.set(physics.x+fx*1.7,physics.y+.65,physics.z+fz*1.7);
        this.headlight.target.position.set(physics.x+fx*24,physics.y-.05,physics.z+fz*24);
        this.headlight.intensity+=( (night?85:0)-this.headlight.intensity)*k;
        this.brakeGlow.position.set(physics.x-fx*1.7,physics.y+.48,physics.z-fz*1.7);
        this.brakeGlow.intensity+=((controls.brake?6:night?1.5:0)-this.brakeGlow.intensity)*k;
        this.pitch+=(THREE.MathUtils.clamp(accel*.0025,-.07,.07)-this.pitch)*k;
        this.roll+=(THREE.MathUtils.clamp(physics.steerInput*Math.abs(speed)*.0019,-.095,.095)-this.roll)*k;
        // Euler YXZ keeps the canonical heading independent of local pitch/roll.
        car.rotation.order='YXZ';car.rotation.x=this.pitch;car.rotation.z=this.roll;
        this.points.visible=true;
        this.shadow.visible=true;this.shadow.position.set(physics.x,(world?.getHeight?.(physics.x,physics.z) ?? physics.y)+.035,physics.z);
        this.shadow.scale.set(2.7,4.8,1);this.shadow.rotation.set(-Math.PI/2,0,-physics.angle);
        const kind=physics.isNitroActive?(physics.nitroMode==='SHOCKWAVE'?2:physics.nitroMode==='PERFECT'?1:3):0;
        this.skidClock+=dt;
        if(physics.isDrifting&&Math.abs(physics.slipAngle||0)>.12&&this.skidClock>.055){
            this.skidClock=0;
            for(const side of [-.72,.72]){
                const a=physics.angle,x=physics.x+Math.cos(a)*side+Math.sin(a)*1.15,z=physics.z-Math.sin(a)*side+Math.cos(a)*1.15;
                this.skidTransform.position.set(x,(world?.getHeight?.(x,z)??physics.y)+.028,z);
                this.skidTransform.rotation.y=a;this.skidTransform.scale.set(1,1,Math.max(1,Math.abs(speed)*.057));this.skidTransform.updateMatrix();
                const index=this.skidCursor++%this.skids.instanceMatrix.count;this.skids.setMatrixAt(index,this.skidTransform.matrix);this.skids.count=Math.min(this.skidCursor,this.skids.instanceMatrix.count);
            }
            this.skids.instanceMatrix.needsUpdate=true;
        }
        const rate=physics.isNitroActive?65:physics.isDrifting?42:0;
        this.carry+=rate*dt;
        while(this.carry>=1){this.emit(physics.x,physics.y,physics.z,physics.angle,kind);this.carry--;}
        for(let i=0;i<this.count;i++){
            const p=this.particles[i];p.life=Math.max(0,p.life-dt);const j=i*3;
            if(p.life>0){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const t=p.life/p.max;
                this.positions[j]=p.x;this.positions[j+1]=p.y;this.positions[j+2]=p.z;
                const rgb=p.kind===2?[.83,.25,1]:p.kind===3?[1,.62,.15]:p.kind===1?[.24,.8,1]:[.72,.75,.79];
                this.colors[j]=rgb[0];this.colors[j+1]=rgb[1];this.colors[j+2]=rgb[2];
                this.sizes[i]=p.kind!==0?.16+.28*t:.45+(1-t)*1.8;
                this.opacity[i]=t*(p.kind!==0?.85:.30);
            }else this.opacity[i]=0;
        }
        for(const attr of Object.values(this.geometry.attributes))attr.needsUpdate=true;
    }
}
