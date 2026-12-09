import qrcode from 'qrcode-generator'

/**
 * A QR code as an SVG string that scales to its box. Error correction M,
 * a two-module quiet zone, one path so it stays small and sharp when printed.
 */
export function qrSvg(value: string, color = '#111111', background = '#ffffff'): string {
  const qr = qrcode(0, 'M')
  qr.addData(value || ' ', 'Byte')
  qr.make()
  const count = qr.getModuleCount()
  const margin = 2
  const size = count + margin * 2
  let d = ''
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.isDark(r, c)) d += `M${c + margin} ${r + margin}h1v1h-1z`
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="100%" height="100%" shape-rendering="crispEdges" preserveAspectRatio="xMidYMid meet"><rect width="${size}" height="${size}" fill="${color === background ? '#ffffff' : background}"/><path d="${d}" fill="${color}"/></svg>`
}
