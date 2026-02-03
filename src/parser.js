// Parser focado no seu formato:
// [GUIA] [REMESSA] [BENEFICIÁRIO] [PROCEDIMENTO ...] R$ [VALOR] [CONVÊNIO] Remessa: Lote: Documento: [DOC] [TEXTO] [EMOJI] (label)
// Obs: o texto pode vir tudo colado, com espaços e/ou quebras de linha.

export function normalizeRaw(text) {
  return (text || '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseMoneyBR(value) {
  // "10,93" or "1.234,56"
  const n = String(value).replace(/\./g, '').replace(',', '.')
  const f = Number(n)
  return Number.isFinite(f) ? f : 0
}

export function parseRows(rawText) {
  const text = normalizeRaw(rawText)
  if (!text) return { rows: [], leftovers: '' }

  const rows = []
  let lastIndex = 0

  // 1) padrão com (label)
  const re1 = /(\d{6,})\s+(\d{4,})\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇ ]{3,}?)\s+(.+?)\s+R\$\s*([\d.]+,\d{2})\s+([A-Z0-9/._-]{2,})\s+Remessa:\s*Lote:\s*Documento:\s*(\d+)\s+(.+?)\s+(⚪|🟡|🟢|🔴)\s*\(([^)]+)\)/g

  let m
  while ((m = re1.exec(text)) !== null) {
    const [full, guia, remessa, beneficiario, procedimento, valorStr, convenio, documento, situacao, statusEmoji, statusLabel] = m
    rows.push({
      guia,
      remessa,
      beneficiario: beneficiario.trim(),
      procedimento: procedimento.trim(),
      valorStr: valorStr.trim(),
      valor: parseMoneyBR(valorStr),
      convenio: convenio.trim(),
      documento: documento.trim(),
      situacao: situacao.trim(),
      statusEmoji,
      statusLabel: (statusLabel || '').trim() || 'sem status',
      raw: full.trim(),
    })
    lastIndex = re1.lastIndex
  }

  // 2) fallback: sem (label)
  if (rows.length === 0) {
    const re2 = /(\d{6,})\s+(\d{4,})\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇ ]{3,}?)\s+(.+?)\s+R\$\s*([\d.]+,\d{2})\s+([A-Z0-9/._-]{2,})\s+Remessa:\s*Lote:\s*Documento:\s*(\d+)\s+(.+?)\s+(⚪|🟡|🟢|🔴)\b/g
    while ((m = re2.exec(text)) !== null) {
      const [full, guia, remessa, beneficiario, procedimento, valorStr, convenio, documento, situacao, statusEmoji] = m
      rows.push({
        guia,
        remessa,
        beneficiario: beneficiario.trim(),
        procedimento: procedimento.trim(),
        valorStr: valorStr.trim(),
        valor: parseMoneyBR(valorStr),
        convenio: convenio.trim(),
        documento: documento.trim(),
        situacao: situacao.trim(),
        statusEmoji,
        statusLabel: 'sem status',
        raw: full.trim(),
      })
      lastIndex = re2.lastIndex
    }
  }

  // leftovers: o que não bateu no parser (pra você enxergar se mudar o formato)
  const leftovers = rows.length
    ? text.slice(0, text.length).replace(rows.map(r => r.raw).join(' '), '').trim()
    : text

  return { rows, leftovers }
}

export function formatMoneyBR(n) {
  try {
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  } catch {
    return `R$ ${Number(n || 0).toFixed(2).replace('.', ',')}`
  }
}
