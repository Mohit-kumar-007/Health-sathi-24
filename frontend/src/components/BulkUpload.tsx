import { useRef, useState, type ChangeEvent } from 'react'
import { parseUserSheet, userSheetTemplate, type SheetRow } from '../lib/csv'
import { BULK_BATCH_SIZE, createUsersBulk } from '../lib/users'

interface BulkUploadProps {
  onDone: () => void
}

interface Problem {
  line: number
  loginId: string
  message: string
}

interface Summary {
  created: number
  problems: Problem[]
  stoppedMessage: string
}

const MAX_FILE_BYTES = 300 * 1024
const MAX_SHEET_ROWS = 500
const MAX_PROBLEMS_SHOWN = 50
const SAMPLE_FILE_NAME = 'healthsathi24-users-sample.csv'

function downloadSample() {
  const url = URL.createObjectURL(new Blob([userSheetTemplate()], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = SAMPLE_FILE_NAME
  link.click()
  URL.revokeObjectURL(url)
}

export function BulkUpload({ onDone }: BulkUploadProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState<Summary | null>(null)
  const isBusy = progress !== null

  async function upload(rows: SheetRow[]) {
    setProgress({ done: 0, total: rows.length })
    let created = 0
    const problems: Problem[] = []
    let stoppedMessage = ''

    for (let start = 0; start < rows.length; start += BULK_BATCH_SIZE) {
      const batch = rows.slice(start, start + BULK_BATCH_SIZE)
      const result = await createUsersBulk(batch.map(({ loginId, displayName, password }) => ({ loginId, displayName, password })))
      if (result.status === 401) return window.location.replace('/login')
      if (!result.ok || !result.data) {
        stoppedMessage = `${result.error} Row ${batch[0].line} and the rows after it were not uploaded.`
        break
      }
      result.data.results.forEach((outcome, index) => {
        if (outcome.ok) created += 1
        else problems.push({ line: batch[index].line, loginId: batch[index].loginId, message: outcome.error })
      })
      setProgress({ done: start + batch.length, total: rows.length })
    }

    setProgress(null)
    setSummary({ created, problems, stoppedMessage })
    if (created > 0) onDone()
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so choosing the same file again still counts as a change
    if (!file || isBusy) return
    setSummary(null)
    setError('')

    if (file.size > MAX_FILE_BYTES) return setError('That file is too big. Upload the sample file after filling it in.')
    let text: string
    try {
      text = await file.text()
    } catch {
      return setError("That file couldn't be read. Save it as a CSV file and try again.")
    }

    const sheet = parseUserSheet(text)
    if (!sheet.ok) return setError(sheet.error)
    if (sheet.rows.length === 0) return setError('The file has no learners in it. Fill in name, id and password, then upload it again.')
    if (sheet.rows.length > MAX_SHEET_ROWS) return setError(`A file can have up to ${MAX_SHEET_ROWS} learners. Split it into smaller files.`)
    await upload(sheet.rows)
  }

  const shownProblems = summary?.problems.slice(0, MAX_PROBLEMS_SHOWN) ?? []
  const hiddenProblems = (summary?.problems.length ?? 0) - shownProblems.length

  return (
    <section aria-labelledby="bulk-heading" className="rounded-2xl border border-pale bg-white p-5 sm:p-6">
      <h2 id="bulk-heading" className="text-lg font-extrabold text-navy">
        Add many learners from a sheet
      </h2>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-soft marker:font-bold">
        <li>Download the sample file and open it in Excel or Google Sheets.</li>
        <li>Fill in a name, an ID and a password for each learner. Leave unused rows empty. Passwords need at least 8 characters.</li>
        <li>Save it as a CSV file, then click Upload file.</li>
      </ol>
      <p className="mt-2 text-sm text-ink-soft">
        New accounts are created for the learners in the sheet. An ID that already exists is skipped, and its password is not changed.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={downloadSample}
          className="rounded-full border-2 border-navy/15 px-6 py-3 text-base font-bold text-navy hover:border-navy/40"
        >
          Download sample file
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => fileInput.current?.click()}
          className="rounded-full bg-primary px-6 py-3 text-base font-bold text-white transition hover:bg-primary-dark disabled:cursor-wait disabled:opacity-70"
        >
          {isBusy ? 'Uploading…' : 'Upload file'}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFile}
          aria-label="Choose the filled-in CSV file"
          className="hidden"
        />
      </div>

      <div role="alert" className="min-h-2">
        {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</p>}
      </div>

      {progress && (
        <p role="status" className="mt-4 text-sm font-medium text-navy">
          Creating accounts… {progress.done} of {progress.total} rows done
        </p>
      )}

      {summary && (
        <div role="status" className="mt-4 rounded-xl bg-mint/50 px-4 py-3 text-sm text-navy">
          <p className="font-bold">{summary.created === 1 ? '1 account was created.' : `${summary.created} accounts were created.`}</p>
          {summary.stoppedMessage && <p className="mt-1 font-medium text-red-800">{summary.stoppedMessage}</p>}
          {summary.problems.length > 0 && (
            <>
              <p className="mt-2 font-bold">{summary.problems.length === 1 ? '1 row was skipped:' : `${summary.problems.length} rows were skipped:`}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {shownProblems.map((problem) => (
                  <li key={problem.line}>
                    Row {problem.line}
                    {problem.loginId ? ` (${problem.loginId})` : ''}: {problem.message}
                  </li>
                ))}
              </ul>
              {hiddenProblems > 0 && <p className="mt-1">…and {hiddenProblems} more.</p>}
              <p className="mt-2 text-ink-soft">Fix only those rows in a new sheet and upload it. Accounts that were created are not changed.</p>
            </>
          )}
        </div>
      )}
    </section>
  )
}
