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
