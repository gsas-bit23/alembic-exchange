// Persistent paper-trading disclaimer footer, rendered on every page by the
// root layout (Req 7.1). No hooks, so it works as a server component.

export const DISCLAIMER_TEXT =
  'Alembic Exchange is an educational paper-trading simulation. Prices are approximate references only and do not constitute financial advice.';

export function Disclaimer() {
  return (
    <footer
      role="contentinfo"
      className="border-t border-soot bg-crypt px-4 py-4 text-center text-sm text-bone"
    >
      <p data-testid="disclaimer">{DISCLAIMER_TEXT}</p>
    </footer>
  );
}

export default Disclaimer;
