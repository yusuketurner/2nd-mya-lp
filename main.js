/* ==========================================================================
   M・Y・A RECRUIT  /  main.js   （依存ライブラリなし・defer読み込み前提）
   ========================================================================== */
(function(){
  'use strict';
  const $  = (s,c)=>(c||document).querySelector(s);
  const $$ = (s,c)=>Array.from((c||document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- boot ---------- */
  document.body.classList.add('boot');
  window.addEventListener('load',()=>requestAnimationFrame(()=>document.body.classList.add('ready')));
  setTimeout(()=>document.body.classList.add('ready'),1200);

  /* ---------- header / rail / mobile bar ---------- */
  const hdr=$('#hdr'), railFill=$('#railFill'), bar=$('#bar'), hero=$('#hero');
  let ticking=false;
  function onScroll(){
    const y=window.scrollY;
    hdr.classList.toggle('is-stuck', y>12);
    const h=document.documentElement.scrollHeight-window.innerHeight;
    if(railFill) railFill.style.setProperty('--p', h>0 ? (y/h).toFixed(4) : 0);
    bar.classList.toggle('is-in', y > hero.offsetHeight*0.7);
    ticking=false;
  }
  addEventListener('scroll',()=>{ if(!ticking){ticking=true;requestAnimationFrame(onScroll);} },{passive:true});
  onScroll();

  /* ---------- hero slider ---------- */
  (function(){
    const h=$('#hero'); if(!h) return;
    const slides=$$('.hero__slide',h), dots=$$('.hero__dot',h),
          cap=$('#heroCap'), pauseBtn=$('#heroPause');
    if(slides.length<2) return;
    let cur=0, paused=reduce, timer=null;
    function go(i){
      cur=(i+slides.length)%slides.length;
      slides.forEach((el,n)=>el.classList.toggle('is-on',n===cur));
      dots.forEach((d,n)=>d.setAttribute('aria-selected',String(n===cur)));
      cap.textContent='PHOTO 0'+(cur+1)+' ／ '+slides[cur].dataset.cap;
    }
    function loop(){ clearTimeout(timer); timer=setTimeout(()=>{ if(!paused) go(cur+1); loop(); },5600); }
    dots.forEach((d,n)=>d.addEventListener('click',()=>{ go(n); loop(); }));
    pauseBtn.addEventListener('click',()=>{
      paused=!paused;
      document.body.classList.toggle('is-paused',paused);
      pauseBtn.setAttribute('aria-label',paused?'自動切り替えを再生':'自動切り替えを一時停止');
      if(!paused) loop();
    });
    if(reduce){ document.body.classList.add('is-paused'); pauseBtn.setAttribute('aria-label','自動切り替えを再生'); }
    else loop();
    let x0=null;
    h.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
    h.addEventListener('touchend',e=>{
      if(x0===null) return;
      const dx=e.changedTouches[0].clientX-x0;
      if(Math.abs(dx)>48){ go(cur+(dx<0?1:-1)); loop(); }
      x0=null;
    },{passive:true});
  })();

  /* ---------- mobile menu ---------- */
  const burger=$('#burger'), menu=$('#menu');
  function setMenu(open){
    document.body.classList.toggle('is-open',open);
    burger.setAttribute('aria-expanded',String(open));
    burger.setAttribute('aria-label',open?'メニューを閉じる':'メニューを開く');
    document.documentElement.style.overflow=open?'hidden':'';
    $$('#menu .menu__list a').forEach((a,i)=>a.style.transitionDelay=open?(0.14+i*0.035)+'s':'0s');
  }
  burger.addEventListener('click',()=>setMenu(!document.body.classList.contains('is-open')));
  menu.addEventListener('click',e=>{ if(e.target.closest('a')) setMenu(false); });
  addEventListener('keydown',e=>{ if(e.key==='Escape') setMenu(false); });

  /* ---------- scroll reveal ---------- */
  const io=new IntersectionObserver(es=>{
    es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('is-in'); io.unobserve(e.target); } });
  },{rootMargin:'0px 0px -12% 0px',threshold:.08});
  $$('.rv,.rv-line').forEach(el=>reduce?el.classList.add('is-in'):io.observe(el));

  /* ---------- number count-up ---------- */
  const fmt=n=>n.toLocaleString('ja-JP');
  const cio=new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(!e.isIntersecting) return;
      const el=e.target, to=parseFloat(el.dataset.count);
      cio.unobserve(el);
      if(reduce){ el.textContent=fmt(to); return; }
      const dur=1100, t0=performance.now();
      (function step(t){
        const p=Math.min((t-t0)/dur,1), e2=1-Math.pow(1-p,3);
        el.textContent=fmt(Math.round(to*e2));
        if(p<1) requestAnimationFrame(step);
      })(t0);
    });
  },{threshold:.4});
  $$('[data-count]').forEach(el=>cio.observe(el));

  /* ---------- generic tab groups ---------- */
  function initTabs(id){
    const list=$(id); if(!list) return;
    const scope=list.closest('section');
    const tabs=$$('[data-tab]',list);
    tabs.forEach(t=>t.addEventListener('click',()=>select(t.dataset.tab)));
    function select(key){
      tabs.forEach(t=>t.setAttribute('aria-selected',String(t.dataset.tab===key)));
      $$('.panel',scope).forEach(p=>p.classList.toggle('is-on',p.dataset.panel===key));
      if(id==='#roadTabs') markFork(key);
    }
    list.select=select;
    return select;
  }
  const selectRoad=initTabs('#roadTabs');
  initTabs('#flowTabs');
  initTabs('#reqTabs');

  /* ---------- fork diagram ---------- */
  const fork=$('#fork');
  function markFork(key){
    $$('g[data-road]',fork).forEach(g=>{
      const on = g.dataset.road===key;
      g.classList.toggle('is-on',on);
      if(on) g.parentNode.appendChild(g);   // repaint the lit path on top
    });
  }
  $$('g[data-road]',fork).forEach(g=>{
    g.setAttribute('tabindex','0');
    g.setAttribute('role','button');
    const go=()=>{ selectRoad(g.dataset.road); $('#roadTabs').scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); };
    g.addEventListener('click',go);
    g.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){e.preventDefault();go();} });
  });
  markFork('1');
  // prepare stroke-draw lengths
  $$('path',fork).forEach(p=>{ try{ p.style.setProperty('--len', p.getTotalLength()+1); }catch(e){} });
  new IntersectionObserver((es,o)=>{
    es.forEach(e=>{ if(e.isIntersecting){ fork.classList.add('is-in'); o.unobserve(e.target); } });
  },{threshold:.25}).observe(fork);
  if(reduce) fork.classList.remove('draw');

  /* ---------- accordions ---------- */
  function initAcc(scopeSel, itemSel, btnSel){
    $$(itemSel,$(scopeSel)).forEach(item=>{
      const btn=$(btnSel,item);
      btn.addEventListener('click',()=>{
        const open=!item.classList.contains('is-on');
        item.classList.toggle('is-on',open);
        btn.setAttribute('aria-expanded',String(open));
      });
    });
  }
  initAcc('#shops-acc','.shop','.shop__hd');
  initAcc('#faqAcc','.faq__i','.faq__q');

  /* ---------- interview modal ---------- */
  (function(){
    const mdl=$('#ivModal'); if(!mdl) return;
    const cards=$$('#ivs .iv'), scroll=$('#mdlScroll');
    let idx=-1, lastFocus=null;

    function fill(i){
      const c=cards[i]; if(!c) return;
      idx=i;
      const img=$('.iv__ph img',c);
      $('#mdlPh').innerHTML='<img src="'+img.src+'" alt="'+img.alt+'">';
      $('#mdlRole').textContent=$('.iv__role',c).textContent;
      $('#mdlQ').textContent=$('.iv__q',c).textContent;
      $('#mdlWho').textContent=$('.iv__who',c).textContent;
      $('#mdlQa').innerHTML=$('.iv__qa',c).outerHTML;
      $('#mdlCount').textContent=(i+1)+' / '+cards.length;
      $('#mdlPrev').disabled=(i===0);
      $('#mdlNext').disabled=(i===cards.length-1);
      scroll.scrollTop=0;
    }
    function open(i){
      lastFocus=document.activeElement;
      fill(i);
      mdl.hidden=false;
      requestAnimationFrame(()=>mdl.classList.add('is-on'));
      document.body.classList.add('mdl-open');
      $('#mdlX').focus();
    }
    function close(){
      mdl.classList.remove('is-on');
      document.body.classList.remove('mdl-open');
      setTimeout(()=>{mdl.hidden=true},reduce?0:520);
      if(lastFocus) lastFocus.focus();
    }
    cards.forEach((c,i)=>$('.iv__hd',c).addEventListener('click',()=>open(i)));
    $('#mdlX').addEventListener('click',close);
    $('.mdl__bd',mdl).addEventListener('click',close);
    $('#mdlPrev').addEventListener('click',()=>fill(idx-1));
    $('#mdlNext').addEventListener('click',()=>fill(idx+1));
    addEventListener('keydown',e=>{
      if(mdl.hidden) return;
      if(e.key==='Escape') close();
      if(e.key==='ArrowLeft'&&idx>0) fill(idx-1);
      if(e.key==='ArrowRight'&&idx<cards.length-1) fill(idx+1);
      if(e.key==='Tab'){
        const f=$$('button:not([disabled]),a[href]',mdl.querySelector('.mdl__panel'));
        if(!f.length) return;
        const first=f[0],last=f[f.length-1];
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
      }
    });
  })();

  /* ---------- diagnosis ---------- */
  const picks=[null,null,null];
  const idle=$('#qidle'), bars=$$('#qbar i');
  $$('#qset .opt').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const item=btn.closest('.qitem'), i=+item.dataset.q;
      $$('.opt',item).forEach(o=>o.setAttribute('aria-pressed',String(o===btn)));
      picks[i]=btn.dataset.r;
      bars.forEach((b,n)=>b.classList.toggle('on',!!picks[n]));
      resolve();
    });
  });
  function resolve(){
    if(picks.some(p=>!p)) return;
    const tally={};
    picks.forEach(p=>tally[p]=(tally[p]||0)+1);
    // ties resolve toward the earliest-answered road
    let best=picks[0];
    picks.forEach(p=>{ if(tally[p]>tally[best]) best=p; });
    idle.style.display='none';
    $$('#qresult .qcard').forEach(c=>c.classList.toggle('is-on',c.dataset.res===best));
  }
  $$('[data-goroad]').forEach(a=>a.addEventListener('click',()=>selectRoad(a.dataset.goroad)));


  /* ---------- 画像が落ちたら枠表示に戻す ---------- */
  $$('.ph__img').forEach(img=>{
    const fail=()=>img.closest('.ph').classList.add('is-fallback');
    img.addEventListener('error',fail);
    if(img.complete && img.naturalWidth===0) fail();
  });


  /* ---------- nav current section ---------- */
  const links=$$('#navList a');
  const ids=links.map(a=>a.getAttribute('href').slice(1));
  const sio=new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(!e.isIntersecting) return;
      links.forEach(a=>a.classList.toggle('is-here',a.getAttribute('href')==='#'+e.target.id));
    });
  },{rootMargin:'-45% 0px -50% 0px'});
  ids.forEach(id=>{ const el=document.getElementById(id); if(el) sio.observe(el); });
})();
