import { useEffect } from 'react'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'

export default function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page not found | HealthSathi24'
  }, [])

  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">Page not found</h1>
        <p className="mt-3 text-lg text-ink-soft">This page doesn't exist or has moved. Check the address and try again.</p>
        <a
          href="/"
          className="mt-8 inline-block rounded-full bg-primary px-6 py-3 text-sm font-bold text-white transition hover:bg-primary-dark"
        >
          Go to the home page
        </a>
      </main>
      <Footer />
    </>
  )
}
