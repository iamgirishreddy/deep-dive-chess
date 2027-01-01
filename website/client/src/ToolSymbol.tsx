import {ControlIcon} from './ControlIcon'
const titles:Record<string,string>={
 'Training':'Replay game','Save analysis':'Save','Edit position':'Edit board','Draw on board':'Draw','Stop drawing':'Stop drawing',
 'Remove notation panel':'Hide moves','Add notation panel':'Show moves','Remove engine panel':'Hide engine','Add engine panel':'Show engine',
 'Mute move sounds':'Mute sounds','Enable move sounds':'Unmute','Import Lichess game':'Lichess link','Find & import games':'Find games',
 'Exit full screen':'Exit full screen','Engine Manager':'Engine settings','Export original file':'Export PGN'
}
export const toolLabel=(name:string)=>titles[name]||name
const icons:Record<string,string>={
 'Play computer':'M3 4h18v13H3zM8 21h8M12 17v4',
 'Share game':'M12 15V2m-5 5 5-5 5 5M4 11v10h16V11',
 'Train openings':'M5 3v18M5 7h13M5 16h13M15 4l3 3-3 3M15 13l3 3-3 3',
 'Play from this position':'M5 3v18l15-9z',
 'New board':'M4 4h16v16H4zM12 8v8M8 12h8',
 'Exit full screen':'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
 'Stop drawing':'M5 5h14v14H5z',
 'Remove notation panel':'M4 6h16M4 12h10M4 18h6M15 18h6',
 'Add notation panel':'M4 6h16M4 12h9M4 18h6M15 18h6M18 15v6',
 'Mute move sounds':'M4 9h4l5-4v14l-5-4H4zM16 9q3 3 0 6M19 6q6 6 0 12',
 'Enable move sounds':'M3 9h4l5-4v14l-5-4H3zM16 10l5 5M16 15l5-5',
 'Paste FEN':'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6M9 16h4',
 'Import Lichess game':'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
 'Find & import games':'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM15 15l6 6',
 'Engine Manager':'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
 'Remove engine panel':'M4 4h16v16H4zM8 12h8','Add engine panel':'M4 4h16v16H4zM8 12h8M12 8v8',
 'Export original file':'M12 16V3M7 8l5-5 5 5M4 15v5h16v-5'
}
export function ToolSymbol({name}:{name:string}){
 const key=name==='Edit position'?'Board editor':name.replace('PGN','FEN')
 if(!icons[key])return <ControlIcon name={key as Parameters<typeof ControlIcon>[0]['name']}/>
 return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d={icons[key]} stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
