const menu=document.querySelector('#menu'),modal=document.querySelector('dialog'),preview=modal.querySelector('img')
document.addEventListener('click',e=>{if(!e.target.closest('#menu summary')) menu.open=false})
document.addEventListener('keydown',e=>{if(e.key==='Escape' && menu.open){menu.open=false;menu.querySelector('summary').focus()}})
document.querySelectorAll('.zoom').forEach(b=>b.onclick=()=>{
 const img=b.querySelector('img')
 preview.src=img.src
 preview.alt=img.alt
 modal.showModal()
})
modal.onclick=()=>modal.close()
modal.onclose=()=>preview.removeAttribute('src')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
if(!reduced && 'IntersectionObserver' in window){
 const obs=new IntersectionObserver(items=>items.forEach(i=>{
 if(i.isIntersecting){i.target.classList.add('arrive');obs.unobserve(i.target)}
 }),{threshold:0.1})
 document.querySelectorAll('figure,article,.story,.row').forEach(el=>obs.observe(el))
}

const topButton=document.createElement('button')
topButton.className='back-top'
topButton.textContent='↑ Scroll to top'
document.body.append(topButton)
function visibility(){topButton.hidden=window.scrollY<Math.min(innerHeight*.8,540)||menu.open}
visibility()
window.addEventListener('scroll',visibility,{passive:true})
menu.addEventListener('toggle',visibility)
topButton.onclick=()=>{
 document.querySelector('header .brand').focus({preventScroll:true})
 window.scrollTo({top:0,behavior:reduced?'instant':'smooth'})
}
