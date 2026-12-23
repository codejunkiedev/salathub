import {
  Badge,
  Skeleton,
  SkeletonSwap,
  SkeletonText,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui';
import type { ReactNode } from 'react';
import { useRef, useCallback } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

/** Where a column goes on the phone card. */
export type CardRole = 'media' | 'title' | 'body' | 'meta' | 'field' | 'hidden';

export type Column<T> = {
  key: string;
  name: string;
  /**
   * The layout is fixed, so this alone sets the column's width: longer text is
   * cut off. Columns given `w-auto` share what the others leave.
   */
  width: string;
  render?: (value: unknown, item: T) => ReactNode;
  className?: string;
  /**
   * Phone card placement: `media` full width on top, `title` the heading, `body`
   * muted text under it, `meta` unlabelled in one inline row, `field` a labelled
   * row. Defaults to the first column as title and the rest as fields.
   */
  card?: CardRole;
  /** Used instead of `render` on the phone card. */
  renderCard?: (value: unknown, item: T) => ReactNode;
  /** Shown while loading, as tall as what `render` gives. Defaults to one line of text. */
  skeleton?: ReactNode;
};

type DataTableProps<T> = {
  columns: Column<T>[];
  data: T[];
  keyField: keyof T;
  renderActions?: (item: T) => ReactNode;
  actionsWidth?: string;
  showRowNumbers?: boolean;
  rowNumberWidth?: string;
  /** Below this the table scrolls sideways instead of squeezing its columns. */
  minWidth?: string;
  /** Shows placeholder rows in place of the data, with the same cells. */
  isLoading?: boolean;
  /** The actions of a placeholder row. Defaults to the four of ActionButtons. */
  actionsSkeleton?: ReactNode;
  cardSkeleton?: ReactNode;
  cardFooterSkeleton?: ReactNode;
  isDraggable?: boolean;
  onOrderChange?: (items: T[]) => void;
  rowClassName?: (item: T) => string;
  onRowClick?: (item: T) => void;
  /** Replaces the column-based content of the phone card. */
  renderCard?: (item: T) => ReactNode;
  /** Shown on the left of the phone card's actions footer. */
  renderCardFooter?: (item: T) => ReactNode;
};

/** Rows to show while loading when there is no earlier data to go by. */
const SKELETON_ROWS = 5;

/** Placeholder for ActionButtons, or any row of small icon buttons. */
export function ActionsSkeleton({
  count = 4,
  className = 'h-9 w-10',
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className='flex justify-center space-x-1'>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={`${className} rounded-full`} />
      ))}
    </div>
  );
}

/** A real badge, greyed out, so it is as big as one with this text. */
export function BadgeSkeleton({ children }: { children: ReactNode }) {
  return (
    <Badge
      variant='outline'
      aria-hidden
      className='animate-pulse border-transparent bg-skeleton text-transparent'
    >
      {children}
    </Badge>
  );
}

const columnSkeleton = <T,>(column: Column<T>) =>
  column.skeleton !== undefined ? column.skeleton : <SkeletonText />;

// Text in a cell must not spill over the next one.
const DATA_CELL = 'overflow-hidden text-ellipsis';

