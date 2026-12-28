/** Sıralanabilen satırın üç düğmesi. Sürükleme yok: ıslak elle ya da ayakta tek dokunuş yeter. */
import { IconButton } from '@/ui/button';

export function RowActions({
  name,
  index,
  count,
  onMove,
  onDelete,
}: {
  name: string;
  index: number;
  count: number;
  onMove: (by: -1 | 1) => void;
  onDelete: () => void;
}) {
  return (
    <>
      <IconButton
        icon="up"
        label={`Yukarı taşı: ${name}`}
        disabled={index === 0}
        onClick={() => onMove(-1)}
      />
      <IconButton
        icon="down"
        label={`Aşağı taşı: ${name}`}
        disabled={index === count - 1}
        onClick={() => onMove(1)}
      />
      <IconButton icon="trash" label={`Sil: ${name}`} onClick={onDelete} />
    </>
  );
}
