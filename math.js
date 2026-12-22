"use strict";
const D=Math.PI/180, norm=x=>(x%360+360)%360, angle=x=>norm(x+180)-180;
const sun=(time,lat,lon)=>{
 let date=new Date(time),y=date.getUTCFullYear(),a=Date.UTC(y,0,1),b=Date.UTC(y+1,0,1);
 let g=2*Math.PI*(time-a-43200000)/(b-a),c=Math.cos,s=Math.sin;
 let eq=229.18*(.000075+.001868*c(g)-.032077*s(g)-.014615*c(2*g)-.040849*s(2*g));
 let dec=.006918-.399912*c(g)+.070257*s(g)-.006758*c(2*g)+.000907*s(2*g)-.002697*c(3*g)+.00148*s(3*g);
 let ha=(time%86400000/240000+eq/4+lon-180)*D,phi=lat*D;
 return {time,alt:Math.asin(s(phi)*s(dec)+c(phi)*c(dec)*c(ha))/D,az:norm(180+Math.atan2(s(ha),c(ha)*s(phi)-Math.tan(dec)*c(phi))/D)};
};
function dayPath(date,lat,lon){
 let a=new Date(date+'T00:00:00'),b=new Date(a); b.setDate(b.getDate()+1);
 let out=[]; for(let t=+a;t<+b;t+=60000)out.push(sun(t,lat,lon));return out
}
function intervals(points,predicate){
 const ranges=[];let current;
 for(let p of points){
  if(predicate(p)){
   if(!current){current={start:p,end:p};ranges.push(current)}
   current.end=p;
  }else current=null;
 }
 return ranges
}
function windowsFor(points,head,side,from=0){
 return intervals(points,p=>p.time>=from&&p.alt>=0&&(side==='gold'?p.alt<=6:Math.abs(angle(p.az-head-Number(side)))<=22.5&&p.alt<=65))
}
const speeds=[4000,3200,2500,2000,1600,1250,1000,800,640,500,400,320,250,200,160,125,100,80,60,50,40,30,25,20,15,13,10,8,6,5,4,3.2,2.5].map(x=>1/x).concat(.5,.6,.8,1,1.3,1.6,2,2.5,3.2,4,5,6,8,10,13,15,20,25,30);
function nearest(t){return speeds.reduce((i,x,j)=>Math.abs(Math.log(x/t))<Math.abs(Math.log(speeds[i]/t))?j:i,0)}
function exposure(lux,n,iso){return lux>0?250*n*n/(iso*lux):null}
function dof(f,n,d){
 const s=1000*d,H=f*f/(n*.03),near=s*H/(H+s-f),far=s-f>=H?Infinity:s*H/(H-s+f);
 return {near:near/1000,far:far/1000,width:(far-near)/1000}
}
