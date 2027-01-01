import {importCollection} from './collection-import'
import { makePgn } from 'chessops/pgn'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import {fileParser} from './file-parser'
import { library, recordNewFile, words, type GameRow } from './library'

async function importFile(file: File) {
  const db = await library
  const hash = sha256.create()
  const reader = file.stream().getReader()
  for (;;) {
    const chunk = await reader.read()
    if (chunk.done) break
    hash.update(chunk.value)
  }
  const prefix = JSON.stringify([file.name, bytesToHex(hash.digest())])
  if (await db.getKey('originals', prefix) === undefined) await db.put('originals', file, prefix)
  let pending: { row: GameRow; pgn: string; fragments:string[]; ordinal:number }[] = []
  let firstCollection = ''
  let firstId = ''
  let parsed = 0
  let added = 0
  let repaired=0

  async function flush() {
    if (!pending.length) return
    const tx = db.transaction(['catalog', 'games','fileDates'], 'readwrite')
    const catalog = tx.objectStore('catalog')
    const games = tx.objectStore('games')
    const existing = await Promise.all(pending.map(({ row }) => catalog.getKey(row.id)))
    const additions = pending.filter((_, index) => existing[index] === undefined)
    const files = new Map(additions.map(({row})=>[JSON.stringify([row.folder,row.source]),row]))
    for(const row of files.values())await recordNewFile(tx.objectStore('catalog').index('collection'),tx.objectStore('fileDates'),row.folder??'',row.source)
    for(const {row,pgn,fragments,ordinal} of pending){
      if(!fragments.length)continue
      const saved=await catalog.get(row.id)
      if(!saved)continue
      const ids=fragments.map((_,j)=>prefix+'/'+(ordinal+j))
      const old=await Promise.all(ids.map(id=>games.get(id)))
      if(!old.every((value,j)=>value===fragments[j]))continue
      if(old.length===1&&old[0]===pgn)continue
      const updated={...row,folder:saved.folder,source:saved.source}
      updated.terms=words([updated.white,updated.black,updated.event,updated.source].join(' '))
      await games.put(pgn,row.id);await catalog.put(updated)
      for(const id of ids.slice(1)){await catalog.delete(id);await games.delete(id)}
      repaired++
    }
    const writes = additions.flatMap(({ row, pgn }) => [catalog.add(row), games.add(pgn, row.id)])
    await Promise.all([...writes, tx.done])
    added += additions.length
    pending = []
    postMessage({ parsed, added })
  }

  const parse=fileParser((game,ordinal,fragments)=>{
    const id=prefix+'/'+ordinal
    parsed++
    const white = game.headers.get('White') || '?'
    const black = game.headers.get('Black') || '?'
    const event = game.headers.get('Event') || '?'
    const source = game.headers.get('PocketPGNSource') || file.name
    game.headers.delete('PocketPGNSource')
    const folder=game.headers.get('PocketPGNFolder')??''
    game.headers.delete('PocketPGNFolder')
    firstId ||= id
    firstCollection ||= JSON.stringify([folder,source])
    const row = {
      id, white, black, event, source,date:game.headers.get('Date'),round:game.headers.get('Round'), folder, result: game.headers.get('Result') || '*',
      terms: [...new Set(words([white, black, event, source,game.headers.get('Opening'),game.headers.get('Date'),game.headers.get('ECO')].join(' ')))],
    }
    pending.push({ row, pgn: makePgn(game),ordinal,fragments })
  })

  const decoder = new TextDecoder()

  for (let offset = 0; offset < file.size; offset += 65536) {
    const chunk = await file.slice(offset, offset + 65536).arrayBuffer()
    parse(decoder.decode(chunk,{stream:true}))
    await flush()

  }
  parse(decoder.decode(),true)
  await flush()

  postMessage({ parsed, added, firstCollection, firstId, repaired, done: true })
}

self.onmessage = ({data}:MessageEvent<File>)=>{
  const task=/\.zip$/i.test(data.name)?importCollection(data):importFile(data)
  task.catch(error=>postMessage({error:String(error)}))
}
