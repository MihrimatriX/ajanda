/**
 * Açılır menü: üst çubuktaki “Ekle”, telefonda “Diğer”, görev ve başvuru satırlarındaki seçenekler.
 * shadcn/ui'dan uyarlandı, altında Radix var: ok tuşları, harfle atlama, Esc ve ekranın kenarında ters
 * yöne açılma oradan gelir.
 */
import { cn } from 'cn';
import { DropdownMenu } from 'radix-ui';
import { createContext, use, useCallback, useRef, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import { Icon, type IconName } from './icon';

const itemLook = cn(
  'flex min-h-10 cursor-pointer items-center gap-3 rounded-sm px-3 font-semibold text-inherit no-underline',
  'outline-none select-none data-highlighted:bg-accent aria-[current=page]:bg-accent',
  'data-disabled:cursor-not-allowed data-disabled:opacity-50 pointer-coarse:min-h-11',
);

/** Seçilen işi menü kapanana kadar tutar (aşağıda `onCloseAutoFocus`). */
const Pending = createContext<(run: () => unknown) => void>(() => {});

export function Menu({
  label,
  icon,
  className,
  align = 'end',
  side = 'bottom',
  children,
}: {
  label: string;
  icon?: IconName;
  /** Düğmenin görünümü; menünün kendisi hep aynıdır. */
  className?: string | undefined;
  align?: 'start' | 'end';
  side?: 'bottom' | 'top';
  children: ReactNode;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const pending = useRef<(() => unknown) | null>(null);
  const defer = useCallback((run: () => unknown) => {
    pending.current = run;
  }, []);
  return (
    // `modal` kapalı: menü açıkken sayfa kilitlenmez, dışarıdaki düğme ilk basışta çalışır.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger ref={trigger} className={className}>
        {icon && <Icon name={icon} />}
        <span>{label}</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          side={side}
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            'z-30 grid max-h-(--radix-dropdown-menu-content-available-height) min-w-60 overflow-y-auto p-1',
            'rounded-md border border-solid border-border bg-popover text-popover-foreground shadow-(--lift)',
            'origin-(--radix-dropdown-menu-content-transform-origin) animate-in fade-in-0 zoom-in-95 duration-150',
          )}
          onCloseAutoFocus={(event) => {
            // İş, odak düğmeye döndükten sonra başlar: açtığı pencere kapanınca odağı geri verecek
            // yeri böyle bilir. Dışarı tıklanarak kapandıysa odak tıklanan yerde kalır.
            if (!pending.current) return;
            event.preventDefault();
            trigger.current?.focus();
            pending.current();
            pending.current = null;
          }}
        >
          <Pending value={defer}>{children}</Pending>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MenuItem({
  icon,
  onSelect,
  disabled = false,
  children,
}: {
  icon?: IconName;
  onSelect: () => unknown;
  disabled?: boolean;
  children: ReactNode;
}) {
  const defer = use(Pending);
  return (
    <DropdownMenu.Item disabled={disabled} className={itemLook} onSelect={() => defer(onSelect)}>
      {icon && <Icon name={icon} />}
      {children}
    </DropdownMenu.Item>
  );
}

/** Menüdeki bağlantı; `<a>` kalır, yeni sekmede açılabilir. */
export function MenuLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <DropdownMenu.Item asChild className={itemLook}>
      <NavLink to={to}>{children}</NavLink>
    </DropdownMenu.Item>
  );
}
