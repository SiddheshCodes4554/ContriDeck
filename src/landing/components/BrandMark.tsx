export default function BrandMark({
  inverted = false,
}: {
  inverted?: boolean
}) {
  return (
    <a href="/" className={`cd-brand ${inverted ? 'inverted' : ''}`}>
      <img className="cd-mark" src="/deck.svg" width="28" height="28" alt="" />
      <span className="cd-wordmark">contriDeck</span>
    </a>
  )
}
