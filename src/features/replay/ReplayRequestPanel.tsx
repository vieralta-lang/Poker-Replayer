type ReplayRequestPanelProps = {
  apiUrl: string
  handText: string
  isSubmitting: boolean
  errorMessage: string
  onApiUrlChange: (value: string) => void
  onHandTextChange: (value: string) => void
  onSubmit: () => void
  onLoadExample: () => void
}

function ReplayRequestPanel({
  apiUrl,
  handText,
  isSubmitting,
  errorMessage,
  onApiUrlChange,
  onHandTextChange,
  onSubmit,
  onLoadExample,
}: ReplayRequestPanelProps) {
  return (
    <section className="panel">
      <h2>Request para backend</h2>
      <label className="input-label" htmlFor="api-url">
        URL da API
      </label>
      <input
        id="api-url"
        className="api-url-input"
        type="text"
        value={apiUrl}
        onChange={(event) => onApiUrlChange(event.target.value)}
        placeholder="/api/replay"
      />
      <textarea
        className="hand-input"
        value={handText}
        onChange={(event) => onHandTextChange(event.target.value)}
        placeholder="Cole aqui o histórico da mão do PokerStars..."
      />
      <div className="toolbar">
        <button type="button" onClick={onSubmit} disabled={isSubmitting}>
          {isSubmitting ? 'Enviando...' : 'Enviar POST'}
        </button>
        <button type="button" className="secondary" onClick={onLoadExample}>
          Carregar exemplo
        </button>
      </div>
      {errorMessage && (
        <div className="callout callout-error" role="alert">
          {errorMessage}
        </div>
      )}
    </section>
  )
}

export default ReplayRequestPanel
