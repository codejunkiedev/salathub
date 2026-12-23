import { useCallback, useEffect, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
} from '@/components/ui';
import { PlatformRoutes } from '@/constants';
import { useDebouncedValue, useIsPlatformAdmin, useLoaded } from '@/hooks';
import { getPlatformMasjids } from '@/lib/supabase';
import type { PlatformMasjid } from '@/types';
import { cn } from '@/utils';
import { MasjidCell } from './masjid-cell';
import { masjidPath } from './masjid-path';

const MAX_RESULTS = 8;
const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

const PAGES = [
  { label: 'Overview', path: PlatformRoutes.Overview },
  { label: 'Reviews', path: PlatformRoutes.Queue, fullAccess: true },
  { label: 'Masjids', path: PlatformRoutes.Masjids },
  { label: 'Reports', path: PlatformRoutes.Reports, fullAccess: true },
  { label: 'Support', path: PlatformRoutes.Support },
  { label: 'Team', path: PlatformRoutes.Team, fullAccess: true },
  { label: 'Audit log', path: PlatformRoutes.AuditLog, fullAccess: true },
];

interface SearchResult {
  key: string;
  path: string;
  label: string;
  masjid?: PlatformMasjid;
}

/** Opens any masjid or platform page by name, from the header or with the shortcut. */
export function PlatformSearch() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen(open => !open);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <>
      <Button
        variant='outline'
        size='sm'
        aria-label='Search masjids'
        onClick={() => setIsOpen(true)}
        className='text-muted-foreground'
      >
        <Search className='h-4 w-4' />
        <span className='hidden sm:inline'>Search masjids</span>
        <kbd className='hidden rounded border bg-muted px-1.5 font-sans text-[11px] sm:inline'>
          {SHORTCUT}
        </kbd>
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className='top-[10dvh] translate-y-0 gap-3'>
          <SearchPanel onClose={() => setIsOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Mounted only while open, so each search starts empty. */
function SearchPanel({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const isAdmin = useIsPlatformAdmin();
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const term = text.trim();
  const search = useDebouncedValue(term);

  const { data, failed } = useLoaded(
    useCallback(
      async () => ({
        search,
        masjids: search ? (await getPlatformMasjids({ search }, 1, MAX_RESULTS)).masjids : [],
      }),
      [search]
    ),
    0
  );
  const isCurrent = data?.search === term;

  const results: SearchResult[] = [
    ...PAGES.filter(
      page => (isAdmin || !page.fullAccess) && page.label.toLowerCase().includes(term.toLowerCase())
    ).map(({ label, path }) => ({ key: path, path, label })),
    ...(isCurrent ? data.masjids : []).map(masjid => ({
      key: masjid.id,
      path: masjidPath(masjid.id),
      label: masjid.name,
      masjid,
    })),
  ];
  const activeIndex = Math.min(active, results.length - 1);

  const open = (result: SearchResult | undefined) => {
    if (!result) return;
    onClose();
    navigate(result.path);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    // Enter also confirms a word when typing Urdu or Arabic with an input method.
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      if (results.length) setActive((activeIndex + step + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      open(results[activeIndex]);
    }
  };

  return (
    <div className='min-w-0 space-y-3'>
      <DialogTitle>Search</DialogTitle>
      <DialogDescription className='sr-only'>
        Type a masjid's name or area, or a page. Use the arrow keys and Enter to open one.
      </DialogDescription>
      <Input
        autoFocus
        role='combobox'
        aria-expanded
        aria-controls='platform-search-results'
        aria-activedescendant={results.length ? `platform-search-${activeIndex}` : undefined}
        aria-label='Search masjids and pages'
        placeholder='Masjid name or area'
        value={text}
        onChange={e => {
          setText(e.target.value);
          setActive(0);
        }}
        onKeyDown={handleKeyDown}
      />
      <ul id='platform-search-results' role='listbox' aria-label='Results'>
        {results.map((result, index) => (
          <li
            key={result.key}
            id={`platform-search-${index}`}
            role='option'
            aria-selected={index === activeIndex}
            className={cn(
              'cursor-pointer rounded-md px-3 py-2 text-sm',
              index === activeIndex && 'bg-accent text-accent-foreground'
            )}
            onMouseMove={() => setActive(index)}
            onClick={() => open(result)}
          >
            {result.masjid ? <MasjidCell masjid={result.masjid} /> : result.label}
          </li>
        ))}
      </ul>
      {term && (
        <p className='px-3 text-sm text-muted-foreground' role='status'>
          {isCurrent
            ? data.masjids.length === 0 && 'No masjids match.'
            : failed
              ? "Couldn't search. Try again."
              : 'Searching…'}
        </p>
      )}
    </div>
  );
}