function SortableRow<T>({
  item,
  index,
  columns,
  keyField,
  renderActions,
  showRowNumbers,
  isDraggable,
  rowClassName,
}: {
  item: T;
  index: number;
  columns: Column<T>[];
  keyField: keyof T;
  renderActions?: (item: T) => ReactNode;
  showRowNumbers?: boolean;
  isDraggable?: boolean;
  rowClassName?: (item: T) => string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: String(item[keyField]),
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const extraClass = rowClassName ? rowClassName(item) : '';

  return (
    <TableRow ref={setNodeRef} style={style} className={`hover:bg-muted/30 ${extraClass}`}>
      {isDraggable && (
        <TableCell className='w-[40px]'>
          <button
            type='button'
            className='cursor-grab active:cursor-grabbing p-1 text-muted-foreground hover:text-foreground'
            {...attributes}
            {...listeners}
          >
            <GripVertical className='h-4 w-4' />
          </button>
        </TableCell>
      )}
      {showRowNumbers && <TableCell className='text-muted-foreground'>{index + 1}</TableCell>}
      {columns.map(column => (
        <TableCell key={column.key} className={DATA_CELL}>
          {renderCell(column, item)}
        </TableCell>
      ))}
      {renderActions && <TableCell>{renderActions(item)}</TableCell>}
    </TableRow>
  );
}

// Below this width rows render as cards: the table would otherwise scroll sideways.
export const TABLE_QUERY = '(min-width: 1024px)';

function renderCell<T>(column: Column<T>, item: T): ReactNode {
  return column.render
    ? column.render(item[column.key as keyof T], item)
    : (item[column.key as keyof T] as ReactNode);
}

type RowCardProps<T> = {
  /** Null while loading. */
  item: T | null;
  index: number;
  columns: Column<T>[];
  renderActions?: (item: T) => ReactNode;
  showRowNumbers?: boolean;
  rowClassName?: (item: T) => string;
  onRowClick?: (item: T) => void;
  dragHandle?: ReactNode;
  renderCard?: (item: T) => ReactNode;
  renderCardFooter?: (item: T) => ReactNode;
  actionsSkeleton?: ReactNode;
  cardSkeleton?: ReactNode;
  cardFooterSkeleton?: ReactNode;
};

function RowCard<T>({
  item,
  index,
  columns,
  renderActions,
  showRowNumbers,
  rowClassName,
  onRowClick,
  dragHandle,
  renderCard,
  renderCardFooter,
  actionsSkeleton,
  cardSkeleton,
  cardFooterSkeleton,
}: RowCardProps<T>) {
  const hasTitle = columns.some(c => c.card === 'title');
  const roleOf = (column: Column<T>, i: number): CardRole =>
    column.card ?? (i === 0 && !hasTitle ? 'title' : 'field');
  const byRole = (role: CardRole) => columns.filter((c, i) => roleOf(c, i) === role);
  const cell = (column: Column<T>) => {
    if (!item) {
      return column.card === 'media' ? (
        <Skeleton className='aspect-video w-full rounded-none' />
      ) : (
        columnSkeleton(column)
      );
    }
    return column.renderCard
      ? column.renderCard(item[column.key as keyof T], item)
      : renderCell(column, item);
  };

  const media = byRole('media');
  const title = byRole('title');
  const body = byRole('body');
  const meta = byRole('meta');
  const fields = byRole('field');

  return (
    <div
      className={`overflow-hidden rounded-xl border bg-card ${item && rowClassName ? rowClassName(item) : ''} ${item && onRowClick ? 'cursor-pointer hover:bg-muted/30' : ''}`}
      onClick={() => item && onRowClick?.(item)}
    >
      {media.map(column => (
        <div key={column.key} className='border-b bg-muted'>
          {cell(column)}
        </div>
      ))}

      {renderCard ? (
        <div className='flex items-start gap-2 p-4'>
          {dragHandle}
          <div className='min-w-0 flex-1'>{item ? renderCard(item) : cardSkeleton}</div>
        </div>
      ) : (
        <div className='space-y-3 p-4'>
          <div className='flex items-start gap-2'>
            {dragHandle}
            {showRowNumbers && (
              <span className='pt-0.5 text-sm text-muted-foreground tabular-nums'>
                {index + 1}.
              </span>
            )}
            <div className='min-w-0 flex-1 space-y-1'>
              {title.map(column => (
                <div key={column.key} className='font-medium'>
                  {cell(column)}
                </div>
              ))}
              {body.map(column => (
                <div key={column.key} className='text-sm text-muted-foreground'>
                  {cell(column)}
                </div>
              ))}
            </div>
          </div>

          {meta.length > 0 && (
            <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
              {meta.map(column => (
                <div key={column.key}>{cell(column)}</div>
              ))}
            </div>
          )}

          {fields.length > 0 && (
            <dl className='grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 text-sm'>
              {fields.map(column => (
                <div key={column.key} className='contents'>
                  <dt className='text-muted-foreground'>{column.name}</dt>
                  <dd className='min-w-0'>{cell(column)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}

      {(renderActions || renderCardFooter) && (
        <div
          className='flex items-center justify-between gap-3 border-t bg-muted/20 px-3 py-2'
          onClick={e => e.stopPropagation()}
        >
          <div className='min-w-0 pl-1'>{item ? renderCardFooter?.(item) : cardFooterSkeleton}</div>
          {renderActions && (item ? renderActions(item) : actionsSkeleton)}
        </div>
      )}
    </div>
  );
}

function SortableRowCard<T>(props: RowCardProps<T> & { id: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      <RowCard
        {...props}
        dragHandle={
          <button
            type='button'
            aria-label='Drag to reorder'
            className='-m-1 cursor-grab touch-none p-1 text-muted-foreground hover:text-foreground active:cursor-grabbing'
            {...attributes}
            {...listeners}
          >
            <GripVertical className='h-4 w-4' />
          </button>
        }
      />
    </div>
  );
}

/**
 * A generic data table component with optional drag-and-drop reordering. It also
 * draws its own loading state, so the placeholder has the table's exact columns.
 */
export function DataTable<T>({
  columns,
  data,
  keyField,
  renderActions,
  actionsWidth = 'w-[188px]',
  showRowNumbers = false,
  rowNumberWidth = 'w-[5%]',
  minWidth,
  isLoading = false,
  actionsSkeleton = <ActionsSkeleton />,
  cardSkeleton,
  cardFooterSkeleton,
  isDraggable = false,
  onOrderChange,
  rowClassName,
  onRowClick,
  renderCard,
  renderCardFooter,
}: DataTableProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      const oldIndex = data.findIndex(item => String(item[keyField]) === String(active.id));
      const newIndex = data.findIndex(item => String(item[keyField]) === String(over.id));

      if (oldIndex === -1 || newIndex === -1) return;

      const reordered = arrayMove(data, oldIndex, newIndex);

      if (onOrderChange) {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
          onOrderChange(reordered);
        }, 100);
      }
    },
    [data, keyField, onOrderChange]
  );

  const showTable = useMediaQuery(TABLE_QUERY);

  const skeletonRows = Array.from({ length: data.length || SKELETON_ROWS }, (_, i) => i);

  if (!showTable) {
    const skeleton = (
      <div className='space-y-3'>
        {skeletonRows.map(index => (
          <RowCard<T>
            key={index}
            item={null}
            index={index}
            columns={columns}
            renderActions={renderActions}
            showRowNumbers={showRowNumbers}
            renderCard={renderCard}
            renderCardFooter={renderCardFooter}
            actionsSkeleton={actionsSkeleton}
            cardSkeleton={cardSkeleton}
            cardFooterSkeleton={cardFooterSkeleton}
            dragHandle={
              isDraggable && (
                <span className='-m-1 p-1'>
                  <Skeleton className='h-4 w-4' />
                </span>
              )
            }
          />
        ))}
      </div>
    );

    const renderCards = () =>
      data.map((item, index) =>
        isDraggable ? (
          <SortableRowCard
            key={String(item[keyField])}
            id={String(item[keyField])}
            item={item}
            index={index}
            columns={columns}
            renderActions={renderActions}
            showRowNumbers={showRowNumbers}
            rowClassName={rowClassName}
            renderCard={renderCard}
            renderCardFooter={renderCardFooter}
          />
        ) : (
          <RowCard
            key={String(item[keyField])}
            item={item}
            index={index}
            columns={columns}
            renderActions={renderActions}
            showRowNumbers={showRowNumbers}
            rowClassName={rowClassName}
            onRowClick={onRowClick}
            renderCard={renderCard}
            renderCardFooter={renderCardFooter}
          />
        )
      );

    return (
      <SkeletonSwap loading={isLoading} skeleton={skeleton}>
        {() =>
          isDraggable ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={data.map(item => String(item[keyField]))}
                strategy={verticalListSortingStrategy}
              >
                <div className='space-y-3'>{renderCards()}</div>
              </SortableContext>
            </DndContext>
          ) : (
            <div className='space-y-3'>{renderCards()}</div>
          )
        }
      </SkeletonSwap>
    );
  }

  const headerContent = (
    <TableHeader>
      <TableRow className='bg-muted/50'>
        {isDraggable && <TableHead className='w-[40px]' />}
        {showRowNumbers && <TableHead className={rowNumberWidth}>#</TableHead>}
        {columns.map(column => (
          <TableHead key={column.key} className={column.width}>
            {column.name}
          </TableHead>
        ))}
        {renderActions && <TableHead className={`${actionsWidth} text-center`}>Actions</TableHead>}
      </TableRow>
    </TableHeader>
  );

  const skeleton = (
    <div className='overflow-x-auto'>
      <Table className='table-fixed' style={{ minWidth }}>
        {headerContent}
        <TableBody>
          {skeletonRows.map(index => (
            <TableRow key={index}>
              {isDraggable && (
                <TableCell>
                  <Skeleton className='m-1 h-4 w-4' />
                </TableCell>
              )}
              {showRowNumbers && (
                <TableCell>
                  <SkeletonText className='w-3' />
                </TableCell>
              )}
              {columns.map(column => (
                <TableCell key={column.key} className={DATA_CELL}>
                  {columnSkeleton(column)}
                </TableCell>
              ))}
              {renderActions && <TableCell>{actionsSkeleton}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  const renderTable = () => {
    if (isDraggable) {
      return (
        <div className='overflow-x-auto'>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={data.map(item => String(item[keyField]))}
              strategy={verticalListSortingStrategy}
            >
              <Table className='table-fixed' style={{ minWidth }}>
                {headerContent}
                <TableBody>
                  {data.map((item, index) => (
                    <SortableRow
                      key={String(item[keyField])}
                      item={item}
                      index={index}
                      columns={columns}
                      keyField={keyField}
                      renderActions={renderActions}
                      showRowNumbers={showRowNumbers}
                      isDraggable
                      rowClassName={rowClassName}
                    />
                  ))}
                </TableBody>
              </Table>
            </SortableContext>
          </DndContext>
        </div>
      );
    }

    return (
      <div className='overflow-x-auto'>
        <Table className='table-fixed' style={{ minWidth }}>
          {headerContent}
          <TableBody>
            {data.map((item, index) => (
              <TableRow
                key={String(item[keyField])}
                className={`hover:bg-muted/30 ${rowClassName ? rowClassName(item) : ''} ${onRowClick ? 'cursor-pointer' : ''}`}
                onClick={() => onRowClick?.(item)}
              >
                {showRowNumbers && (
                  <TableCell className='text-muted-foreground'>{index + 1}</TableCell>
                )}
                {columns.map(column => (
                  <TableCell key={column.key} className={DATA_CELL}>
                    {renderCell(column, item)}
                  </TableCell>
                ))}
                {renderActions && (
                  <TableCell onClick={e => e.stopPropagation()}>{renderActions(item)}</TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  };

  return (
    <SkeletonSwap loading={isLoading} skeleton={skeleton}>
      {renderTable}
    </SkeletonSwap>
  );
}
