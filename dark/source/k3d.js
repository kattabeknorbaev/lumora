/* ---------- 3D viewer, built from the real Panoee tour of each sample venue (TD) ----------
   Nothing here is modelled by hand. For every venue the app reads the tour that already exists in Panoee:
   the panoramas, the GPS point of each one, and the links between them. From that it draws
   1) a site model: the drone panorama laid on the ground, a photo sphere at each scene's real position, the walking links;
   2) the panorama itself when a sphere or a pin is tapped, with the tour's own hotspots to walk on. */
const K3D=(()=>{
  const DEG=Math.PI/180,RS=1.75,FIT=30.5;
  let R,cv,cam,ray,v3,v2,ready=null,raf=0,host=null,id=null,D=null,ui=null,W=0,H=0,o={},mode='map',si=0,token=0,stage=0,PS=null,pmesh=null,fly=null,netFail=0,styled=false,flash=0;
  const maps={},TEX={},ATL={};let bigQ=[],pins=[],hots=[];
  const M={az:.5,el:.9,zoom:1,auto:true,of:null,az0:.5,t0:0};
  const P={yaw:0,pitch:0,fov:78,auto:false,speed:.05};
  const G={on:false,x:0,y:0,sx:0,sy:0,t0:0,moved:0,pts:new Map(),pd:0};
  /* full panoramas come live from Panoee's CDN. The claude.ai preview cannot reach other sites, so there the page uses the reduced copies published beside it (pano/). */
  const net=()=>netFail<3&&(IN_ARTIFACT||navigator.onLine!==false);
  const pv=(k,i)=>IN_ARTIFACT?'pano/'+k+'_'+String(i).padStart(2,'0')+'.webp':TD[k].base+TD[k].sc[i].pv;
  function init(){if(ready!==null)return ready;try{if(!window.THREE||typeof TD==='undefined')throw 0;cv=document.createElement('canvas');cv.className='k3cv';
      R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setPixelRatio(Math.min(window.devicePixelRatio||1,2));R.setClearColor(0x000000,0);R.outputEncoding=THREE.sRGBEncoding;
      cam=new THREE.PerspectiveCamera(32,1,.3,3000);ray=new THREE.Raycaster();v3=new THREE.Vector3();v2=new THREE.Vector2();ready=true}catch(e){ready=false}return ready}
  /* one stylesheet with each venue's thumbnail sheet, so chips can show a scene with a class instead of repeating the image */
  function styles(){if(styled)return;styled=true;const st=document.createElement('style');st.textContent=Object.keys(TD).map(k=>'.at-'+k+'{background-image:url('+TD[k].atlas.src+');background-size:'+(TD[k].atlas.cols*200)+'% '+(TD[k].atlas.rows*100)+'%}').join('');document.head.appendChild(st)}
  const tilePos=(d,i)=>{const c=d.atlas.cols,r=d.atlas.rows,x=i%c,y=Math.floor(i/c);return ((x*2+.5)/(c*2-1)*100).toFixed(2)+'% '+(r>1?y/(r-1)*100:0).toFixed(2)+'%'};
  const sth=(k,i)=>'<i class="sth at-'+k+'" style="background-position:'+tilePos(TD[k],i)+'"></i>';
  /* big panoramas are 4000 x 2000 (about 32 MB each on the GPU), so only the current venue's are kept, three at most */
  function inUse(t){if(pmesh&&pmesh.material.map===t)return true;const m=maps[id];return !!(m&&m.gu&&m.gu.map.value===t)}
  function trim(){for(let i=0;i<bigQ.length&&bigQ.length>3;i++){const x=TEX[bigQ[i].u];if(!x||!x.t||!inUse(x.t)){if(x&&x.t)x.t.dispose();delete TEX[bigQ[i].u];bigQ.splice(i,1);i--}}}
  function prune(k){for(const key in maps){const m=maps[key];if(key!==k&&m.gu&&m.hi){m.hi=false;m.gu.map.value=m.lo||null;if(!m.lo)m.gparts.forEach(p=>p.visible=false)}}
    if(pmesh&&pmesh.userData.k!==k){pmesh.material.map=null;pmesh.material.color.set(0x20242B);pmesh.material.needsUpdate=true}
    bigQ=bigQ.filter(e=>{if(e.k===k)return true;const x=TEX[e.u];if(x&&x.t)x.t.dispose();delete TEX[e.u];return false})}
  function loadTex(url,cb,big,k,mip){let e=TEX[url];if(e){if(e.done)cb(e.t);else e.q.push(cb);return}
    e=TEX[url]={t:null,q:[cb],done:false};const l=new THREE.TextureLoader();l.setCrossOrigin('anonymous');
    const fin=t=>{e.t=t;e.done=true;const q=e.q;e.q=[];q.forEach(f=>f(t))};
    l.load(url,t=>{t.encoding=THREE.sRGBEncoding;if(mip){t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());t.wrapS=THREE.RepeatWrapping}else{t.minFilter=THREE.LinearFilter;t.generateMipmaps=false}
      if(big){if(k!==id){t.dispose();delete TEX[url];return fin(null)}bigQ.push({u:url,k});trim()}fin(t)},undefined,()=>{if(big)netFail++;delete TEX[url];fin(null)})}
  function atlas(k,cb){const a=ATL[k];if(a&&a.t)return cb(a.t);if(a)return a.q.push(cb);ATL[k]={t:null,q:[cb]};loadTex(TD[k].atlas.src,t=>{ATL[k].t=t;ATL[k].q.forEach(f=>f(t));ATL[k].q=[]})}
  function tile(base,d,i){const t=base.clone(),c=d.atlas.cols,r=d.atlas.rows;t.repeat.set(1/c,1/r);t.offset.set((i%c)/c,1-(Math.floor(i/c)+1)/r);t.needsUpdate=true;return t}
  /* ---------- the site model ---------- */
  function squircle(a,b,N){const p=[];for(let i=0;i<N;i++){const t=i/N*Math.PI*2,c=Math.cos(t),s=Math.sin(t);p.push([a*Math.sign(c)*Math.sqrt(Math.abs(c)),b*Math.sign(s)*Math.sqrt(Math.abs(s))])}return p}
  function blueprint(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#10151C';x.fillRect(0,0,512,512);
    const g=x.createRadialGradient(256,256,20,256,256,330);g.addColorStop(0,'rgba(100,210,255,.20)');g.addColorStop(1,'rgba(100,210,255,0)');x.fillStyle=g;x.fillRect(0,0,512,512);
    for(let i=0;i<=512;i+=16){x.strokeStyle=i%64?'rgba(160,220,255,.07)':'rgba(160,220,255,.17)';x.lineWidth=1;x.beginPath();x.moveTo(i+.5,0);x.lineTo(i+.5,512);x.moveTo(0,i+.5);x.lineTo(512,i+.5);x.stroke()}
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
  function buildMap(k){if(maps[k])return maps[k];const d=TD[k],g=new THREE.Scene(),A=d.plat.a,B=d.plat.b,s=30/Math.max(A,B),a=A*s,b=B*s,N=128,bd=squircle(a,b,N),m={g,k:s,nodes:[],gu:null,a,b};
    const pos=[0,0,0],uv=[.5,.5],idx=[];bd.forEach(p=>{pos.push(p[0],0,p[1]);uv.push(p[0]/(2*a)+.5,.5-p[1]/(2*b))});for(let i=0;i<N;i++)idx.push(0,1+(i+1)%N,1+i);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    const wall=(y0,y1,inward)=>{const p=[],ix=[];bd.forEach(q=>{p.push(q[0],y0,q[1],q[0],y1,q[1])});for(let i=0;i<N;i++){const a0=i*2,a1=((i+1)%N)*2;if(inward)ix.push(a0,a1,a1+1,a0,a1+1,a0+1);else ix.push(a0,a1+1,a1,a0,a0+1,a1+1)}
      const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(p,3));w.setIndex(ix);return w};
    if(d.aer){const sc=d.sc[d.aer.i],wh=Math.max(a,b)*.4;
      const uni={map:{value:null},D:{value:new THREE.Vector3(sc.p[0]*s,d.aer.h*s,sc.p[1]*s)},rot:{value:d.aer.r*DEG},top:{value:wh}};
      const vs='varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.0);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
      const fs='uniform sampler2D map;uniform vec3 D;uniform float rot;uniform float top;varying vec3 vP;void main(){vec3 d=normalize(vP-D);float u1=(atan(d.x,-d.z)-rot)/6.28318530718+0.5;float u2=fract(u1+0.5)-0.5;float v=0.5+asin(clamp(d.y,-1.0,1.0))/3.14159265359;float u=(fwidth(u1)<=fwidth(u2)+0.000001)?u1:u2;vec4 c=texture2D(map,vec2(u,v));float al=1.0-smoothstep(top*0.35,top,vP.y);gl_FragColor=vec4(c.rgb,al);\n#include <encodings_fragment>\n}';
      const gm=new THREE.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,side:THREE.DoubleSide,extensions:{derivatives:true}});
      const wm=new THREE.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,side:THREE.FrontSide,transparent:true,depthWrite:false,extensions:{derivatives:true}});
      const ground=new THREE.Mesh(geo,gm);ground.visible=false;g.add(ground);const wl=new THREE.Mesh(wall(0,wh,true),wm);wl.visible=false;wl.renderOrder=2;g.add(wl);m.gu=uni;m.gparts=[ground,wl];
      const ph=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x12161C}));ph.position.y=-.02;g.add(ph);
    }else{g.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:blueprint(),side:THREE.DoubleSide})));
      const gl=new THREE.Mesh(wall(0,2.6,true),new THREE.MeshBasicMaterial({color:0x64D2FF,transparent:true,opacity:.1,depthWrite:false}));g.add(gl)}
    g.add(new THREE.Mesh(wall(-1.5,0,false),new THREE.MeshBasicMaterial({color:0x1B1E24})));
    const under=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x0C0D10,side:THREE.DoubleSide}));under.position.y=-1.5;g.add(under);
    const rim=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(bd.map(p=>new THREE.Vector3(p[0],.03,p[1]))),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));g.add(rim);
    /* walking links between the places on the model (through rooms that are not shown as their own sphere) */
    const onMap=i=>d.sc[i].m&&!(d.aer&&d.aer.i===i),lp=[],seen={};
    d.sc.forEach((sc,i)=>{if(!onMap(i))return;const q=[[i,0]],vis={[i]:1};while(q.length){const c=q.shift();d.sc[c[0]].l.forEach(l=>{const j=l[0];if(vis[j]||(d.aer&&d.aer.i===j))return;vis[j]=1;
        if(onMap(j)){const key=Math.min(i,j)+'_'+Math.max(i,j);if(!seen[key]){seen[key]=1;lp.push(sc.p[0]*s,.06,sc.p[1]*s,d.sc[j].p[0]*s,.06,d.sc[j].p[1]*s)}}else if(c[1]<2)q.push([j,c[1]+1])})}});
    if(lp.length){const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));g.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:d.aer?.6:.5})))}
    const sg=new THREE.SphereGeometry(1,40,28),hm=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide}),dg=new THREE.CircleGeometry(1,24),dm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false}),sp=[];
    d.sc.forEach((sc,i)=>{if(!sc.m)return;const isA=d.aer&&d.aer.i===i,r=isA?RS*1.2:RS,x=sc.p[0]*s,z=sc.p[1]*s,y=Math.max(sc.y*s,0)+r*1.5+(isA?0:.5);
      const me=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({color:0x7C8590}));me.scale.setScalar(r);me.position.set(x,y,z);me.rotation.y=-(sc.v[0]+90)*DEG;me.userData.i=i;me.userData.r=r;g.add(me);m.nodes.push(me);
      const h=new THREE.Mesh(sg,hm);h.scale.setScalar(r*1.085);h.position.copy(me.position);g.add(h);
      if(!isA){sp.push(x,.05,z,x,y-r,z);const dt=new THREE.Mesh(dg,dm);dt.rotation.x=-Math.PI/2;dt.scale.setScalar(r*.34);dt.position.set(x,.07,z);dt.renderOrder=3;g.add(dt)}});
    const sgm=new THREE.BufferGeometry();sgm.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));g.add(new THREE.LineSegments(sgm,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.75})));
    atlas(k,base=>{if(!base)return;m.nodes.forEach(n=>{n.material.map=tile(base,d,n.userData.i);n.material.color.set(0xffffff);n.material.needsUpdate=true})});
    /* points that must stay inside the viewer whatever the angle: the rim, the top of the far wall, the spheres */
    const fp=[];for(let i=0;i<N;i+=2){fp.push(bd[i][0],0,bd[i][1]);if(d.aer)fp.push(bd[i][0],Math.max(a,b)*.2,bd[i][1])}m.nodes.forEach(n=>fp.push(n.position.x,n.position.y+n.userData.r+2.2,n.position.z));m.fit=fp;
    maps[k]=m;return m}
  function ground(k){const m=maps[k],d=TD[k];if(!m||!d.aer||m.hi)return;const set=t=>{m.gu.map.value=t;m.gparts.forEach(p=>p.visible=true)};
    loadTex(d.lo.src,t=>{if(!t)return;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;m.lo=t;if(!m.hi)set(t)});
    if(net())loadTex(pv(k,d.aer.i),t=>{if(t&&id===k){m.hi=true;set(t)}},true,k,true)}
  function nodeFor(mp,i){let n=mp.nodes.find(x=>x.userData.i===i);if(n)return n;const p=D.sc[i].p;let best=null,bd=1e9;mp.nodes.forEach(x=>{if(D.aer&&D.aer.i===x.userData.i)return;const q=D.sc[x.userData.i].p,dd=(q[0]-p[0])*(q[0]-p[0])+(q[1]-p[1])*(q[1]-p[1]);if(dd<bd){bd=dd;best=x}});return best}
  /* camera distance at which the whole model sits inside the safe area of the viewer, from the current angle */
  function fitD(){const mp=maps[id],B=mp&&mp.fit;if(!B)return FIT/Math.tan(16*DEG);const ch=Math.cos(M.el),sh=Math.sin(M.el),ca=Math.cos(M.az),sa=Math.sin(M.az),tv=Math.tan(16*DEG),mx=Math.max(.6,1-30/Math.max(W,1))*tv*cam.aspect,mt=(o.ui?Math.max(.42,1-128/Math.max(H,1)):.9)*tv,mb=(o.ui?Math.max(.45,1-112/Math.max(H,1)):.9)*tv;let d=10;
    for(let i=0;i<B.length;i+=3){const x=B[i],y=B[i+1]-2,z=B[i+2],rt=x*ca-z*sa,tw=x*sa+z*ca,dp=tw*ch+y*sh,u=y*ch-tw*sh;d=Math.max(d,Math.abs(rt)/mx+dp,(u>0?u/mt:-u/mb)+dp)}return d}
  function orbit(out){const d=fitD()*M.zoom;return out.set(Math.sin(M.az)*Math.cos(M.el)*d,Math.sin(M.el)*d+2,Math.cos(M.az)*Math.cos(M.el)*d)}
  /* ---------- the panorama ---------- */
  function pano(){if(PS)return PS;PS=new THREE.Scene();const g=new THREE.SphereGeometry(100,72,44);g.scale(-1,1,1);pmesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x20242B}));PS.add(pmesh);return PS}
  const dirOf=(ath,atv,out)=>{const a=ath*DEG,e=-atv*DEG,c=Math.cos(e);return out.set(-Math.cos(a)*c,Math.sin(e),-Math.sin(a)*c)};
  function setMap(t,st){if(!t||st<stage)return;stage=st;pmesh.userData.k=id;pmesh.material.map=t;pmesh.material.color.set(0xffffff);pmesh.material.needsUpdate=true;if(st>=(o.reveal||0)&&cv)cv.classList.add('show');if(ui)ui.dataset.q=st>=3?'hi':'lo'}
  function showScene(i,yaw,pitch){pano();si=i;const s=D.sc[i],tk=++token,k=id,d=D;stage=0;P.yaw=yaw==null?s.v[0]:yaw;P.pitch=pitch==null?Math.max(-30,Math.min(30,s.v[1])):pitch;
    const full=TEX[pv(k,i)];if(full&&full.t){setMap(full.t,3)}else{
      atlas(k,base=>{if(tk===token&&base)setMap(tile(base,d,i),1)});
      if(d.lo.i===i)loadTex(d.lo.src,t=>{if(tk===token)setMap(t,2)});
      if(net())loadTex(pv(k,i),t=>{if(tk!==token)return;if(t)setMap(t,3);else if(ui)ui.dataset.q='off'},true,k,!!(d.aer&&d.aer.i===i));else if(ui)ui.dataset.q='off'}
    drawUI();if(o.onChange)o.onChange(mode,si)}
  /* ---------- overlay: pins on the model, hotspots and scene chips in the panorama ---------- */
  function buildUI(){if(!o.ui){ui=null;return}ui=document.createElement('div');ui.className='k3ui';host.appendChild(ui)}
  function drawUI(){if(!ui)return;const d=D,v=VENUES[id],pr=v.promises;ui.dataset.mode=mode;
    if(mode==='map'){const mp=maps[id],lab=[];d.prom.forEach((sc,pi)=>{const n=nodeFor(mp,sc);if(n)lab.push({n,sc,html:'<button class="pin '+(pr[pi][1]?'':'no')+'" data-act="k3go:'+sc+'"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+ICONS[pr[pi][1]?'check':'x']+'</svg></i>'+esc(v.pins[pi])+'</button>'})});
      let extra=0;mp.nodes.forEach(n=>{const i=n.userData.i;if(lab.some(l=>l.n===n))return;if(d.key.indexOf(i)<0||extra>=3)return;extra++;lab.push({n,sc:i,html:'<button class="pin plain" data-act="k3go:'+i+'">'+esc(d.sc[i].s)+'</button>'})});
      ui.innerHTML='<span class="glass k3src">'+ic('cube','s14')+'Built from the Panoee tour · '+d.n+' panoramas'+(d.gps?' · GPS':'')+'</span><div class="pinbox">'+lab.map(l=>l.html).join('')+'</div><span class="glass k3hint">'+ic('drag','s16')+'Drag to turn · tap a place to step inside</span>';
      const box=ui.querySelector('.pinbox');pins=lab.map((l,n)=>({n:l.n,el:box.children[n],w:box.children[n].offsetWidth,y:null,ky:null}));hots=[]}
    else{const s=d.sc[si],pi=d.prom.indexOf(si),p=pi>=0?pr[pi]:null,seen={};const hs=s.l.filter(l=>{if(seen[l[0]])return false;seen[l[0]]=1;return true});
      ui.innerHTML='<div class="k3top"><button class="glass btnish" data-act="k3map">'+ic('back','s16')+'3D model</button><span class="glass k3n">'+(d.sc.slice(0,si).filter(x=>!x.x).length+1)+' / '+d.n+'</span></div>'
        +'<div class="pinbox">'+hs.map(l=>'<button class="hsp" data-act="k3go:'+l[0]+'">'+ic('up','s14')+esc(d.sc[l[0]].s)+'</button>').join('')+'</div>'
        +'<div class="k3bot"><div class="k3cap"><b>'+esc(s.t)+'</b>'+(p?'<span class="k3st '+(p[1]?'':'no')+'">'+ic(p[1]?'check':'alert','s14')+(p[1]?esc(p[0])+' · '+esc(p[2]):esc(v.pins[pi])+': '+esc(p[2].charAt(0).toLowerCase()+p[2].slice(1)))+'</span>':'<span class="k3st q">Panorama from the venue’s Panoee tour</span>')+'</div>'
        +'<div class="k3chips">'+d.key.map(i=>'<button class="k3chip '+(i===si?'on':'')+'" data-act="k3go:'+i+'">'+sth(id,i)+'<span>'+esc(d.sc[i].s)+'</span></button>').join('')+'</div></div>';
      const box=ui.querySelector('.pinbox');hots=hs.map((l,n)=>({ath:l[1],atv:l[2],el:box.children[n],w:box.children[n].offsetWidth,vis:null}));pins=[];
      const on=ui.querySelector('.k3chip.on');if(on&&on.scrollIntoView)try{const c=ui.querySelector('.k3chips');c.scrollLeft=on.offsetLeft-c.clientWidth/2+on.offsetWidth/2}catch(e){}}
    if(stage>=3)ui.dataset.q='hi'}
  /* ---------- frame ---------- */
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  function frame(now){if(!host)return;raf=requestAnimationFrame(frame);if(!document.body.contains(host)){unmount();return}
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;if(w!==W||h!==H){W=w;H=h;R.setSize(w,h,false);cam.aspect=w/h}
    if(mode==='map'){const mp=maps[id];cam.fov=32;cam.near=1;cam.far=1200;cam.updateProjectionMatrix();if(M.auto&&!G.on&&!fly)M.az=M.az0+Math.sin((now-M.t0)*.00042)*.34;orbit(cam.position);v3.set(0,2,0);
      if(fly){const k=ease(Math.min(1,(now-fly.t0)/fly.dur)),n=fly.node.position;v2.set(cam.position.x-n.x,cam.position.z-n.z).normalize();
        cam.position.lerp(new THREE.Vector3(n.x+v2.x*RS*2.4,n.y+RS*.5,n.z+v2.y*RS*2.4),k);v3.lerp(n,k);
        if(k>=1){const i=fly.i;fly=null;mode='pano';cam.lookAt(v3);flash=now;if(cv){cv.classList.remove('k3pop');void cv.offsetWidth;cv.classList.add('k3pop')}showScene(i);return}}
      cam.lookAt(v3);R.render(mp.g,cam);
      if(pins.length&&fly){if(!fly.hid){fly.hid=1;pins.forEach(p=>{p.el.style.opacity='0'})}}
      else if(pins.length){const q=[];for(let i=0;i<pins.length;i++){const p=pins[i],n=p.n;v3.set(n.position.x,n.position.y+n.userData.r*1.25,n.position.z).project(cam);
          /* a place beside or behind the camera projects to huge numbers: hide its pin instead of laying it out */
          if(!(v3.z<1&&Math.abs(v3.x)<2.5&&Math.abs(v3.y)<2.5)){p.el.style.opacity='0';p.y=null;continue}q.push({p,x:(v3.x*.5+.5)*w,y:(-v3.y*.5+.5)*h-17,z:v3.z})}
        /* lift a pin above the one it overlaps. The 29 vs 30 gap and the counter make sure rounding can never keep this loop going */
        q.forEach(c=>{if(c.p.ky==null||Math.abs(c.y-c.p.ky)>16)c.p.ky=c.y});q.sort((a,b)=>b.p.ky-a.p.ky);for(let a=1,n=0;a<q.length;a++)for(let b=0;b<a;b++){const A=q[a],B=q[b];if(Math.abs(A.y-B.y)<29&&Math.abs(A.x-B.x)<(A.p.w+B.p.w)/2+6){if(++n>200)break;A.y=B.y-30;b=-1}}
        for(let i=0;i<q.length;i++){const c=q[i],p=c.p;if(p.y==null||Math.abs(p.y-c.y)>70)p.y=c.y;else p.y+=(c.y-p.y)*.22;const x=Math.max(4,Math.min(w-p.w-4,c.x-p.w/2));p.el.style.transform='translate('+x.toFixed(1)+'px,'+p.y.toFixed(1)+'px)';p.el.style.opacity=''}}}
    else{pano();if(P.auto&&!G.on)P.yaw+=P.speed;cam.fov=P.fov;cam.near=.1;cam.far=300;cam.updateProjectionMatrix();cam.position.set(0,0,0);cam.lookAt(dirOf(P.yaw,P.pitch,v3));R.render(PS,cam);
      for(let i=0;i<hots.length;i++){const p=hots[i];dirOf(p.ath,Math.max(-8,Math.min(38,p.atv)),v3).multiplyScalar(50).project(cam);const vis=v3.z<1&&Math.abs(v3.x)<1.05&&Math.abs(v3.y)<.92;
        if(vis){const x=Math.max(4,Math.min(w-p.w-4,(v3.x*.5+.5)*w-p.w/2)),y=Math.max(54,Math.min(h-150,(-v3.y*.5+.5)*h-18));p.el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'}
        if(vis!==p.vis){p.vis=vis;p.el.style.visibility=vis?'visible':'hidden'}}}}
  /* ---------- touch ---------- */
  function down(e){if(e.target.closest('button,a'))return;G.pts.set(e.pointerId,[e.clientX,e.clientY]);if(G.pts.size===2){const a=[...G.pts.values()];G.pd=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);return}
    G.on=true;G.x=G.sx=e.clientX;G.y=G.sy=e.clientY;G.t0=performance.now();G.moved=0;if(mode==='map')M.auto=false;else P.auto=false;const hh=host&&host.querySelector('.hhint,.k3hint');if(hh)hh.classList.add('gone')}
  addEventListener('pointermove',e=>{if(!host)return;if(G.pts.has(e.pointerId))G.pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(G.pts.size===2){const a=[...G.pts.values()],dd=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(G.pd){const f=G.pd/dd;if(mode==='map')M.zoom=Math.max(.5,Math.min(1.5,M.zoom*f));else P.fov=Math.max(38,Math.min(96,P.fov*f))}G.pd=dd;G.moved=99;return}
    if(!G.on)return;const z=typeof ZOOM==='number'?ZOOM:1,dx=(e.clientX-G.x)/z,dy=(e.clientY-G.y)/z;G.x=e.clientX;G.y=e.clientY;G.moved+=Math.abs(dx)+Math.abs(dy);
    if(mode==='map'){M.az-=dx*.008;if(!o.lockEl)M.el=Math.max(.24,Math.min(1.3,M.el+dy*.006))}else{const k=P.fov/Math.max(260,H)*.95;P.yaw-=dx*k;if(!o.lockPitch)P.pitch=Math.max(-70,Math.min(70,P.pitch-dy*k))}});
  const up=e=>{if(!host)return;G.pts.delete(e.pointerId);if(G.pts.size<2)G.pd=0;if(!G.on)return;G.on=false;
    if(G.moved<7&&performance.now()-G.t0<450&&mode==='map'&&o.ui&&!fly&&e.type==='pointerup'){const r=cv.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(v2,cam);const hit=ray.intersectObjects(maps[id].nodes,false)[0];if(hit)go(hit.object.userData.i)}};
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
  function wheel(e){if(!o.ui)return;e.preventDefault();const f=e.deltaY>0?1.08:.93;if(mode==='map')M.zoom=Math.max(.5,Math.min(1.5,M.zoom*f));else P.fov=Math.max(38,Math.min(96,P.fov*f))}
  /* ---------- public ---------- */
  function unmount(){cancelAnimationFrame(raf);if(host){host.removeEventListener('pointerdown',down);host.removeEventListener('wheel',wheel)}if(cv&&cv.parentNode)cv.parentNode.removeChild(cv);if(ui&&ui.parentNode)ui.parentNode.removeChild(ui);host=null;ui=null;pins=[];hots=[];fly=null;G.on=false;G.pts.clear()}
  function mount(el,k,opt){if(!el||!init()||!TD[k])return false;styles();opt=opt||{};const same=opt.keep&&id===k&&mode==='pano'&&opt.mode==='pano'&&PS&&(opt.scene==null?TD[k].hero:opt.scene)===si,py=P.yaw,pp=P.pitch;unmount();o=opt;host=el;if(id!==k)prune(k);id=k;D=TD[k];W=H=0;cv.classList.remove('show','k3pop');el.insertBefore(cv,el.firstChild);buildUI();
    el.addEventListener('pointerdown',down);el.addEventListener('wheel',wheel,{passive:false});
    M.auto=o.auto!==false;M.zoom=1;if(M.of!==k){M.of=k;M.el=.86;M.az=D.plat.a>D.plat.b*1.15?1.25:.4}M.az0=M.az;M.t0=performance.now();P.auto=!!o.auto&&o.mode==='pano';P.speed=o.speed||.05;P.fov=o.fov||78;
    if(o.mode==='pano'){mode='pano';showScene(o.scene==null?D.hero:o.scene,same?py:o.yaw,same?pp:o.pitch)}else{mode='map';buildMap(k);ground(k);cv.classList.add('show');drawUI();if(o.onChange)o.onChange(mode,si)}
    cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);return true}
  function go(i){if(!host||!D||!D.sc[i])return;if(mode==='map'){if(fly)return;const n=nodeFor(maps[id],i);if(!n){mode='pano';return showScene(i)}fly={t0:performance.now(),dur:620,node:n,i}}
    else{const l=D.sc[si].l.find(x=>x[0]===i);let yaw=null;if(l&&D.gps){yaw=l[1]+D.sc[si].r-D.sc[i].r}if(cv){cv.classList.remove('k3pop');void cv.offsetWidth;cv.classList.add('k3pop')}showScene(i,yaw,yaw==null?null:0)}}
  function toMap(){if(!host||mode==='map')return;mode='map';buildMap(id);ground(id);cv.classList.add('show');if(cv){cv.classList.remove('k3pop');void cv.offsetWidth;cv.classList.add('k3pop')}M.auto=false;drawUI();if(o.onChange)o.onChange(mode,si)}
  function warm(k){if(!init()||!TD[k]||!net()||id!==k)return;const d=TD[k];if(d.aer)loadTex(pv(k,d.aer.i),()=>{},true,k,true)}
  return {ok:init,live:net,mount,unmount,go,toMap,warm,sth,state:()=>({mode,scene:si,id}),reset(){M.of=null;M.auto=true}};
})();
