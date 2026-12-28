/** Hamle listesi: numara, beyaz, siyah. Uzayınca kendi içinde kayar, son hamle görünür kalır. */
import { turkishMove } from './describe';
import styles from './move-list.module.css';

/** Satır eklenince kutuyu sona kaydırır; `ref` işlevi sabit olduğu için yalnız yeni satırda çalışır. */
const keepInView = (row: HTMLTableRowElement | null) => {
  const box = row?.closest('div');
  if (box) box.scrollTop = box.scrollHeight;
};

export function MoveList({ moves }: { moves: readonly string[] }) {
  const rows = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => i * 2);
  return (
    <div className={styles.box}>
      <table>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Sıra</span>
            </th>
            <th scope="col">Beyaz</th>
            <th scope="col">Siyah</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i} ref={keepInView}>
              <th scope="row">{i / 2 + 1}.</th>
              <td>{turkishMove(moves[i] ?? '')}</td>
              <td>{turkishMove(moves[i + 1] ?? '')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
