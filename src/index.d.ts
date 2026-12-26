export type Warning = 'empty' | 'numbers' | 'links' | 'emoji' | 'line-breaks'
export interface Span {
  readonly start: number
  readonly end: number
  readonly text: string
}
export interface Options {
  /** Add spaces at new word boundaries in Latin-script translations. Default: false. */
  spaceLatin?: boolean
  /** Stop requesting further translations and discard incomplete results. */
  signal?: AbortSignal
}
export function findHanSpans(text: string): Span[]
export function translateHan(
  text: string,
  translate: (fragment: string, signal?: AbortSignal) => string | PromiseLike<string>,
  options?: Options
): Promise<string>
export function checkTranslation(source: string, translation: string): Warning[]
