()=>{const out=[],W=innerWidth,H=innerHeight,raiz=document.querySelector('#lupa[open]')||document.querySelector('dialog[open]')||document.body;
const vis=e=>{for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const s=getComputedStyle(x);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<.05)return false}return true};
const nom=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).join('.'):'');
const dx=document.documentElement.scrollWidth-W;if(dx>0)out.push('DESBORDA '+dx);
const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT),ts=[];let n;while(n=w.nextNode()){const t=n.textContent.trim();if(!t||!n.parentElement||n.parentElement.closest('script,style,option,.salto,#intro'))continue;const e=n.parentElement;if(!vis(e))continue;const r=document.createRange();r.selectNodeContents(n);const b=[...r.getClientRects()].filter(q=>q.width>1&&q.height>1);if(b.length)ts.push({t:t.slice(0,34),e,n,r})}
const corre=e=>{for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);if(/auto|scroll/.test(s.overflowX)&&x.scrollWidth>x.clientWidth+1)return x}return null};
for(const q of ts){const e=q.e;
 // cortado por su propia caja
 for(let x=e,i=0;x&&x!==raiz&&i<4;x=x.parentElement,i++){const s=getComputedStyle(x);if(s.overflow!=='visible'&&!/auto|scroll/.test(s.overflowX)&&s.textOverflow!=='ellipsis'){if(!x.matches('#tCurso>div')&&(x.scrollWidth>x.clientWidth+2||x.scrollHeight>x.clientHeight+3)){out.push('CORTADO "'+q.t+'" en '+nom(x)+' '+x.scrollWidth+'x'+x.scrollHeight+'>'+x.clientWidth+'x'+x.clientHeight);break}}}
 // se sale de su botón o tarjeta
 const eli=(()=>{for(let x=e;x&&x!==raiz;x=x.parentElement)if(getComputedStyle(x).textOverflow==='ellipsis')return x})();if(eli){const b=eli.getBoundingClientRect(),w=b.right>W+1||b.width<40;if(w)out.push('ELIPSIS SIN LUGAR "'+q.t+'"');q.r=eli;continue}
 const c=e.closest('button,a.bt,.op,.t,.cel,.caja,.dia,.hr,.prod,.nvc,.nums div,.pest'),rb=q.r.getBoundingClientRect();if(c){const b=c.getBoundingClientRect();if(rb.left<b.left-1||rb.right>b.right+1||rb.top<b.top-2||rb.bottom>b.bottom+2)out.push('AFUERA "'+q.t+'" de '+nom(c)+' '+[rb.left-b.left,b.right-rb.right,rb.top-b.top,b.bottom-rb.bottom].map(Math.round))}
 if(!corre(e)&&(rb.left<-1||rb.right>W+1))out.push('FUERA DE PANTALLA "'+q.t+'" '+Math.round(rb.left)+'..'+Math.round(rb.right));
 // tapado por otra cosa
 e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});dispatchEvent(new Event('scroll'));/* al deslizar se va la indicación de abajo */for(const b of [...q.r.getClientRects()].slice(0,3)){if(b.width<2||b.height<2)continue;for(const f of [.08,.5,.92]){const px=b.left+b.width*f,py=b.top+b.height/2;if(px<0||px>W||py<0||py>H)continue;const st=document.elementsFromPoint(px,py),h=st[0];if(h&&h!==e&&!e.contains(h)&&!h.contains(e)){const z=getComputedStyle(h);if(getComputedStyle(e).pointerEvents==='none')continue;out.push('TAPADO "'+q.t+'" por '+nom(h));f===9;break}}}}
// textos encimados entre sí
scrollTo(0,0);const L=ts.flatMap(q=>[...q.r.getClientRects()].filter(b=>b.width>2&&b.height>2).map(b=>({t:q.t,e:q.e,b,fijo:!!(q.e.closest('header,.barra,.sup,.top,.aviso,.tira'))})));
for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],c=L[j];if(a.e===c.e||a.fijo!==c.fijo)continue;const ix=Math.min(a.b.right,c.b.right)-Math.max(a.b.left,c.b.left),iy=Math.min(a.b.bottom,c.b.bottom)-Math.max(a.b.top,c.b.top);if(ix>3&&iy>Math.min(a.b.height,c.b.height)*.34&&!corre(a.e)&&!corre(c.e))out.push('ENCIMADOS "'+a.t+'" y "'+c.t+'"')}
return [...new Set(out)]}
