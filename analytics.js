// GA4 web stream 4444364898. The web tag routes by measurement ID.
const measurementId = 'G-SPPPPB9KSW'
let configured = false

export function recordCompletion(level, name) {
  // The official game URL covers both direct plays and the hosted iframe.
  // Downloads, local builds, previews and third-party copies stay offline.
  if (location.origin !== 'https://datadrivenangel.github.io' ||
      location.pathname !== '/clortal/Alignment-Testing.html') return

  try {
    if (!configured) {
      // Queue the first completion immediately, even while the tag loads.
      window.dataLayer ||= []
      window.gtag ||= function () { window.dataLayer.push(arguments) }
      window.gtag('js', new Date())
      window.gtag('config', measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false
      })
      const tag = document.createElement('script')
      tag.async = true
      tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId
      document.head.append(tag)
      configured = true
    }
    window.gtag('event', 'level_end', {
      send_to: measurementId,
      level,
      level_name: name,
      success: true
    })
  } catch {
    // Analytics can be blocked. The player must still get the next chamber.
  }
}
