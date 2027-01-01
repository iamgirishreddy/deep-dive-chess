import {Capacitor,registerPlugin} from '@capacitor/core'
const play=registerPlugin<{prepare():Promise<void>;launch():Promise<void>}>('PlayRating')
export function recordStudyDay(storage:Storage,now:Date){
  const key='ratingStudyDays'
  const days:unknown=JSON.parse(storage.getItem(key)||'[]')
  if(!Array.isArray(days))return false
  const today=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-')
  if(days.length<3&&!days.includes(today)){
    days.push(today)
    storage.setItem(key,JSON.stringify(days))
  }
  return days.length>=3
}
const android=Capacitor.getPlatform()==='android'
export function studyActivity(){
  try{if(android)recordStudyDay(localStorage,new Date())}catch{}
}
let preparing=false
export async function offerRating(safe:()=>boolean){
  if(!android||preparing)return
  preparing=true
  try{
    if(localStorage.getItem('ratingRequested')||!recordStudyDay(localStorage,new Date())||!safe()||!navigator.onLine)return
    await play.prepare()
    if(!safe()||document.hidden||!navigator.onLine)return
    localStorage.setItem('ratingRequested','1')
    await play.launch()
  }catch{ /* Optional. Never block analysis or show a fallback popup. */ }
  finally{preparing=false}
}
