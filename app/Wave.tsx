import {useEffect,useRef} from "react";
export default function Wave(){
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const el=canvas.current!;
  function draw(){
   const ctx=el.getContext("2d")!;
   const w=el.offsetWidth,h=el.offsetHeight,ratio=Math.min(2,devicePixelRatio);
   el.width=w*ratio;el.height=h*ratio;
   ctx.scale(ratio,ratio);
   let seed=58;const rand=()=> (seed=seed*16807%2147483647)/2147483647;
   const sin=Math.sin;
   function surface(t:number,z:number){
    return h*(.50+.15*sin(t*10-3.7+2.6*z)+.15*sin(t*14.4+1.1-2.3*z)+.32*(z-.5)+.032*sin(25*t+2*z));
   }
   ctx.globalCompositeOperation="lighter";
   for(let i=0;i<w*.95;i++){
    const t=rand(),y=rand()*h;
    ctx.fillStyle='rgba(172,158,255,'+(.05+rand()**3*.7)+')';
    ctx.beginPath();ctx.arc(w*t,y,rand()*.96,0,7);ctx.fill();
   }
   for(let row=0;row<50;row++){
    const z=row/49;
    const hue=Math.round(260-30*z);
    ctx.beginPath();
    for(let x=0;x<=w;x+=3)ctx.lineTo(x,surface(x/w,z));
    ctx.lineWidth=.78;
    ctx.strokeStyle='hsla('+hue+',98%,68%,'+(.12+.22*(1-z)**2)+')';ctx.stroke();
    for(let x=3*sin(z*8)+z*58;x<w;x+=5.5){
     const t=x/w, v=surface(t,z),r=rand();
     ctx.fillStyle='hsla('+(hue+sin(t*10)*12)+',100%,'+(63+16*r)+'%,'+(.42+.43*r)+')';
     ctx.beginPath();ctx.arc(x,v,.55+r*.6,0,7);ctx.fill();
     if(r>.78){
      ctx.fillStyle='rgba(175,146,255,'+rand()*.64+')';
      ctx.beginPath();ctx.arc(x,v+(rand()-.5)*76,rand()*1.15,0,7);ctx.fill();
     }
    }
   }
  }
  const ro=new ResizeObserver(draw);ro.observe(el);return ()=>ro.disconnect();
 },[]);
 return <canvas className="wave" ref={canvas} aria-hidden="true"/>;
}
