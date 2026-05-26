import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import html2canvas from 'html2canvas'

const getDateString = () => new Date().toISOString().slice(0, 10)

/**
 * Exporte un tableau d'objets en fichier CSV
 */
export function exportToCSV(data: any[], columns: { header: string; key: string | ((row: any) => string) }[], filename: string) {
  if (!data || !data.length) return

  const headers = columns.map(c => `"${c.header.replace(/"/g, '""')}"`)
  const rows = data.map(row => {
    return columns.map(c => {
      let val = ''
      if (typeof c.key === 'function') {
        val = c.key(row) || ''
      } else {
        val = row[c.key] || ''
      }
      return `"${String(val).replace(/"/g, '""')}"`
    }).join(',')
  })

  const csvContent = [headers.join(','), ...rows].join('\n')
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', `${filename}_${getDateString()}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Exporte un tableau d'objets en fichier PDF
 */
export function exportTableToPDF(data: any[], columns: { header: string; key: string | ((row: any) => string) }[], title: string, filename: string) {
  if (!data || !data.length) return

  const doc = new jsPDF('landscape')
  
  doc.setFontSize(16)
  doc.text(title, 14, 15)
  
  doc.setFontSize(10)
  doc.text(`Généré le : ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}`, 14, 22)

  const tableColumn = columns.map(c => c.header)
  const tableRows = data.map(row => {
    return columns.map(c => {
      if (typeof c.key === 'function') return c.key(row) || ''
      return row[c.key] || ''
    })
  })

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 28,
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235] },
    styles: { fontSize: 8, cellPadding: 2 },
  })

  doc.save(`${filename}_${getDateString()}.pdf`)
}

// ─── Rapport multi-sections (alternative à html2canvas) ─────────────────────
// jsPDF + autoTable ne dépendent pas du DOM rendu, donc immune au bug Tailwind
// v4 `oklch()` qui fait planter html2canvas.

export type ReportSection =
  | { type: 'kpis'; items: Array<{ label: string; value: string | number }> }
  | { type: 'table'; title?: string; columns: string[]; rows: Array<Array<string | number>> }
  | { type: 'text'; content: string }

export function exportRapportPDF(sections: ReportSection[], title: string, filename: string) {
  const doc = new jsPDF('portrait', 'mm', 'a4')
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 14

  // En-tête
  doc.setFontSize(18)
  doc.setTextColor(30, 41, 59)
  doc.text(title, margin, 18)
  doc.setFontSize(9)
  doc.setTextColor(100, 116, 139)
  doc.text(
    `Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}`,
    margin,
    24,
  )

  let cursorY = 32

  const ensureSpace = (needed: number) => {
    const pageHeight = doc.internal.pageSize.getHeight()
    if (cursorY + needed > pageHeight - 15) {
      doc.addPage()
      cursorY = 20
    }
  }

  sections.forEach((section) => {
    if (section.type === 'kpis') {
      ensureSpace(30)
      const colWidth = (pageWidth - margin * 2) / Math.max(section.items.length, 1)
      section.items.forEach((kpi, i) => {
        const x = margin + i * colWidth
        // Cadre
        doc.setDrawColor(226, 232, 240)
        doc.setFillColor(248, 250, 252)
        doc.roundedRect(x, cursorY, colWidth - 4, 22, 2, 2, 'FD')
        // Label
        doc.setFontSize(8)
        doc.setTextColor(100, 116, 139)
        doc.text(kpi.label, x + 4, cursorY + 7)
        // Valeur
        doc.setFontSize(16)
        doc.setTextColor(30, 41, 59)
        doc.text(String(kpi.value), x + 4, cursorY + 17)
      })
      cursorY += 28
    } else if (section.type === 'table') {
      if (section.title) {
        ensureSpace(12)
        doc.setFontSize(12)
        doc.setTextColor(30, 41, 59)
        doc.text(section.title, margin, cursorY)
        cursorY += 4
      }
      autoTable(doc, {
        startY: cursorY,
        head: [section.columns],
        body: section.rows.map(r => r.map(c => String(c))),
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235] },
        styles: { fontSize: 8, cellPadding: 2 },
        margin: { left: margin, right: margin },
      })
      // @ts-expect-error - lastAutoTable est ajouté par le plugin
      cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 8
    } else if (section.type === 'text') {
      ensureSpace(10)
      doc.setFontSize(10)
      doc.setTextColor(71, 85, 105)
      const lines = doc.splitTextToSize(section.content, pageWidth - margin * 2)
      doc.text(lines, margin, cursorY)
      cursorY += lines.length * 5 + 4
    }
  })

  doc.save(`${filename}_${getDateString()}.pdf`)
}

/**
 * Exporte un élément DOM (ex: dashboard) en fichier PDF
 */
export async function exportElementToPDF(elementId: string, filename: string) {
  const element = document.getElementById(elementId)
  if (!element) return false

  try {
    const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
    const imgData = canvas.toDataURL('image/png')
    
    const doc = new jsPDF('landscape', 'mm', 'a4')
    const pdfWidth = doc.internal.pageSize.getWidth()
    const pdfHeight = doc.internal.pageSize.getHeight()
    
    const imgWidth = canvas.width
    const imgHeight = canvas.height
    
    // Calculate ratio to fit width
    const ratio = pdfWidth / imgWidth
    const finalHeight = imgHeight * ratio
    
    // If the image is taller than the page, it will be cropped, but for reports usually it fits or we just let it scale
    // Actually let's scale to fit both dimensions if needed
    const safeRatio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight)
    
    const finalW = imgWidth * safeRatio
    const finalH = imgHeight * safeRatio
    
    const x = (pdfWidth - finalW) / 2
    const y = 10 // top margin
    
    doc.addImage(imgData, 'PNG', x, y, finalW, finalH)
    doc.save(`${filename}_${getDateString()}.pdf`)
    
    return true
  } catch (error) {
    console.error('Erreur PDF', error)
    return false
  }
}
