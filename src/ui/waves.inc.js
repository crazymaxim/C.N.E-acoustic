// The comparison owns its models. Never replace the active design or its reference curve.
(() => {
  const tau = 2 * Math.PI;
  const colors = ['#56dfff', '#ffbd53', '#ff7867'];
  const xAt = f => Math.log(f / 10) / Math.log(20);
  const arg = z => Math.atan2(z[1], z[0]);

  function models(driver) {
    const q = {...base, vent:false, volts:2.83, dist:1, rs:0, hp:0, lp:0};
    for (const k of ['fs','qes','qms','vas','re','le','sd','xmax','pe','diam','cut',
        'depth','driverDepth','flange','disp','tsData','speed']) q[k] = driver[k];
    // Two identical outer boxes, with the duct volume deducted by simulate().
    const pd = Math.round(q.diam * .28), t = q.t;
    const h = q.diam + 40, w = h + pd + 30;
    const d = Math.ceil(Math.max(q.depth + 55, pd * 2 + 40,
      (q.vas + q.disp) * 1e6 / (h * w) + 2*t));
    Object.assign(q, {w:w+2*t,h:h+2*t,d,x:t+h/2,y:t+h/2,pd,px:t+w-pd/2-15,py:t+h/2});
    const length = (q.speed/(tau*q.fs))**2 * Math.PI*pd*pd/4 /
      (w*h*(d-2*t)/1e6-q.disp) - q.end*pd;
    const vent = {...q,vent:true,pl:Math.round(Math.max(t+1,Math.min(d-t-pd*.8,length)))};
    const bp = bp22Default(q,4);
    const runs = [simulate(q),simulate(vent),bp22Solve(bp)];
    if (runs.some(r => !(r.net>0) || r.rows.some(a=>!Number.isFinite(a.spl+a.exc+a.air))))
      throw new Error('Invalid response');
    return runs;
  }

  // Oblique cutaway. Draw the fixed timber once and cache it for the animation.
  function cabinet(i) {
    const layer = document.createElement('canvas');
    layer.width=800; layer.height=360;
    const c=layer.getContext('2d');
    c.scale(2,2);
    function panel(points,light,dark) {
      c.save();
      c.beginPath();
      for (const [x,y] of points) c.lineTo(x,y);
      c.closePath();
      const g=c.createLinearGradient(20,20,235,154);
      g.addColorStop(0,light);g.addColorStop(1,dark);
      c.fillStyle=g;c.fill();
      c.strokeStyle='#ffdfaa80';c.stroke();c.clip();
      c.strokeStyle='#31180d35';c.lineWidth=.7;
      for(let j=0;j<120;j++) {
        const y=j*1.65;
        c.beginPath();c.moveTo(0,y);
        c.bezierCurveTo(90,y+Math.sin(j)*6,125,y-5,300,y+Math.cos(j/9)*8);
        c.stroke();
      }
      c.restore();
    }
    panel([[22,31],[212,31],[212,160],[22,160]],'#a77549','#332014');
    panel([[28,37],[92,20],[92,138],[28,154]],'#764425','#462813');
    panel([[28,154],[93,135],[269,135],[210,154]],'#895739','#cd986a');
    panel([[22,31],[88,12],[277,12],[212,31]],'#ffe0ae','#ad7846');
    panel([[212,31],[277,12],[277,141],[212,160]],'#ffdfad','#9d6637');
    c.strokeStyle='#f4c487';c.lineWidth=6;c.strokeRect(25,34,184,123);
    if(i===2) panel([[117,34],[177,17],[177,136],[117,155]],'#d7995c','#86502d');
    if(i) {
      const start=i===2?155:90;
      c.fillStyle='#151922';c.fillRect(start,118,245-start,19);
      c.fillStyle='#cc9461';c.fillRect(start,116,245-start,3);
      c.fillRect(start,137,245-start,3);
      c.fillStyle='#070a10';c.beginPath();c.ellipse(245,128,18,12,-.25,0,tau);c.fill();
    }
    const x=i===2?147:245,y=i===1?69:86;
    c.fillStyle='#222328';c.fillRect(x-64,y-20,28,40);
    c.fillStyle='#585252';c.fillRect(x-61,y-20,5,40);
    c.fillStyle='#1f2328';c.beginPath();c.moveTo(x-40,y-18);c.lineTo(x,y-42);
    c.lineTo(x,y+42);c.lineTo(x-40,y+18);c.fill();
    return layer;
  }

  function motion(c,layer,i,row,time,color) {
    c.clearRect(0,0,400,180);
    c.drawImage(layer,0,0,400,180);
    const x=i===2?147:245,y=i===1?69:86;
    const phase=time+(i===2?arg(row.state22.v)-Math.PI/2:row.xArg29);
    const dx=Math.min(9,4*Math.sqrt(row.exc))*Math.cos(phase);
    function oval(cx,w,h,paint) {
      c.beginPath();c.ellipse(cx,y,w,h,.08,0,tau);c.fillStyle=paint;c.fill();
    }
    oval(x,28,46,'#090b10');oval(x+2,25,43,'#494951');oval(x+3,23,41,'#15171b');
    const cone=c.createLinearGradient(x-16,y-36,x+18,y+34);
    ['#555d67','#15181d','#373941','#090b0f'].forEach((s,j)=>cone.addColorStop(j/3,s));
    oval(x+3+dx*.45,21,37,cone);oval(x+4+dx,10,18,'#090b10');
    c.save();c.globalCompositeOperation='lighter';c.shadowColor=color;c.shadowBlur=9;
    function fronts(cx,cy,dir,span,angle,strength) {
      for(let j=0;j<5;j++) {
        const t=((angle/tau+j)/5%1+1)%1;
        c.globalAlpha=strength*(1-t)**1.3;
        c.strokeStyle=color;c.lineWidth=2;
        c.beginPath();c.ellipse(cx+dir*span*t,cy,13+t*24,16+t*52,0,
          dir>0?-1.32:Math.PI-1.32,dir>0?1.32:Math.PI+1.32);c.stroke();
      }
    }
    c.save();c.beginPath();c.rect(29,38,i===2?87:176,114);c.clip();
    fronts(x-62,y,-1,i===2?65:155,phase+Math.PI,Math.min(.85,Math.sqrt(row.exc)*.48));
    c.restore();
    if(i===2) {
      c.save();c.beginPath();c.rect(173,32,38,83);c.clip();
      fronts(x+15,y,1,48,phase,.55);c.restore();
    } else fronts(x+16,y,1,104,phase,Math.min(.95,Math.sqrt(row.exc)*.65));
    if(i) {
      const flow=time+(i===2?arg(row.state22.Uf):row.uArg29[0]);
      const level=Math.min(1,Math.sqrt(row.air/10));
      const start=i===2?156:91;
      c.fillStyle=color;
      for(let j=0;j<62;j++) {
        const px=start+(j*37)%(265-start)+Math.sin(flow)*level*15;
        c.globalAlpha=level*(.35+.5*Math.abs(Math.cos(flow)));
        c.fillRect(px,121+(j*7)%14,3+level*6,1.5);
      }
      fronts(255,128,1,99,flow,level);
    }
    c.restore();
  }

  function graph(c,rows,row,color,top) {
    const X=f=>40+330*xAt(f), Y=s=>14+(top-s)*2.35;
    c.clearRect(0,0,400,180);
    const compact=c.canvas.clientWidth<290;
    c.font=compact?'21px system-ui':'14px system-ui';c.fillStyle='#adbecf';c.strokeStyle='#293442';
    c.beginPath();c.textAlign='right';
    for(let n=0;n<=5;n++) {
      const s=top-10*n,y=Y(s);
      if(!compact || n%2===0) c.fillText(s,38,y+6);
      c.moveTo(40,y);c.lineTo(370,y);
    }
    c.textAlign='center';
    for(const f of (compact?[10,20,50,100,200]:[10,20,40,80,120,200])) {
      const x=X(f);c.fillText(f,x,160);c.moveTo(x,14);c.lineTo(x,132);
    }
    c.stroke();c.save();c.beginPath();c.rect(40,14,330,118);c.clip();
    c.beginPath();
    for(const r of rows) {c.lineTo(X(r.f),Y(r.spl)); if(r.f>=200)break}
    c.strokeStyle=color;c.lineWidth=2.6;c.shadowBlur=8;c.shadowColor=color;c.stroke();
    c.shadowBlur=0;c.lineTo(375,135);c.lineTo(40,135);
    const fade=c.createLinearGradient(0,14,0,132);
    fade.addColorStop(0,color+'55');fade.addColorStop(1,color+'00');c.fillStyle=fade;c.fill();
    const x=X(row.f),y=Y(row.spl);
    c.beginPath();c.moveTo(x,14);c.lineTo(x,132);c.lineWidth=1;c.stroke();c.restore();
    c.beginPath();c.arc(x,Math.min(132,y),5,0,tau);c.fillStyle='white';c.fill();
    c.strokeStyle=color;c.lineWidth=2;c.stroke();c.lineWidth=1;
  }

  function openWaves() {
    const tr=(uk,en,ru)=>({uk,en,ru}[document.documentElement.lang]||uk);
    let runs;
    try { runs=models(p) } catch(err) {
      console.warn(err);
      return notify(tr('Перевірте параметри й розміри динаміка','Check driver parameters and dimensions','Проверьте параметры и размеры динамика'));
    }
    const titles=[tr('Закритий корпус','Sealed','Закрытый ящик'),tr('Фазоінвертор','Bass reflex','Фазоинвертор'),
      tr('Бандпас 4-го порядку','4th-order bandpass','Бандпасс 4-го порядка')];
    const d=document.createElement('dialog');
    d.id='waveView';d.setAttribute('translate','no');
    d.style.cssText='padding:0;border:0;border-radius:16px;width:min(920px,97vw);max-width:97vw;max-height:95dvh;background:#0b1018;color:white;overflow:auto;margin:auto';
    document.body.append(d);
    const root=document.createElement('div');
    d.append(root);
    const ui=root.attachShadow({mode:'open'});
    const title=tr('Хвилі й АЧХ','Waves & response','Волны и АЧХ');
    d.setAttribute('aria-label',title);
    ui.innerHTML=`<style>
      :host{display:block;font:14px/1.35 system-ui;color:#eef5ff;text-align:left}
      header,section,footer{padding:12px 22px}
      header{background:#111b29;position:sticky;top:0;z-index:1}
      div{display:flex;align-items:center;gap:12px}
      b{font-size:19px} span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      small,footer,span{color:#b2c2d5;font-size:13px}
      button{border:1px solid #455367;border-radius:8px;color:white;background:#202e40;cursor:pointer;min-height:36px;padding:0 12px}
      button:hover{background:#354960}
      input{flex:1;min-width:50px;accent-color:#ff8848;cursor:pointer}
      output,strong{font-variant-numeric:tabular-nums;font-weight:700}
      output{width:76px;text-align:right;font-size:16px}
      section{border-bottom:1px solid #283344;background:radial-gradient(ellipse at 18% 55%,var(--tint),transparent 48%)}
      h3{font-size:17px;margin:0;color:var(--color);flex:1}
      canvas{width:49%;height:auto;min-width:0}
      canvas+canvas{cursor:crosshair;touch-action:pan-y}
      small{display:block} footer{line-height:1.5}
      @media(max-width:620px){header,section,footer{padding:10px}div{gap:6px}b,h3{font-size:15px}
        small,footer{font-size:12px}button{padding:0 9px}canvas{width:48.8%}header span{font-size:11px}}
      </style><header><div><b>${title}</b><span></span><button id="close" aria-label="${tr('Закрити','Close','Закрыть')}">✕</button></div>
      <div><button id="play"></button><button id="scan">${tr('Свіп','Sweep','Свип')}</button>
      <input aria-label="${tr('Частота','Frequency','Частота')}" type="range" min="10" max="200" step="1"><output></output></div></header>
      ${runs.map((r,i)=>`<section style="--color:${colors[i]};--tint:${colors[i]}16">
      <div><h3>0${i+1}　${titles[i]}</h3><strong></strong></div>
      <div><canvas width="800" height="360"></canvas><canvas width="800" height="360" aria-label="SPL · dB / Hz"></canvas></div>
      <small></small></section>`).join('')}
      <footer>2.83 V RMS · 1 m · SPL (dB) / Hz · ${tr(
        'Один динамік у трьох прикладах корпусів. ЗЯ та ФІ мають однакові зовнішні розміри. Бандпас розраховано окремо. Хвилі схематичні, рух уповільнено, амплітуди перебільшено.',
        'One driver in three example designs. Sealed and vented boxes share external dimensions. The bandpass is sized separately. Waves are illustrative. Motion is slowed and exaggerated.',
        'Один динамик в трёх примерах. ЗЯ и ФИ одинакового внешнего размера. Бандпасс рассчитан отдельно. Волны условные, движение замедлено, амплитуды увеличены.')}</footer>`;
    const el=s=>ui.querySelector(s), slider=el('input'), play=el('#play'), scan=el('#scan');
    el('span').textContent=p.name;
    const contexts=Array.from(ui.querySelectorAll('canvas'),a=>{
      const c=a.getContext('2d');c.scale(2,2);return c;
    });
    const layers=runs.map((_,i)=>cabinet(i));
    const top=Math.ceil(Math.max(...runs.map(r=>Math.max(...r.rows.filter(a=>a.f<=202).map(a=>a.spl))))/5)*5;
    let time=0, last=0, frame=0, rows=[], sweep=0, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    function draw() {
      rows.forEach((a,i)=>motion(contexts[2*i],layers[i],i,a,time,colors[i]));
    }
    function select(f) {
      slider.value=Math.round(f);
      el('output').textContent=slider.value+' Hz';
      rows=runs.map((r,i)=>{
        const row=r.rows.reduce((a,b)=>Math.abs(b.f-slider.value)<Math.abs(a.f-slider.value)?b:a);
        const section=ui.querySelectorAll('section')[i];
        section.querySelector('strong').textContent=row.spl.toFixed(1)+' dB';
        const volume=r.bp22?[r.bp22.rear.V,r.bp22.front.V]:[r.net];
        section.querySelector('small').textContent=volume.map(v=>v.toFixed(1)).join(' + ')+' L  ·  '+
          (i?'Fb ':'Fc ')+(r.fb||r.fc).toFixed(1)+' Hz  ·  X '+row.exc.toFixed(2)+' mm'+
          (i?'  ·  '+row.air.toFixed(1)+' m/s':'');
        graph(contexts[2*i+1],r.rows,row,colors[i],top);
        return row;
      });
      draw();
    }
    function tick(now) {
      if(!d.open||!playing)return;
      const dt=last?Math.min(.08,(now-last)/1000):0;
      last=now;
      time=(time+dt*tau*slider.value/50)% (5*tau);
      if(sweep) {
        sweep*=20**(dt/14);
        if(sweep>=200){sweep=0;select(200);controls()}
        else if(Math.round(sweep)!==+slider.value)select(sweep);
      }
      draw();frame=requestAnimationFrame(tick);
    }
    function controls() {
      play.textContent=playing?tr('Ⅱ Пауза','Ⅱ Pause','Ⅱ Пауза'):tr('▶ Пуск','▶ Play','▶ Пуск');
      scan.setAttribute('aria-pressed',String(!!sweep));
      scan.style.background=sweep?'#136576':'';
    }
    function start(on) {
      playing=on;last=0;cancelAnimationFrame(frame);controls();
      if(on)frame=requestAnimationFrame(tick);
    }
    play.onclick=()=>start(!playing);
    scan.onclick=()=>{sweep=sweep?0:10;if(sweep)select(10);start(true)};
    slider.oninput=()=>{sweep=0;controls();select(+slider.value)};
    for(const a of ui.querySelectorAll('canvas+canvas')) {
      a.onclick=e=>{
        const x=(e.clientX-a.getBoundingClientRect().left)/a.clientWidth*400;
        sweep=0;controls();select(10*20**Math.max(0,Math.min(1,(x-40)/330)));
      };
    }
    el('#close').onclick=()=>d.close();
    const resize=new ResizeObserver(()=>select(+slider.value));
    resize.observe(contexts[1].canvas);
    d.onclose=()=>{resize.disconnect();cancelAnimationFrame(frame);d.remove()};
    d.addEventListener('keydown',e=>e.stopPropagation());
    d.showModal();select(freq||40);start(playing);
  }

  window.addEventListener('DOMContentLoaded',()=>{
    const button=document.createElement('button');
    button.id='wavesCNE';button.className='outline';button.textContent='Волны и АЧХ';
    button.setAttribute('aria-haspopup','dialog');
    button.onclick=openWaves;
    $('compare').before(button);
  });
})();
