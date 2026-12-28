/** `/mola/macera`: hazır macera. Hikâyelerin oynatıcısıyla açılır, kalınan yer aynı tabloda durur. */
import { GamePage } from '@/features/play/game-page';
import { adventure } from './adventure';
import { SavedStory } from './story-player';

export function AdventurePage() {
  return (
    <GamePage
      width="narrow"
      title={`Macera: ${adventure.title}`}
      help={
        <p>
          Her sahnenin altındaki seçeneklerden birine bas. Bazıları, daha önce ne yaptığına göre
          görünür. Kaldığın yer bu cihazda durur; istediğin an bir adım geri dönebilir ya da baştan
          başlayabilirsin.
        </p>
      }
    >
      <SavedStory story={adventure} />
    </GamePage>
  );
}
