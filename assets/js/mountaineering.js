(() => {
 'use strict';
 const journey=document.querySelector('[data-summit-journey]');if(!journey)return;
 const stage=journey.querySelector('[data-summit-stage]'),scenes=[...journey.querySelectorAll('[data-summit-scene]')],images=scenes.map(scene=>scene.querySelector('.summit-image')),captions=scenes.map(scene=>scene.querySelector('[data-summit-caption]'));
 const backplate=journey.querySelector('[data-summit-backplate]'),counter=journey.querySelector('[data-summit-current]'),hint=journey.querySelector('[data-summit-scroll-hint]'),status=journey.querySelector('[data-summit-status]'),loading=journey.querySelector('[data-summit-loading]'),controls=journey.querySelector('[data-summit-controls]');
 const indexDialog=journey.querySelector('#summit-index'),detail=journey.querySelector('#mountain-detail'),detailContent=journey.querySelector('[data-mountain-detail-content]'),indexOpen=journey.querySelector('[data-summit-index-open]');
 const indexButtons=[...indexDialog.querySelectorAll('[data-mountain]')],filters=[...indexDialog.querySelectorAll('[data-mountain-filter]')],templates=[...journey.querySelectorAll('[data-mountain-record]')],empty=indexDialog.querySelector('[data-mountain-empty]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),gsap=window.gsap,ScrollTrigger=window.ScrollTrigger;
 let active=0,initialized=false,enhanced=false,timeline=null,trigger=null,observer=null,backplateTimer=0,filter='all',opener=null;
 const loads=new Map();
 const ready=i=>images[i]?.classList.contains('is-ready');
 function holdFrame(){
  clearTimeout(backplateTimer);if(!enhanced||!ready(active))return;
  const index=active;backplateTimer=setTimeout(()=>{
   if(index!==active||!ready(index))return;
   const image=images[index];backplate.sizes=image.sizes||'100vw';
   if(image.srcset)backplate.srcset=image.srcset;else backplate.removeAttribute('srcset');
   backplate.src=image.src;
  },380);
 }
 function loadingState(){
  loading.hidden=!enhanced||ready(active);
  loading.textContent=images[active]?.classList.contains('has-error')?'PHOTOGRAPH UNAVAILABLE · ARCHIVE IMAGE SHOWN':'LOADING PHOTOGRAPH';
 }
 function load(index){
  if(index<0||index>=images.length)return Promise.resolve(false);
  if(loads.has(index))return loads.get(index);
  const image=images[index];
  if(image.dataset.srcset){image.srcset=image.dataset.srcset;delete image.dataset.srcset}
  if(image.dataset.src){image.src=image.dataset.src;delete image.dataset.src}
  const pending=image.decode().then(()=>{
   image.classList.add('is-ready');if(index===active){loadingState();holdFrame()}return true;
  }).catch(()=>{image.classList.add('has-error');if(index===active)loadingState();return false});
  loads.set(index,pending);return pending;
 }
 function mark(index){
  index=Math.max(0,Math.min(scenes.length-1,index));
  if(initialized&&active===index)return;
  initialized=true;active=index;
  scenes.forEach((scene,i)=>{scene.classList.toggle('is-current',i===index);scene.inert=enhanced&&i!==index;if(enhanced)scene.setAttribute('aria-hidden',String(i!==index));else scene.removeAttribute('aria-hidden');images[i].style.willChange=enhanced&&Math.abs(i-index)<=1?'transform':''});
  counter.value=String(index+1).padStart(2,'0');hint.textContent=index===scenes.length-1?'SCROLL TO CONTINUE':'SCROLL TO EXPLORE';
  status.textContent=`${scenes[index].querySelector('h2').textContent}. Mountain ${index+1} of ${scenes.length}.`;
  loadingState();load(index);holdFrame();
  if(!navigator.connection?.saveData){load(index-1);load(index+1)}
 }
 function jump(index,instant=false){
  index=Math.max(0,Math.min(scenes.length-1,index));
  if(enhanced&&trigger){
   const progress=index===0?0:(index+.32)/scenes.length;
   scrollTo({top:trigger.start+progress*(trigger.end-trigger.start),behavior:instant||reduced.matches?'instant':'smooth'});
  }else scenes[index].scrollIntoView({behavior:instant||reduced.matches?'instant':'smooth',block:'start'});
  load(index);
 }
 function teardown(){
  observer?.disconnect();observer=null;clearTimeout(backplateTimer);
  trigger?.kill(true);trigger=null;timeline?.kill();timeline=null;
  if(gsap)gsap.set([...scenes,...images,...captions,stage.querySelector('.summit-atmosphere')],{clearProps:'transform,opacity,visibility'});
  journey.classList.remove('is-scroll-enhanced');enhanced=false;controls.hidden=true;
  scenes.forEach((scene,i)=>{scene.inert=false;scene.removeAttribute('aria-hidden');scene.style.removeProperty('z-index');images[i].style.willChange=''});
 }
 function setup(preserve=false){
  const previous=trigger?Math.min(scenes.length-1,Math.floor(trigger.progress*scenes.length+.08)):active;
  teardown();initialized=false;
  if(!gsap||!ScrollTrigger||reduced.matches){
   observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{const i=scenes.indexOf(entry.target);if(entry.isIntersecting)load(i);if(entry.isIntersecting&&entry.intersectionRatio>=.55)mark(i)});
   },{rootMargin:'0px',threshold:[0,.55]});scenes.forEach(scene=>observer.observe(scene));
   mark(previous);if(preserve)requestAnimationFrame(()=>jump(previous,true));return;
  }
  gsap.registerPlugin(ScrollTrigger);enhanced=true;journey.classList.add('is-scroll-enhanced');controls.hidden=false;
  gsap.set(scenes,{autoAlpha:0});gsap.set(scenes[0],{autoAlpha:1});gsap.set(images,{scale:1.02,yPercent:1,force3D:false});gsap.set(captions,{opacity:0,y:20});gsap.set(captions[0],{opacity:1,y:0});
  scenes.forEach((scene,i)=>scene.style.zIndex=String(i+1));
  timeline=gsap.timeline({paused:true,onUpdate:()=>mark(Math.min(scenes.length-1,Math.floor(timeline.time()+.08)))});
  timeline.fromTo(images[0],{scale:1.02,yPercent:1},{scale:1.085,yPercent:-1.5,duration:1.35,ease:'none',immediateRender:false},0);
  for(let i=1;i<scenes.length;i++){
   const start=i-.28;
   timeline.to(scenes[i],{autoAlpha:1,duration:.45,ease:'none'},start)
    .set(scenes[i-1],{autoAlpha:0},start+.45)
    .fromTo(images[i],{scale:1.02,yPercent:1},{scale:1.085,yPercent:-1.5,duration:1.25,ease:'none',immediateRender:false},start)
    .to(captions[i-1],{opacity:0,y:-16,duration:.18,ease:'none'},start-.04)
    .to(captions[i],{opacity:1,y:0,duration:.34,ease:'none'},start+.14);
  }
  timeline.to(stage.querySelector('.summit-atmosphere'),{xPercent:3,yPercent:-2,duration:scenes.length,ease:'none'},0);
  trigger=ScrollTrigger.create({trigger:stage,animation:timeline,start:'top top',end:()=>`+=${scenes.length*Math.max(innerHeight,560)*(innerWidth<=800?1.05:1.25)}`,pin:true,pinSpacing:true,scrub:.7,anticipatePin:1,invalidateOnRefresh:true});
  mark(previous);if(preserve)requestAnimationFrame(()=>jump(previous,true));
 }
 function dialogState(){document.body.classList.toggle('summit-dialog-open',indexDialog.open||detail.open)}
 function returnFocus(){dialogState();if(indexDialog.open||detail.open)return;const target=opener?.isConnected&&!opener.closest('[inert]')?opener:indexOpen;target?.focus({preventScroll:true})}
 function openRecord(id,source){
  const template=templates.find(item=>item.dataset.mountainRecord===id);if(!template)return;
  opener=source;indexDialog.close();detailContent.replaceChildren(template.content.cloneNode(true));detail.scrollTop=0;detail.showModal();dialogState();detail.querySelector('[data-mountain-close]').focus({preventScroll:true});
 }
 indexOpen.addEventListener('click',()=>{opener=indexOpen;indexDialog.showModal();dialogState();indexDialog.querySelector('[data-summit-index-close]').focus({preventScroll:true})});
 journey.querySelector('[data-summit-index-close]').addEventListener('click',()=>indexDialog.close());journey.querySelector('[data-mountain-close]').addEventListener('click',()=>detail.close());
 [indexDialog,detail].forEach(dialog=>{dialog.addEventListener('close',returnFocus);dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.close()});dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const nodes=[...dialog.querySelectorAll('a[href],button:not([hidden])')].filter(node=>!node.hidden),first=nodes[0],last=nodes.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
 })});
 journey.querySelectorAll('[data-summit-record]').forEach(button=>button.addEventListener('click',()=>openRecord(button.dataset.summitRecord,button)));
 indexButtons.forEach(button=>button.addEventListener('click',()=>{const i=scenes.findIndex(scene=>scene.dataset.summitScene===button.dataset.mountain);indexDialog.close();requestAnimationFrame(()=>jump(i))}));
 filters.forEach(button=>{
  const tag=button.dataset.mountainFilter;button.querySelector('[data-filter-count]').textContent=`( ${indexButtons.filter(item=>item.dataset.tags.split(/\s+/).includes(tag)).length} )`;
  button.addEventListener('click',()=>{filter=tag;filters.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));indexButtons.forEach(item=>item.hidden=!item.dataset.tags.split(/\s+/).includes(filter));empty.hidden=indexButtons.some(item=>!item.hidden)});
 });
 indexDialog.querySelector('[data-mountain-history]').addEventListener('click',event=>{
  opener=event.currentTarget;const fragment=document.createDocumentFragment(),heading=document.createElement('h2');heading.id='mountain-detail-title';heading.textContent='Expedition History';fragment.append(heading);
  templates.forEach(template=>{const section=document.createElement('section'),record=template.content.cloneNode(true);record.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));section.className='mountain-history-record';section.append(record);fragment.append(section)});
  indexDialog.close();detailContent.replaceChildren(fragment);detail.scrollTop=0;detail.showModal();dialogState();detail.querySelector('[data-mountain-close]').focus({preventScroll:true});
 });
 journey.querySelector('[data-summit-prev]').addEventListener('click',()=>jump(active-1));
 journey.querySelector('[data-summit-next]').addEventListener('click',()=>{if(active<scenes.length-1)jump(active+1);else document.querySelector('.casey-footer')?.scrollIntoView({behavior:reduced.matches?'instant':'smooth'})});
 document.addEventListener('keydown',event=>{
  if(event.repeat||indexDialog.open||detail.open||document.body.classList.contains('casey-menu-open')||document.body.classList.contains('contact-modal-open')||event.target.closest('input,textarea,select,button,a,[contenteditable]'))return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){const rect=stage.getBoundingClientRect();if(rect.bottom>0&&rect.top<innerHeight){event.preventDefault();jump(active+(event.key==='ArrowLeft'?-1:1))}}
 });
 reduced.addEventListener('change',()=>setup(true));
 addEventListener('pageshow',event=>{if(event.persisted){ScrollTrigger?.refresh();ScrollTrigger?.update()}});
 document.fonts.ready.then(()=>ScrollTrigger?.refresh());
 setup();
 const hashIndex=scenes.findIndex(scene=>`#${scene.id}`===location.hash);if(hashIndex>=0)requestAnimationFrame(()=>jump(hashIndex,true));
})();
