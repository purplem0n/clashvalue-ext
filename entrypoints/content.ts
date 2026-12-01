import { initClashValue } from '../utils/clashvalue';

export default defineContentScript({
  matches: [
    'https://store.supercell.com/clashofclans*',
    'https://store.supercell.com/*/clashofclans*',
  ],
  runAt: 'document_idle',
  main() {
    initClashValue();
  },
});
