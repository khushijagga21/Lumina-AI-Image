import { useEffect, useState } from 'react'
import { configApi, type PublicConfig } from '../lib/api'

export function useImageConfig() {
  const [config, setConfig] = useState<PublicConfig | null>(null)

  useEffect(() => {
    configApi
      .public()
      .then(setConfig)
      .catch(() => setConfig(null))
  }, [])

  return {
    config,
    isDemoMode: config?.image_provider === 'placeholder' && !config?.gemini_configured,
    providerLabel:
      config?.image_provider === 'gemini'
        ? config.dev_fallback_enabled
          ? 'Gemini + dev fallback'
          : 'Gemini'
        : config?.image_provider === 'openai'
          ? 'OpenAI'
          : config?.image_provider === 'inference'
            ? 'Custom AI'
            : 'Demo',
  }
}
