/**
 * Okuma görünümü. Ayrı dosyada ve `default` dışa aktarımla: `React.lazy` yalnız onu yükler,
 * Markdown kütüphanesi de ancak ilk “Oku”da iner.
 */
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styles from './markdown.module.css';

/**
 * Notun okunur hâli. react-markdown ham HTML'i çalıştırmaz ve `javascript:` adreslerini ayıklar.
 */
export default function NoteMarkdown({ children }: { children: string }) {
  return (
    <div className={styles.prose}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Sayfanın başlığı h1; notun başlıkları bir basamak aşağıdan başlar.
          h1: 'h2',
          h2: 'h3',
          h3: 'h4',
          a: ({ href, children: text }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {text}
            </a>
          ),
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
