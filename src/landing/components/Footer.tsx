import BrandMark from './BrandMark'

export default function Footer() {
  return (
    <footer className="cd-footer">
      <div className="cd-footer-inner">
        <BrandMark inverted />
        <nav className="cd-footer-links" aria-label="Footer">
          <a href="/demo">Demo</a>
          <a href="/changelog">Changelog</a>
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
          <a href="/help">Help</a>
          <a
            href="https://github.com/SiddheshCodes4554/ContriDeck"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  )
}
