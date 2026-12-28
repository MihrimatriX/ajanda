/**
 * `ref` olarak verilir: öğe ekrana gelince odaklanır. Kart çalışırken ve sınavda basılan düğme
 * yerini yenisine bırakır; odak onunla birlikte sayfanın başına düşmesin diye.
 *
 * Bileşenin içinde değil burada durur: işlev hep aynı olduğu için React onu her çizimde değil,
 * yalnız öğe eklenip çıkarken çağırır.
 */
export const focusOnMount = (element: HTMLElement | null): void => element?.focus();
