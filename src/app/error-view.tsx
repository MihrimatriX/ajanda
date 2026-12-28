/**
 * Hata sınırlarının ekranı (`ErrorView`) ve bulunamayan adresin sayfası (`NotFound`).
 *
 * Hatanın nedeni ada ve mesaja bakılarak ayrılır: hatalar Dexie'den, React Router'dan ve dinamik
 * import'tan gelir, ortak bir sınıfları yoktur. Hiçbir hata bir yere gönderilmez; bu yüzden yığın
 * izi “Teknik ayrıntı” içinde durur, kullanıcı isterse kendisi kopyalar.
 */
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button, ButtonLink } from '@/ui/button';
import { Page } from '@/ui/page';

/** Hatayı, kullanıcının ne yapabileceğini söyleyen bir cümleye çevirir. */
function explain(error: unknown): string {
  if (isRouteErrorResponse(error)) return `Sayfa açılamadı (${error.status}).`;
  const name = error instanceof Error ? error.name : '';
  if (/InvalidState|Security|MissingAPI|OpenFailed|DatabaseClosed/.test(name)) {
    return 'Tarayıcı kayıt alanını açmadı. Gizli pencerede olabilirsin ya da bu site için depolama kapalı. Kayıtların silinmedi.';
  }
  // Yeni sürüm yayınlanınca parça dosyalarının adı değişir; açık kalmış sekme eskisini bulamaz.
  if (/dynamically imported module|module script failed|Failed to fetch/.test(String(error))) {
    return 'Sayfanın kodu inmedi. Bağlantı kopmuş ya da uygulama bu arada güncellenmiş olabilir.';
  }
  return 'Bu sayfada beklenmeyen bir hata oldu. Kayıtların duruyor; sayfayı yenilemek çoğu zaman yeter.';
}

/**
 * React Router'ın yakaladığı hatayı gösterir; yalnız bir yolun `ErrorBoundary`si olarak çalışır.
 */
export function ErrorView() {
  const error = useRouteError();
  return (
    <Page title="Bir şey ters gitti" width="narrow">
      <div className="stack" role="alert">
        <p>{explain(error)}</p>
        <details>
          <summary>Teknik ayrıntı</summary>
          <pre className="small">{error instanceof Error ? error.stack : String(error)}</pre>
        </details>
        <div className="row">
          <Button variant="primary" onClick={() => window.location.reload()}>
            Sayfayı yenile
          </Button>
          <ButtonLink to="/ayarlar">Yedek al</ButtonLink>
        </div>
      </div>
    </Page>
  );
}

/** Bilinmeyen adres. Kart sayfaları da adresteki deste silinmişse bunu çizer. */
export function NotFound() {
  return (
    <Page title="Böyle bir sayfa yok" width="narrow">
      <div className="stack">
        <p>Adres değişmiş ya da kayıt silinmiş olabilir.</p>
        <div className="row">
          <ButtonLink to="/" variant="primary">
            Bugün’e dön
          </ButtonLink>
        </div>
      </div>
    </Page>
  );
}
