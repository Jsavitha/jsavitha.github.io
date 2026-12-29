const {sin,cos,PI}=Math
for(let i=-20;i<=20;i++){
 const h=4+Math.pow(cos(i*.42),2)*36*Math.exp(-i*i/210)+6*sin(i*5)**2
 document.querySelector('#wave').innerHTML+='<path stroke="'+(i<0?'#69fada':'#9acaff')+'" stroke-width="4" stroke-linecap="round" d="M'+(180+i*4.5)+' '+(103-h)+'v'+2*h+'"/>'
}
const c=document.querySelector('canvas'),ctx=c.getContext('2d')
c.width=c.height=1400
ctx.translate(700,700)
const points=[]
for(let i=0;i<450;i++){
 const t=2*PI*i/450,r=340+124*cos(3*t+.5)
 for(let j=0;j<69;j++){
  const a=2*PI*j/69+t*2, b=2*t+.36
  const f=131+16*sin(5*a+3*t),x=(r+f*cos(a))*cos(b),y=(r+f*cos(a))*sin(b),z=200*sin(3*t+.5)+f*sin(a)
  points.push([x,y,z,cos(a),sin(a)])
 }
}
function paint(angle){
 ctx.clearRect(-700,-700,1400,1400)
 const co=cos(angle),si=sin(angle)
 for(const [x,y,z,a,b] of points){
 const Y=y*co-z*si,Z=y*si+z*co,depth=(Z+660)/1320
 const l=1.1+2.5*depth+1.15*a
 ctx.fillStyle='hsla('+(185+38*x/600+21*b)+',95%,'+(44+33*depth+8*a)+'%,'+(.18+.78*depth+.12*a)+')'
 ctx.fillRect(x*.97-Y*.24,Y*.97+x*.24,l,l)
 }
}
paint(.72)
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 let frame
 document.querySelector('.hero').onpointermove=e=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>paint(.72+.24*(e.clientX/innerWidth-.5)))}
}
