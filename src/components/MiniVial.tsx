// Small vial thumbnail showing an element's real contents (Req R8), used in
// the portfolio holdings table. Decorative (aria-hidden): the row already
// names the element. Sloshes when its row is hovered (`group` on the row).
import { memo } from 'react';
import { appearanceFor } from '@/lib/vialAppearance';
import { VialContents } from './VialContents';

export interface MiniVialProps {
  symbol: string;
  /** Atomic number, seeds the animation phase. */
  number: number;
}

function MiniVialImpl({ symbol, number }: MiniVialProps) {
  const appearance = appearanceFor(symbol);
  return (
    <span
      aria-hidden="true"
      data-testid="mini-vial"
      data-symbol={symbol}
      className="relative inline-block h-6 w-4 shrink-0 overflow-hidden rounded-t-sm rounded-b-lg border border-line-strong bg-glass align-middle"
    >
      <span className="absolute inset-x-[15%] top-0 h-0.5 rounded-b-sm bg-line-strong" />
      {appearance && <VialContents appearance={appearance} seed={number} size="mini" />}
    </span>
  );
}

export const MiniVial = memo(MiniVialImpl);

export default MiniVial;
