import { ExternalLink, FileText } from 'lucide-react';
import type { DocumentWithUrl } from '@/lib/supabase';
import type { VerificationDocumentKind } from '@/types';
import { cn } from '@/utils';
import { DOCUMENT_KIND_LABELS } from '../labels';

const KINDS = Object.keys(DOCUMENT_KIND_LABELS) as VerificationDocumentKind[];

function DocumentTile({ document, large }: { document: DocumentWithUrl; large: boolean }) {
  const isImage = document.content_type.startsWith('image/');

  return (
    <a
      href={document.url ?? undefined}
      target='_blank'
      rel='noopener noreferrer'
      className='block rounded-md border overflow-hidden hover:border-foreground/40 transition-colors'
    >
      {isImage && document.url ? (
        <img
          src={document.url}
          alt={document.file_name}
          className={cn('w-full', large ? 'h-72 bg-muted object-contain' : 'h-40 object-cover')}
        />
      ) : (
        <div className={cn('flex items-center justify-center bg-muted', large ? 'h-72' : 'h-40')}>
          <FileText className='h-10 w-10 text-muted-foreground' />
        </div>
      )}
      <div className='flex items-center gap-2 px-3 py-2 text-xs'>
        <span className='truncate flex-1'>{document.file_name}</span>
        <ExternalLink className='h-3 w-3 shrink-0 text-muted-foreground' />
      </div>
    </a>
  );
}

interface DocumentListProps {
  documents: DocumentWithUrl[];
  /** Shows whole images, big enough to read while deciding. */
  large?: boolean;
}

/** The masjid's proof, by what it proves. Each opens in a new tab. */
export function DocumentList({ documents, large = false }: DocumentListProps) {
  return (
    <div className='space-y-6'>
      {KINDS.map(kind => {
        const ofKind = documents.filter(d => d.kind === kind);
        return (
          <div key={kind} className='space-y-2'>
            <h3 className='text-sm font-medium'>{DOCUMENT_KIND_LABELS[kind]}</h3>
            {ofKind.length === 0 ? (
              <p className='text-sm text-muted-foreground' data-loads>
                None uploaded.
              </p>
            ) : (
              <div className={cn('grid gap-3 sm:grid-cols-2', !large && 'xl:grid-cols-3')}>
                {ofKind.map(doc => (
                  <DocumentTile key={doc.id} document={doc} large={large} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
