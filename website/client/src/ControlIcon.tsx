const paths={
 first:'M6 5v14M18 5l-8 7 8 7',last:'M18 5v14M6 5l8 7-8 7',
  menu:'M12 5h.01 M12 12h.01 M12 19h.01',
  tools:'M3 6h4m4 0h10M3 17h10m4 0h4M7 4h4v4H7zM13 15h4v4h-4z',
  previous:'M16 5l-8 7 8 7',next:'M8 5l8 7-8 7',play:'M7 4l12 8-12 8z',
  pause:'M8 5v14M16 5v14',stop:'M6 6h12v12H6z',
  'Board editor':'M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19zM14 6l4 4',
  'Draw on board':'M4 20L20 4M10 4h10v10',
  'Flip board':'M7 20V4L3 8M7 4l4 4M17 4v16l-4-4m4 4 4-4',
  'Save analysis':'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6',
  'Full screen':'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5',
  Appearance:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 3v18',
  'Copy FEN':'M9 9h11v12H9zM5 15H3V3h11v2',
  Training:'M3 9l9-5 9 5-9 5zM6 11v6l6 3 6-3v-6M21 9v7'
}
export function ControlIcon({name}:{name:keyof typeof paths}){
 return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{verticalAlign:'middle',pointerEvents:'none'}}>
  <path d={paths[name]} fill={name==='stop'?'currentColor':'none'} stroke="currentColor" strokeWidth={name==='menu'?3.6:2} strokeLinecap="round" strokeLinejoin="round"/>
 </svg>
}
