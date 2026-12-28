import {useEffect,useState} from 'react'
import {isAndroid,pgnFiles} from './android'

export function useNavigation(engine:boolean,away:boolean,stop:()=>void){
 const [keep,change]=useState(()=>localStorage.getItem('keepAnalysis')==='yes')
 const [low,battery]=useState(false)
 const [hidden,hide]=useState(document.hidden)
 useEffect(()=>{
   const sync=()=>hide(document.hidden)
   document.addEventListener('visibilitychange',sync)
   return ()=>document.removeEventListener('visibilitychange',sync)
 },[])
 useEffect(()=>{
   if(!engine||!isAndroid||hidden)return
   let live=true
   const check=()=>void pgnFiles.powerState().then(v=>{if(live)battery(!!v.low)}).catch(()=>{})
   check()
   const id=setInterval(check,15000)
   return ()=>{live=false;clearInterval(id)}
 },[engine,hidden])
 useEffect(()=>{
   if(!engine||!keep||!away)return
   const until=Date.now()+300000
   const check=()=>{if(Date.now()>=until)stop()}
   const timer=setTimeout(stop,300000)
   document.addEventListener('visibilitychange',check)
   return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',check)}
 },[engine,keep,away])
 return {keep,setKeep:(v:boolean)=>{localStorage.setItem('keepAnalysis',v?'yes':'no');change(v)},low,active:engine&&!low&&(!away||keep)}
}
