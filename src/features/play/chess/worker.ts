/** Rakibin ayrı iş parçacığı: arama sürerken sayfa donmaz. Tek soru alır, tek yanıt verir. */
import { chooseMove, type Question } from './search';

self.addEventListener('message', (event: MessageEvent<Question>) => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- alıcı pencere değil, sayfa
  self.postMessage(chooseMove(event.data));
});
