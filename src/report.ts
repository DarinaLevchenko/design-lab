import { games, stats } from './catalog'

// Одностраничный A4 с растровым слоем. Смещения объектов считаются в байтах.
function pdf(image: ArrayBuffer, width: number, height: number) {
  const parts: BlobPart[] = []
  const offsets = [0]
  let length = 0
  function append(value: string | ArrayBuffer) {
    const bytes =
      typeof value === 'string' ? new TextEncoder().encode(value) : value
    parts.push(bytes)
    length += bytes.byteLength
  }
  function object(content: string) {
    const id = offsets.length
    offsets.push(length)
    append(id + ' 0 obj\n' + content + '\n')
  }
  append('%PDF-1.4\n%âãÏÓ\n')
  object('<< /Type /Catalog /Pages 2 0 R >>\nendobj')
  object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj')
  object(
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>\nendobj',
  )
  object(
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.byteLength} >>\nstream`,
  )
  append(image)
  append('\nendstream\nendobj\n')
  const draw = 'q 595 0 0 842 0 0 cm /Im Do Q\n'
  object(`<< /Length ${draw.length} >>\nstream\n${draw}endstream\nendobj`)
  const start = length
  append('xref\n0 6\n0000000000 65535 f \n')
  for (const off of offsets.slice(1))
    append(String(off).padStart(10, '0') + ' 00000 n \n')
  append(
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n',
  )
  return new Blob(parts, { type: 'application/pdf' })
}

export async function downloadReport(name: string, group: string) {
  const results = stats()
  const date = new Date()
  const canvas = document.createElement('canvas')
  canvas.width = 595 * 3
  canvas.height = 842 * 3
  const c = canvas.getContext('2d')
  if (!c) throw new Error('Canvas unavailable')
  c.scale(3, 3)
  await Promise.all(
    [500, 700, 800].map((w) =>
      document.fonts.load(
        w + ' 14px "Montserrat Variable"',
        'Design Lab Отчёт ' + name + group,
      ),
    ),
  )
  const ink = '#192836',
    muted = '#536679',
    green = '#08764b'
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c!.fillStyle = color
    c!.fillRect(x, y, w, h)
  }
  function text(
    value: string,
    x: number,
    y: number,
    size = 10,
    weight = 500,
    color = ink,
    right = false,
    max = 510,
  ) {
    c!.font = weight + ' ' + size + 'px "Montserrat Variable", sans-serif'
    c!.textAlign = right ? 'right' : 'left'
    c!.fillStyle = color
    c!.fillText(value, x, y, max)
  }
  rect(0, 0, 595, 842, 'white')
  rect(0, 0, 595, 65, ink)
  text('//', 34, 40, 22, 800, '#62f950')
  text('Design Lab', 59, 40, 18, 800, 'white')
  text('Результаты тренировки', 561, 39, 13, 700, 'white', true)
  text('ФИО', 34, 94, 10, 700, muted)
  const lines: string[] = []
  let line = ''
  c.font = '700 12px "Montserrat Variable", sans-serif'
  for (const letter of name) {
    if (c.measureText(line + letter).width > 445) {
      lines.push(line)
      line = ''
    }
    line += letter
  }
  lines.push(line)
  lines.forEach((v, i) => text(v, 110, 94 + 15 * i, 12, 700, ink, false, 445))
  const y = 94 + 15 * lines.length + 9
  text('Группа', 34, y, 10, 700, muted)
  text(group, 110, y, 11, 700, ink, false, 236)
  text(
    date.toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }),
    561,
    y,
    10,
    500,
    muted,
    true,
  )
  const total = results.reduce((a, b) => a + b.n, 0)
  const count = games.reduce((a, b) => a + b.items.length, 0)
  rect(34, y + 15, 527, 34, '#e5f7ed')
  text('Пройдено заданий', 46, y + 37, 11, 700, green)
  text(total + ' из ' + count, 549, y + 37, 13, 800, green, true)
  let top = y + 62
  const step = (778 - top - 3 * 39) / count
  games.forEach((g, i) => {
    const result = results[i]
    rect(34, top, 527, 26, '#edf2f7')
    rect(34, top, 4, 26, g.accent)
    text(g.title, 46, top + 17, 12, 800)
    text('Баллы', 360, top + 17, 9, 700, muted, true)
    text(
      'Пройдено ' + result.n + ' из ' + g.items.length,
      549,
      top + 17,
      9,
      700,
      muted,
      true,
    )
    top += 26
    g.items.forEach((item, j) => {
      const value = result.scores[j],
        pass = value !== null && value >= 80
      const base = top + step / 2 + 3.3
      text(item, 46, base, 10, 500, ink, false, 245)
      text(value === null ? '—' : String(value), 360, base, 10, 700, ink, true)
      text(
        value === null ? 'Нет результата' : pass ? 'Пройдено' : 'Не пройдено',
        549,
        base,
        9,
        600,
        pass ? green : muted,
        true,
      )
      top += step
      rect(34, top, 527, 0.5, '#dae3eb')
    })
    top += 13
  })
  text(
    'Указаны лучшие результаты в этой вкладке. Для зачёта нужно 80 из 100 баллов.',
    34,
    794,
    9,
    500,
    muted,
  )
  text(
    'В Color Lab учитывается средний балл за пять раундов режима.',
    34,
    809,
    9,
    500,
    muted,
  )
  const jpeg = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('JPEG unavailable'))),
      'image/jpeg',
      0.96,
    ),
  )
  const url = URL.createObjectURL(
    pdf(await jpeg.arrayBuffer(), canvas.width, canvas.height),
  )
  const link = document.createElement('a')
  link.href = url
  link.download =
    ['DesignLab', group, name, date.toLocaleDateString('ru-RU')]
      .map((v) => v.replace(/[^\p{L}\p{M}\p{N}.-]+/gu, '_').slice(0, 54))
      .join('_') + '.pdf'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
