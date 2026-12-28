// Exact port of DG-08N-R path_eval.py and path_proof.py, with bounded UI helpers.
export const H=4, DT=.25, FLOOR=.4, NOMINAL=2000, REDUNDANCY=.5, TEST={AC:0,DC_SPLIT:.25,DUAL:.5};
export const ARCHS=['AC','DC_SPLIT','DUAL'], FAULTS=['HEALTHY','AC_PATH_LOST','DC_PATH_LOST','BOTH_PATHS_LOST','COMMON_SOURCE_LOST'];
export const ARCH_LABELS={AC:'Konvensional AC',DC_SPLIT:'DC tunggal + pompa AC',DUAL:'AMANAH-DAYA / DSRC'};
export const FAULT_LABELS={HEALTHY:'Normal',AC_PATH_LOST:'Inverter AC gagal',DC_PATH_LOST:'Jalur DC gagal',BOTH_PATHS_LOST:'Kedua jalur gagal',COMMON_SOURCE_LOST:'Sumber bersama gagal'};
export const PLANS=[];
for(const a of [0,1])for(const b of [0,1])for(const p of [null,0,1,2])for(const q of [null,4,5,6,7,8,9,10]){
 const S=Array(16).fill(12),M=Array(16).fill(0);
 for(const [z,t] of [[a,4],[b,12]]) if(z){for(let k=t;k<t+4;k++)S[k]+=45;for(let k=t;k<t+2;k++)S[k]+=50}
 for(const t of [p,q])if(t!==null)for(let k=t;k<t+2;k++)M[k]+=125;
 PLANS.push({id:PLANS.length,events:a+b,pumps:+(p!==null)+ +(q!==null),S,M,ES:S.reduce((x,y)=>x+y,0)*DT,EM:M.reduce((x,y)=>x+y,0)*DT,tM:M.filter(v=>v>0).length*DT,PK:Math.max(...S.map((s,i)=>s+M[i])),a,b});
}
export function routes(arch,fault){
 if(['BOTH_PATHS_LOST','COMMON_SOURCE_LOST'].includes(fault))return [];
 return [['A',fault!=='AC_PATH_LOST'],['D',fault!=='DC_PATH_LOST']].filter(([r,ok])=>ok&&(r==='A'?['AC','DUAL'].includes(arch):['DC_SPLIT','DUAL'].includes(arch))).map(([r])=>r);
}
export const budget=(SOC,SOH)=>NOMINAL*(SOH-.05)*(SOC-.03-FLOOR);
export function energy(p,r,arch,fault,ea=.9,ed=.86,lm=1.1,p0A=10,p0D=1.2,ctrl=1,sleep=1,adapter=1){
 if(r==='A')return (p.ES/adapter+p.EM)*lm/ea+H*p0A+(arch==='DUAL'?H*(ctrl+REDUNDANCY):0)+TEST[arch];
 const idleA=fault==='AC_PATH_LOST'?0:sleep*(H-p.tM);
 return p.ES*lm/ed+p.EM*lm/ea+p.tM*p0A+idleA+H*(p0D+ctrl+(arch==='DUAL'?REDUNDANCY:0))+TEST[arch];
}
export function powerok(p,r,fault,P,lm=1.1,adapter=1){
 if(fault==='AC_PATH_LOST'&&p.pumps)return false;
 return r==='A'?Math.max(...p.S.map((s,i)=>s/adapter+p.M[i]))*lm<=P+1e-9:Math.max(...p.S)*lm<=150+1e-9&&Math.max(...p.M)*lm<=P+1e-9;
}
function lexGreater(a,b){for(let i=0;i<a.length;i++){if(a[i]>b[i])return true;if(a[i]<b[i])return false}return false}
export function select(arch,fault,SOC,SOH,P,request={events:2,pumps:2,allowA:true,allowB:true}){
 const cap=budget(SOC,SOH);let best=null;
 for(const r of routes(arch,fault))for(const p of PLANS){
  if(p.events>request.events||p.pumps>request.pumps||(!request.allowA&&p.a)||(!request.allowB&&p.b))continue;
  if(!powerok(p,r,fault,P))continue;
  const e=energy(p,r,arch,fault);if(e>cap+1e-9)continue;
  const rank=[p.events,p.pumps,-e,-p.PK,p.a,-p.id];
  if(!best||lexGreater(rank,best.rank))best={r,p,e,rank,margin:cap-e,cap,arch,fault};
 }
 return best;
}
export function fullRequest(arch,fault,P,request={events:2,pumps:2,allowA:true,allowB:true}){
 let best=null;
 for(const r of routes(arch,fault))for(const p of PLANS){
  if(p.events!==request.events||p.pumps!==request.pumps||(!request.allowA&&p.a)||(!request.allowB&&p.b)||!powerok(p,r,fault,P))continue;
  let e=energy(p,r,arch,fault);if(!best||e<best.e)best={r,p,e};
 }return best;
}
export function trace(x,world){
 if(!x)return {ok:null,remaining:[],power:[]};
 const {p,r,arch,fault}=x,{soc,soh,ea,ed,lm,P}=world;
 let remain=NOMINAL*soh*(soc-FLOOR)-TEST[arch],ok=routes(arch,fault).includes(r),remaining=[remain],power=[];
 for(let i=0;i<16;i++){
  const S=p.S[i]*lm,M=p.M[i]*lm;if(M&&fault==='AC_PATH_LOST')ok=false;
  let pin;if(r==='A'){if(S+M>P+1e-9)ok=false;pin=(S+M)/ea+10+(arch==='DUAL'?1+REDUNDANCY:0)}
  else{if(S>150+1e-9||M>P+1e-9)ok=false;pin=S/ed+1.2+1+(arch==='DUAL'?REDUNDANCY:0);if(M)pin+=M/ea+10;else if(fault!=='AC_PATH_LOST')pin+=1}
  remain-=DT*pin;remaining.push(remain);power.push(pin);if(remain<-1e-8)ok=false;
 }return {ok,remaining,power};
}
export const worstTrace=(x,SOC,SOH,P)=>trace(x,{soc:SOC-.03,soh:SOH-.05,ea:.90,ed:.86,lm:1.1,P});
export function voltage(v,r,p){const d=v*v-4*r*p;return d<0?null:(v+Math.sqrt(d))/2}
export function proof(v,r,p,err=0){const actual=voltage(v,r,p),measured=actual===null?null:actual+err,lower=measured===null?null:measured-.1;return {actual,measured,lower,accept:lower!==null&&lower>=21.6}}
export function pvPower(irradiance,angle,temp,nominal=500){return Math.max(0,nominal*(irradiance/1000)*Math.max(0,Math.cos(angle*Math.PI/180))*(1-.004*(temp-25)))}
export function hourRadiance(hour){return hour>=6&&hour<=18?1000*Math.max(0,Math.sin((hour-6)/12*Math.PI)):0}
