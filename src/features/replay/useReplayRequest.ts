import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { ApiHandResponse } from './replayTypes'

type ReplayRequestState = {
  apiUrl: string
  setApiUrl: Dispatch<SetStateAction<string>>
  handText: string
  setHandText: Dispatch<SetStateAction<string>>
  response: ApiHandResponse | null
  isSubmitting: boolean
  errorMessage: string
  submitHand: () => Promise<ApiHandResponse | null>
  setResponse: Dispatch<SetStateAction<ApiHandResponse | null>>
  setErrorMessage: Dispatch<SetStateAction<string>>
}

type UseReplayRequestOptions = {
  defaultApiUrl: string
  initialHandText: string
}

export function useReplayRequest(options: UseReplayRequestOptions): ReplayRequestState {
  const { defaultApiUrl, initialHandText } = options

  const [apiUrl, setApiUrl] = useState(defaultApiUrl)
  const [handText, setHandText] = useState(initialHandText)
  const [response, setResponse] = useState<ApiHandResponse | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function submitHand() {
    if (!apiUrl.trim()) {
      setErrorMessage('Informe a URL da API antes de enviar a mão.')
      return null
    }

    if (!handText.trim()) {
      setErrorMessage('Cole o histórico da mão para enviar ao backend.')
      return null
    }

    setIsSubmitting(true)
    try {
      let apiResponse = await fetch(apiUrl.trim(), {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          Accept: 'application/json',
        },
        body: handText,
      })

      if (apiResponse.status === 415) {
        apiResponse = await fetch(apiUrl.trim(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ handText }),
        })
      }

      if (!apiResponse.ok) {
        const errorText = await apiResponse.text()
        throw new Error(errorText || `Falha na API (${apiResponse.status}).`)
      }

      const payload = (await apiResponse.json()) as ApiHandResponse
      setResponse(payload)
      setErrorMessage('')
      return payload
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao enviar para o backend.'
      setErrorMessage(message)
      setResponse(null)
      return null
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    apiUrl,
    setApiUrl,
    handText,
    setHandText,
    response,
    isSubmitting,
    errorMessage,
    submitHand,
    setResponse,
    setErrorMessage,
  }
}
