// Encodes an SVG icon snippet into a colored data URL for canvas image rendering
export function buildIconDataUrl({
  iconBody,
  iconViewBox,
  width,
  height,
  strokeColor = '#1e1e1e',
}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${iconViewBox}" color="${strokeColor}">${iconBody}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
