import { Download, FileText, X } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { downloadReport } from '../report'
import './export.css'

export default function ExportResults() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState('')
  const [group, setGroup] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const valid = Boolean(name.trim() && group.trim())

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    setError(false)
    try {
      await downloadReport(name.trim(), group.trim())
      dialog.current?.close()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button className="cta" onClick={() => dialog.current?.showModal()}>
        <Download size={18} />
        Скачать результаты
      </button>
      <dialog
        ref={dialog}
        className="export-dialog glass"
        aria-labelledby="export-heading"
        onClose={() => {
          setName('')
          setGroup('')
          setError(false)
        }}
      >
        <form onSubmit={submit} autoComplete="off">
          <div className="export-caption">
            <FileText size={18} />
            Отчёт PDF
            <button
              type="button"
              aria-label="Закрыть"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </button>
          </div>
          <h2 id="export-heading">Скачать результаты</h2>
          <p id="export-note">Заполни оба поля для отчёта по трём тренажёрам</p>
          <label>
            ФИО
            <input
              autoFocus
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Иванов Иван Иванович"
            />
          </label>
          <label>
            Номер группы
            <input
              required
              maxLength={32}
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="55-01"
            />
          </label>
          {error && (
            <p role="alert">Не удалось создать PDF. Попробуй ещё раз.</p>
          )}
          <button
            className="cta"
            type="submit"
            disabled={!valid || busy}
            aria-describedby="export-note"
          >
            <Download size={18} />
            {busy ? 'Подготовка…' : 'Скачать'}
          </button>
        </form>
      </dialog>
    </>
  )
}
