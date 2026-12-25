export type Book = Record<string, string>
let book: Promise<Book> | null = null

export function loadBook(): Promise<Book> {
  book ??= fetch(new URL('data/openings.json', document.baseURI)).then((r) => {
    if (!r.ok) throw new Error(`openings: ${r.status}`)
    return r.json()
  }).catch(() => { book = null; return {} }) // Review still works without opening names.
  return book
}
export const bookKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ')

export function openingName(b: Book, fens: string[]): string | null {
  for (let i = fens.length - 1; i >= 0; i--) {
    const name = b[bookKey(fens[i])]
    if (name) return name
  }
  return null
}
