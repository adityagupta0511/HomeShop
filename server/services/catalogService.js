import {readFile} from 'node:fs/promises'

export async function loadCatalog() {
  return JSON.parse(await readFile(new URL('../seed/catalog.json', import.meta.url), 'utf8'))
}
