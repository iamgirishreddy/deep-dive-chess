let audio:AudioContext|undefined
export function unlockSound(){
  try {
    audio??=new AudioContext()
    if(audio.state==='suspended')void audio.resume().catch(()=>{})
  }catch{/* Some devices disable audio output. */}
}
export function playMove(capture:boolean){
  if(!audio || audio.state!=='running')return
  const oscillator=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
  oscillator.type='triangle'
  oscillator.frequency.setValueAtTime(capture?330:520,now)
  oscillator.frequency.exponentialRampToValueAtTime(100,now+.065)
  gain.gain.setValueAtTime(.22,now)
  gain.gain.exponentialRampToValueAtTime(.001,now+.08)
  oscillator.connect(gain);gain.connect(audio.destination)
  oscillator.start(now);oscillator.stop(now+.085)
}
