// Original loop-based electronic racing soundtrack. No third-party recordings.
const THEMES = {
    neo_tazader:{bpm:138,root:45,chords:[0,8,3,10],bright:.86},
    chiang_tung:{bpm:150,root:43,chords:[0,5,8,3],bright:.74},
    curitiba:{bpm:126,root:48,chords:[0,7,9,5],bright:1},
    nantwich:{bpm:116,root:50,chords:[0,5,3,10],bright:.68},
    menu:{bpm:104,root:45,chords:[0,8,3,10],bright:.50},
    garage:{bpm:96,root:48,chords:[0,5,9,7],bright:.45}
};
const hz=n=>440*Math.pow(2,(n-69)/12);
export function buildRacingScore(ctx,key) {
    const t=THEMES[key]||THEMES.neo_tazader, sr=22050, beat=60/t.bpm, duration=beat*32;
    const length=Math.round(duration*sr), buffer=ctx.createBuffer(2,length,sr);
    const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
    let seed=1234567;
    const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296*2-1;};
    function add(start,dur,pan,amp,fn){
        const n=Math.ceil(dur*sr),offset=Math.round(start*sr),lg=Math.sqrt((1-pan)*.5)*amp,rg=Math.sqrt((1+pan)*.5)*amp;
        for(let i=0;i<n;i++){const k=(offset+i)%length,v=fn(i/sr);left[k]+=v*lg;right[k]+=v*rg;}
    }
    const sin=Math.sin, tau=2*Math.PI;
    for(let b=0;b<32;b++){
        const start=b*beat,root=t.root+t.chords[Math.floor(b/8)];
        const quiet=key==='menu'||key==='garage';
        add(start,.27,0,quiet?.13:.32,x=>sin(tau*(48*x+47*(1-Math.exp(-x*34))/34))*Math.exp(-x*17));
        if(b%2===1)add(start,.16,0,quiet?.035:.13,x=>(noise()*.7+sin(tau*185*x)*.3)*Math.exp(-x*26));
        for(let step=0;step<4;step++){
            const s=start+step*beat/4, note=root+(step===3&&b%2?12:0), f=hz(note-12);
            add(s,beat*.20,0,.15,x=>(sin(tau*f*x)+.24*sin(tau*2*f*x)+.10*sin(tau*3*f*x))*Math.min(1,x*100)*Math.exp(-x*9));
            add(s,.065,step%2?.4:-.35,quiet?.025:.055,x=>noise()*Math.exp(-x*75)*(1-Math.exp(-x*400)));
            const melody=[0,7,12,15,19,15,12,7][(b*4+step)%8];
            const mf=hz(root+12+melody);
            add(s,beat*.36,step%2?.55:-.55,.055*t.bright,x=>sin(tau*mf*x+0.45*sin(tau*mf*2*x))*Math.min(1,x*130)*Math.exp(-x*11));
        }
        if(b%8===0)for(const [idx,interval] of [0,3,7,12].entries()){
            const f=hz(root+interval);
            add(start,beat*8,idx%2?.65:-.65,.035,x=>(sin(tau*f*x)+.2*sin(tau*f*1.003*x))*Math.min(1,x/.4,(beat*8-x)/.5));
        }
    }
    for(let i=0;i<length;i++){left[i]=Math.tanh(left[i]*1.35);right[i]=Math.tanh(right[i]*1.35);}
    return buffer;
}
