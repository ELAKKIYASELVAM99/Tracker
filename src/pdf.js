import { jsPDF } from 'jspdf'; import autoTable from 'jspdf-autotable';
const svgToPng = svg => new Promise((res, rej) => {
    const r = svg.getBoundingClientRect(), c = svg.cloneNode(true);
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', r.width); c.setAttribute('height', r.height);
    const img = new Image(); img.onload = () => {
        const k = 2, cv = document.createElement('canvas'); cv.width = r.width * k; cv.height = r.height * k; const x = cv.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height); res({ url: cv.toDataURL('image/png'), w: r.width, h: r.height })
    };
    img.onerror = rej; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c))
});
export async function reportPdf({ title, range, stats, rows, root }) {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' }), W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), m = 40; let y = m;
    doc.setFontSize(18); doc.setTextColor(32); doc.text('LIFELOG - ' + title, m, y); y += 18;
    doc.setFontSize(10); doc.setTextColor(95); doc.text(`${range[0]} to ${range[1]}  |  generated ${new Date().toLocaleString()}`, m, y); y += 14;
    autoTable(doc, { startY: y, head: [['Metric', 'Value']], body: stats, theme: 'grid', headStyles: { fillColor: [26, 115, 232] }, margin: { left: m, right: m } });
    y = doc.lastAutoTable.finalY + 24;
    for (const p of root.querySelectorAll('section.panel')) {
        const svg = p.querySelector('svg.recharts-surface'); if (!svg) continue;
        const { url, w, h } = await svgToPng(svg), iw = W - 2 * m, ih = h * iw / w;
        if (y + ih + 24 > H - m) { doc.addPage(); y = m }
        doc.setFontSize(12); doc.setTextColor(32); doc.text(p.querySelector('h3').textContent, m, y); y += 8;
        doc.addImage(url, 'PNG', m, y, iw, ih); y += ih + 22
    }
    doc.addPage(); doc.setFontSize(12); doc.setTextColor(32); doc.text('Daily breakdown', m, m);
    autoTable(doc, {
        startY: m + 10, head: [['Date', 'Gym (min)', 'Learning (min)', 'Office (min)', 'Run (km)', 'Gym sessions', 'Completion %']],
        body: rows.map(r => [r.date, r.gym, r.learning, r.office, r.km, r.sessions, r.comp]), theme: 'striped', headStyles: { fillColor: [26, 115, 232] }, margin: { left: m, right: m }
    });
    doc.save(`lifelog-${title.toLowerCase().replace(/\s+/g, '-')}-${range[0]}_${range[1]}.pdf`);
}
