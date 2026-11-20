import { describe, expect, it } from 'vitest'
// The sheet reader lives with the admin page; it is checked here because only the backend has a test runner.
import { TEMPLATE_ROWS, parseCsv, parseUserSheet, userSheetTemplate } from '../../frontend/src/lib/csv'

describe('parseCsv', () => {
  it('reads quoted values, commas and quotes inside quotes, CRLF and a byte-order mark', () => {
    const text = '﻿name,id\r\n"Kumar, Asha",asha.k\r\n"She said ""hi""",x\r\nlast,row'
    expect(parseCsv(text)).toEqual([
      ['name', 'id'],
      ['Kumar, Asha', 'asha.k'],
      ['She said "hi"', 'x'],
      ['last', 'row'],
    ])
  })

  it('accepts semicolons when that is how the sheet was saved', () => {
    expect(parseCsv('name;id;password\nAsha;asha.k;secret123\n')).toEqual([
      ['name', 'id', 'password'],
      ['Asha', 'asha.k', 'secret123'],
    ])
  })
})

describe('parseUserSheet', () => {
  it('finds the columns by name in any order, trims cells and skips empty rows', () => {
    const result = parseUserSheet('Password,Login ID,Name\n pass1234 ,asha.k, Asha \n,,\n\nx12345678,ravi_s,Ravi\n')
    expect(result).toEqual({
      ok: true,
      rows: [
        { line: 2, displayName: 'Asha', loginId: 'asha.k', password: 'pass1234' },
        { line: 5, displayName: 'Ravi', loginId: 'ravi_s', password: 'x12345678' },
      ],
    })
  })

  it('keeps a half-filled row so the server can say what is missing', () => {
    const result = parseUserSheet('name,id,password\nAsha,asha.k,\n')
    expect(result).toEqual({ ok: true, rows: [{ line: 2, displayName: 'Asha', loginId: 'asha.k', password: '' }] })
  })

  it('explains a file that has the wrong columns', () => {
    const result = parseUserSheet('email,secret\na@b.c,1\n')
    expect(result.ok).toBe(false)
  })
})

describe('userSheetTemplate', () => {
  it('has the three column names and 100 empty rows that read back as no learners', () => {
    const text = userSheetTemplate()
    const table = parseCsv(text)
    expect(table[0]).toEqual(['name', 'id', 'password'])
    expect(table).toHaveLength(TEMPLATE_ROWS + 1)
    expect(parseUserSheet(text)).toEqual({ ok: true, rows: [] })
  })
})
