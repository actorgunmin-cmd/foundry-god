import { PixelPainter, makeRamp, drawPixelLightPool } from '../isoSprites.js';
import { ARCH_STATE, emit, on } from './archBus.js';
import { buildMaps, floorZAt, unitAt } from './archMap.js';
import { baked, mix, smooth, pixelRect } from './archTransit.js';

const ink='#222e42', gold=makeRamp('#bf9146'), ivory=makeRamp('#d6c59d');
const ports = { z1:[58.5,12.5], z3:[14.5,6.5], z11:[98,44], z5:[69,38], z2:[18,39], z8:[66,68] };
const routes=[['z1','z3','z11'],['z5','z2'],['z8','z11']];
const cargo=['#69c2f3','#ecb263','#a5de9f','#e08aa4'];

function freighter(frame) {
  const p=new PixelPainter(208,90,104,47);
  // Scanline hull narrows to a brass nose, with four longitudinal cloth panels.
  for(let x=20;x<196;x++) {
    const s=(x-107)/89, radius=Math.round(27*Math.sqrt(Math.max(0,1-s*s)));
    const top=33-radius;
    p.rect(x,top,1,2*radius+1,ink);
    if(radius<3) continue;
    p.rect(x,top+1,1,radius*2-2,ivory.mid);
    p.rect(x,top+2,1,Math.ceil(radius*0.26),ivory.hi2);
    p.rect(x,33+Math.round(radius*0.26),1,Math.ceil(radius*0.35),'#46546b');
    p.rect(x,33+Math.round(radius*0.61),1,Math.max(1,Math.floor(radius*0.39)-1),ink);
    for(const band of [42,73,109,146,174]) {
      const seam=band+Math.round(3*s);
      if(x>=seam && x<seam+3) p.rect(x,top+1,1,2*radius-1,x===seam ? gold.hi : gold.lo);
    }
  }
  for(let i=0;i<16;i++) {
    p.rect(7+i,9+i,3,13,'#91394a');
    p.rect(7+i,48-i,3,12,'#b3484a');
  }
  p.rect(4,31,30,5,ink); p.rect(2,31,26,2,gold.hi);
  for(const x of [61,86,134,154]) p.line(x,50,x+(x<100?9:-9),71,gold.lo);
  p.rect(65,68,86,6,ink); p.rect(70,66,76,3,gold.hi);
  p.rect(72,73,71,7,'#734d40'); p.rect(79,80,57,3,ink);
  for(let x=75;x<143;x+=8) {
    p.rect(x,69,6,5,'#577b8d'); p.rect(x,69,4,3,'#adf2ed');
  }
  p.rect(88,45,29,6,gold.mid);
  for(let x=91;x<=113;x+=5) p.rect(x,47,3,1,ink);
  for(const [x,y] of [[39,52],[77,58],[139,58],[170,50]]) {
    p.rect(x-3,y-3,7,7,ink); p.rect(x-2,y-2,5,4,gold.mid);
    const dx=[0,4,6,4][frame], dy=[7,5,0,-5][frame];
    p.line(x-dx,y-dy,x+dx,y+dy,'#d7dfce');
    p.rect(x-1,y-1,3,3,gold.hi2);
  }
  return p;
}

function parcelDrone(frame) {
  const p=new PixelPainter(18,15,9,6), color=cargo[Math.floor(frame/2)];
  for(const x of [4,13]) {
    const r=frame%2 ? 1 : 4;
    p.rect(x-r,1,2*r+1,1,'#bbebf1'); p.rect(x,2,1,3,ink);
  }
  p.rect(2,5,14,3,ink); p.rect(5,4,8,3,'#e9dfca');
  p.rect(6,5,5,1,'#3a8d9e'); p.rect(8,8,2,2,ink);
  p.rect(5,10,8,5,ink); p.rect(6,10,6,4,color); p.rect(8,10,1,4,ivory.hi2);
  return p;
}

function parachute() {
  const p=new PixelPainter(26,30,13,26);
  for(let x=1;x<25;x++) {
    const top=11-Math.round(9*Math.sqrt(Math.max(0,1-((x-13)/12)**2)));
    p.rect(x,top,1,13-top-(Math.floor(x/4)%2),Math.floor(x/4)%2 ? '#c9594a' : '#f7dfaf');
  }
  p.line(2,12,10,23,ivory.mid); p.line(24,12,16,23,ivory.mid); p.line(13,12,13,23,ivory.mid);
  p.rect(8,22,10,7,ink); p.rect(9,23,8,5,gold.mid); p.rect(12,23,2,5,gold.hi2);
  return p;
}

function shipAt(t) {
  const a=t*Math.PI/80;
  return [52+44*Math.cos(a),52+44*Math.sin(a)];
}

export class ArchLife {
  constructor() {
    this.t=0;
    this.serial=0;
    this.drops=[];
    this.lanterns=[];
    this.dropIn=32;
    this.lanternIn=5;
    this.drones=[];
    this.unlisten=[on('supplyDrop',()=>this.drop()),on('lantern',e=>this.lantern(e?.islandId))];
  }

  dispose() { for(const off of this.unlisten) off(); }

