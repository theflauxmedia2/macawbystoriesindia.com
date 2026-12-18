// Blog text with bare web addresses as links, and a section's optional button (D-55 in flaux-surface).
// Still plain React text, never HTML. Trailing punctuation stays outside the link.
const URLS = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'])/;

export const Linked = ({ text }: { text: string }) => (
  <>
    {text.split(URLS).map((t, i) =>
      i % 2 ? (
        <a key={i} href={t} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline", textUnderlineOffset: "0.2em", overflowWrap: "anywhere" }}>
          {t}
        </a>
      ) : (
        t
      ),
    )}
  </>
);

// https only: the address goes straight into href.
export const BlogButton = ({ button }: { button?: { label: string; url: string } }) =>
  button?.url?.startsWith("https://") ? (
    <p style={{ marginTop: "1.5rem" }}>
      <a href={button.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-md bg-gradient-gold px-8 py-3 font-semibold text-charcoal hover:shadow-luxury transition-smooth">
        {button.label}
      </a>
    </p>
  ) : null;
