/**
 * chessops accepts brace comments. Convert PGN line comments before parsing,
 * leaving semicolons inside tag values and existing brace comments alone.
 */
export class PgnText {
  constructor(private readonly fixTagEscapes = true) {}
  private tail = ''
  private inComment = false
  private inTag = false
  private inQuote = false

  push(text: string, final = false) {
    const lines = (this.tail + text).split('\n')
    this.tail = final ? '' : lines.pop() ?? ''
    return lines.map(line => this.normalize(line.replace(/\r$/, ''))).join('\n') + (final || !lines.length ? '' : '\n')
  }

  private normalize(line: string) {
    if (line.startsWith('%')) return line
    for (let index = 0; index < line.length; index++) {
      const character = line[index]
      if (this.inComment) {
        if (character === '}') this.inComment = false
      } else if (this.inQuote) {
        if (character === '\\') {
          const next=line[index+1]
          if(this.fixTagEscapes && next && next!=='"' && next!=='\\'){
            line=line.slice(0,index)+'\\'+line.slice(index)
          }
          index++
        }
        else if (character === '"') this.inQuote = false
      } else if (this.inTag) {
        if (character === '"') this.inQuote = true
        else if (character === ']') this.inTag = false
      } else if (character === '[') this.inTag = true
      else if (character === '{') this.inComment = true
      else if (character === ';') return line.slice(0, index) + '{' + line.slice(index + 1).replaceAll('}', '｝') + '}'
    }
    return line
  }
}