  drop() {
    const [gx,gy]=shipAt(this.t);
    for(let i=0;i<3;i++) this.drops.push({ id:this.serial++, age:-i*0.55, gx, gy, slot:i });
    this.drops=this.drops.slice(-18);
  }

  lantern(id) {
    const m=buildMaps(), u=m.islandById.get(id) || m.islandById.get('hub');
    this.lanterns.push({ id:this.serial++, gx:u.cx, gy:u.cy, z:u.z+16, age:0 });
    if(this.lanterns.length>40) this.lanterns.shift();
  }

  update(dt,t,agents,actors) {
    this.t=t;
    const phase=(t+5)%45;
    Object.assign(ARCH_STATE.sim.whale,{ active:phase<31, xNorm:mix(-0.12,1.12,phase/31), yNorm:0.24+0.045*Math.sin(phase*0.25), frame:Math.floor(t*5)%12 });
    this.dropIn-=dt;
    if(this.dropIn<=0) { emit('supplyDrop',{islandId:'hub'}); this.dropIn=65; }
    this.lanternIn-=dt;
    if(this.lanternIn<=0) {
      const active=agents.filter(a=>a?.isBusy);
      const agent=active[this.serial%Math.max(1,active.length)];
      if(agent) {
        const actor=actors?.get?.(agent.id) ?? actors?.[agent.id];
        const island=unitAt(actor?.gx,actor?.gy);
        emit('lantern',{islandId:island?.kind==='island' ? island.id : 'hub'});
      }
      this.lanternIn=10;
    }
    for(const p of this.drops) p.age+=dt;
    for(const l of this.lanterns) l.age+=dt;
    this.drops=this.drops.filter(p=>p.age<13);
    this.lanterns=this.lanterns.filter(l=>l.age<60);
    this.drones=this.formation(t);
  }

  formation(t) {
    const count=Math.min(8,4+ARCH_STATE.sim.load.activeAgents);
    const drones=[];
    for(let i=0;i<count;i++) {
      const route=routes[i%3], group=Math.floor(i/3);
      const lengths=route.map((id,n)=>{
        const a=ports[id], b=ports[route[(n+1)%route.length]];
        return Math.hypot(a[0]-b[0],a[1]-b[1])/8+1;
      });
      let tick=(t+i%3*3+group*0.4)%lengths.reduce((a,b)=>a+b,0), leg=0;
      while(leg<route.length-1 && tick>=lengths[leg]) tick-=lengths[leg++];
      const from=route[leg], to=route[(leg+1)%route.length];
      const a=ports[from],b=ports[to],u=Math.min(1,tick/(lengths[leg]-1));
      const gx=mix(a[0],b[0],u)+group*0.36, gy=mix(a[1],b[1],u)-group*0.36;
      const z=Math.max(...[from,to].map(id=>buildMaps().islandById.get(id).z))+60;
      drones.push(baked('delivery-'+i,gx,gy,z,2*(i%4)+Math.floor(t*12)%2,parcelDrone,'delivery'));
    }
    return drones;
  }

  shadows(id) {
    return this.drones.filter(p=>unitAt(p.gx,p.gy)?.id===id).map(p=>({
      gx:p.gx,gy:p.gy,z:floorZAt(p.gx,p.gy),depth:p.gx+p.gy,draw(ctx,x,y,hw) {
        pixelRect(ctx,x,y,hw/16,-4,0,8,2,'#1c213c68');
      }
    }));
  }

  sprites(t) {
    const air=[baked('token-freighter',...shipAt(t),190,Math.floor(t*8)%4,freighter),...this.drones];
    for(const p of this.drops) {
      if(p.age<0) continue;
      const u=smooth(Math.min(1,p.age/12)), sway=Math.sin(p.age*1.6)*Math.sin(Math.PI*u);
      const gx=mix(p.gx,41+p.slot,u)+sway,gy=mix(p.gy,44,u);
      if(p.age<12) air.push(baked('parcel-'+p.id,gx,gy,mix(180,24,u),0,parachute,'parachute'));
      else air.push({key:'landing-'+p.id,gx,gy,z:24,draw(ctx,x,y,hw) {
        for(let i=-2;i<=2;i++) pixelRect(ctx,x,y,hw/16,i*(2+6*(p.age-12)),-2+Math.abs(i),3,2,'#d9cfaf88');
      }});
    }
    for(const l of this.lanterns) {
      const wind=ARCH_STATE.sim.wind, drift=l.age*0.05*wind.speed;
      air.push({key:'lantern-'+l.id,gx:l.gx+drift*Math.cos(wind.dirRad),gy:l.gy+drift*Math.sin(wind.dirRad),z:l.z+l.age*3.4,
        draw(ctx,x,y,hw) {
          const k=hw/16*(1-0.7*l.age/60);
          drawPixelLightPool(ctx,Math.round(x),Math.round(y),10,'#ffad55',hw,0.75*(1-l.age/60));
          pixelRect(ctx,x,y,k,-3,-8,6,7,'#cf7746');
          pixelRect(ctx,x,y,k,-2,-7,4,5,'#ffe4a0');
          pixelRect(ctx,x,y,k,-2,-1,4,2,ink);
        }});
    }
    return air;
  }
}
