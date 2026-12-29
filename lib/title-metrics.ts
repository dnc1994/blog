// Advance widths of Schibsted Grotesk at weight 800, in em. Covers and spines are
// drawn as SVG on the server, where text can't be measured, so line breaks and
// font sizes are worked out from these. Anything missing (CJK) is a full em wide.
const ADVANCE: Record<string, number> = {
  ' ': .192, '!': .297, '"': .418, '#': .746, '$': .614, '%': .936, '&': .699, "'": .230, '(': .364, ')': .364,
  '*': .392, '+': .635, ',': .304, '-': .454, '.': .314, '/': .494, '0': .640, '1': .429, '2': .606, '3': .614,
  '4': .645, '5': .631, '6': .624, '7': .583, '8': .626, '9': .626, ':': .314, ';': .307, '<': .635, '=': .635,
  '>': .635, '?': .578, '@': .937, 'A': .754, 'B': .693, 'C': .723, 'D': .752, 'E': .614, 'F': .594, 'G': .735,
  'H': .767, 'I': .456, 'J': .610, 'K': .753, 'L': .593, 'M': .962, 'N': .783, 'O': .767, 'P': .695, 'Q': .767,
  'R': .712, 'S': .663, 'T': .707, 'U': .736, 'V': .729, 'W': 1.038, 'X': .769, 'Y': .673, 'Z': .650, '[': .383,
  '\\': .494, ']': .383, '^': .635, '_': .500, '`': .500, 'a': .614, 'b': .644, 'c': .595, 'd': .643, 'e': .606,
  'f': .381, 'g': .588, 'h': .618, 'i': .301, 'j': .315, 'k': .630, 'l': .312, 'm': .929, 'n': .632, 'o': .617,
  'p': .644, 'q': .644, 'r': .481, 's': .557, 't': .396, 'u': .632, 'v': .625, 'w': .908, 'x': .626, 'y': .634,
  'z': .558, '{': .373, '|': .287, '}': .373, '~': .635, '’': .304, '‘': .304, '“': .561, '”': .561, '–': .500,
  '—': 1.000, '·': .314, '…': .864,
}

/** Letter spacing used for every title set with these metrics, in em. */
export const TRACKING = -0.028

/** Width of `text` in em. */
export function textWidth(text: string): number {
  let w = 0
  for (const c of text) w += (ADVANCE[c] ?? 1) + TRACKING
  return w
}

// A run of Latin text, or one CJK character with the punctuation that hugs it.
const TOKEN = /(\s*)(「?(?:[\x21-\x7e’]+|[^\x00-\x7f\s])[：，。？！」]*)/g

/** Greedy line breaking at `size`, no line wider than `max` where possible. */
export function wrapTitle(text: string, size: number, max: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const [, space, token] of text.matchAll(TOKEN)) {
    const next = line + (space && line ? ' ' : '') + token
    if (line && textWidth(next) * size > max) {
      lines.push(line)
      line = token
    } else {
      line = next
    }
  }
  return line ? [...lines, line] : lines
}
