// Reads and writes the learner sheet. A CSV file is plain text that Excel and Google Sheets can open and save.

export interface SheetRow {
  line: number // the row number in the sheet, counting the header as row 1
  displayName: string
  loginId: string
  password: string
}

export type SheetResult = { ok: true; rows: SheetRow[] } | { ok: false; error: string }

export const TEMPLATE_ROWS = 100
const HEADER = 'name,id,password'

// Understands "quoted, values", "" inside quotes, CRLF or LF line ends and a leading byte-order mark.
// Excel in some regions saves with semicolons, so that is accepted when the first line has no commas.
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^﻿/, '')
  const firstLine = input.split(/\r?\n/, 1)[0] ?? ''
  const delimiter = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ','

  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let isQuoted = false

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index]
    if (isQuoted) {
      if (char !== '"') field += char
      else if (input[index + 1] === '"') {
        field += '"'
        index += 1
      } else isQuoted = false
    } else if (char === '"') {
      isQuoted = true
    } else if (char === delimiter) {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[index + 1] === '\n') index += 1
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

const COLUMN_NAMES: Record<string, 'displayName' | 'loginId' | 'password'> = {
  name: 'displayName',
  displayname: 'displayName',
  fullname: 'displayName',
  id: 'loginId',
  loginid: 'loginId',
  userid: 'loginId',
  username: 'loginId',
  password: 'password',
}

function columnKey(heading: string) {
  return COLUMN_NAMES[heading.toLowerCase().replace(/[^a-z]/g, '')]
}

// Turns the file text into learner rows. Rows with nothing in them are left out.
export function parseUserSheet(text: string): SheetResult {
  const table = parseCsv(text)
  const header = table[0]?.map(columnKey) ?? []
  const nameAt = header.indexOf('displayName')
  const idAt = header.indexOf('loginId')
  const passwordAt = header.indexOf('password')
  if (nameAt < 0 || idAt < 0 || passwordAt < 0) {
    return { ok: false, error: 'The first row of the file must have the column names: name, id, password.' }
  }

  const rows: SheetRow[] = []
  table.slice(1).forEach((cells, index) => {
    const [displayName, loginId, password] = [nameAt, idAt, passwordAt].map((at) => (cells[at] ?? '').trim())
    if (displayName || loginId || password) rows.push({ line: index + 2, displayName, loginId, password })
  })
  return { ok: true, rows }
}

// The sample file: the three column names and 100 empty rows to fill in.
export function userSheetTemplate(): string {
  return `﻿${HEADER}\r\n${',,\r\n'.repeat(TEMPLATE_ROWS)}`
}
